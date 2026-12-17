import { expect, test, type Page } from '@playwright/test'
import { defaultWatermark } from '../src/types/rendering.ts'

type Engine = typeof import('../src/image-processing/render.ts')
// Exercise the browser module directly through Vite without exposing test APIs in the app.
const enginePath = '/src/image-processing/render.ts'

async function fixture(page: Page, width: number, height: number) {
  return page.evaluateHandle(
    async ({ width, height }) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Missing fixture context')
      ctx.fillStyle = '#0000ff'
      ctx.fillRect(0, 0, 32, 32)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve),
      )
      if (!blob) throw new Error('Fixture encoding failed')
      return new File([blob], 'source.png', { type: 'image/png' })
    },
    { width, height },
  )
}

test.beforeEach(async ({ page }) => {
  await page.goto('/editor')
  await page.getByRole('button', { name: 'Choose photos' }).waitFor()
})

test('the editor renders the default watermark on a reduced preview only', async ({
  page,
}) => {
  const file = await fixture(page, 2400, 1200)
  await page.locator('input[type=file]').evaluate((element, source) => {
    if (!(element instanceof HTMLInputElement)) throw new Error('Missing input')
    const data = new DataTransfer()
    data.items.add(source)
    element.files = data.files
    element.dispatchEvent(new Event('change', { bubbles: true }))
  }, file)
  const canvas = page.getByRole('img', { name: 'source.png' })
  await expect(canvas).toBeVisible()
  await expect(page.locator('.preview-meta')).toContainText('2400 × 1200 px')
  const result = await canvas.evaluate((el) => {
    if (!(el instanceof HTMLCanvasElement)) throw new Error('Missing canvas')
    const context = el.getContext('2d')
    if (!context) throw new Error('Missing preview context')
    const { data } = context.getImageData(1250, 700, 350, 100)
    return {
      width: el.width,
      height: el.height,
      hasInk: data.some((value, index) => index % 4 === 3 && value > 100),
      middleAlpha: context.getImageData(800, 400, 1, 1).data[3],
    }
  })
  expect(result).toEqual({
    width: 1600,
    height: 800,
    hasInk: true,
    middleAlpha: 0,
  })
})

test('rotated preview matches full-size PNG ink bounds, color and alpha after a redraw', async ({
  page,
}) => {
  const file = await fixture(page, 1200, 2400)
  const results = await page.evaluate(
    async ({ file, path, defaults }) => {
      const { preparePreview, renderExport }: Engine = await import(path)
      const watermark = {
        ...defaults,
        text: 'Lens',
        fontFamily: 'serif',
        rotation: -32,
        position: { u: 0.55, v: 0.35 },
        color: '#ff0000',
        shadow: false,
        opacity: 0.5,
        fontSize: 0.12,
      }
      function inspect(canvas: HTMLCanvasElement) {
        const { width, height } = canvas
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('Missing drawing context')
        const { data } = ctx.getImageData(0, 0, width, height)
        let left = width,
          right = 0,
          top = height,
          bottom = 0,
          maxAlpha = 0
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] < 240 || data[i + 1] > 10 || data[i + 3] < 50) continue
          const x = (i / 4) % width,
            y = Math.floor(i / 4 / width)
          left = Math.min(left, x)
          right = Math.max(right, x)
          top = Math.min(top, y)
          bottom = Math.max(bottom, y)
          maxAlpha = Math.max(maxAlpha, data[i + 3])
        }
        return {
          width,
          height,
          edges: [left / width, top / height, right / width, bottom / height],
          maxAlpha,
          oldInk: data.some(
            (value, index) =>
              index > data.length * 0.9 && index % 4 === 3 && value > 0,
          ),
        }
      }
      const preview = await preparePreview(file)
      const target = document.createElement('canvas')
      await preview.render(target, { watermark: defaults })
      await preview.render(target, { watermark })
      preview.release()
      const result = await renderExport(
        file,
        { watermark },
        { format: 'image/png' },
      )
      const bitmap = await createImageBitmap(result)
      const full = document.createElement('canvas')
      full.width = bitmap.width
      full.height = bitmap.height
      const ctx = full.getContext('2d')
      if (!ctx) throw new Error('Missing export context')
      ctx.drawImage(bitmap, 0, 0)
      bitmap.close()
      return { preview: inspect(target), full: inspect(full) }
    },
    { file, path: enginePath, defaults: defaultWatermark },
  )
  expect(results.preview).toMatchObject({
    width: 800,
    height: 1600,
    oldInk: false,
  })
  expect(results.full).toMatchObject({
    width: 1200,
    height: 2400,
    oldInk: false,
  })
  for (const sample of [results.preview, results.full]) {
    expect(Math.abs(sample.maxAlpha - 128)).toBeLessThanOrEqual(1)
    const [left, top, right, bottom] = sample.edges
    expect((left + right) / 2).toBeCloseTo(0.55, 1)
    expect((top + bottom) / 2).toBeCloseTo(0.35, 1)
  }
  results.full.edges.forEach((edge, i) =>
    expect(Math.abs(results.preview.edges[i] - edge)).toBeLessThan(0.003),
  )
})

test('JPEG flattens to white while PNG and WebP preserve alpha and original dimensions', async ({
  page,
}) => {
  const file = await fixture(page, 320, 320)
  const outputs = await page.evaluate(
    async ({ file, path, watermark }) => {
      const { renderExport }: Engine = await import(path)
      const samples = []
      for (const format of ['image/png', 'image/jpeg', 'image/webp'] as const) {
        const blob = await renderExport(
          file,
          { watermark },
          { format, quality: 0.9 },
        )
        const bitmap = await createImageBitmap(blob)
        const target = document.createElement('canvas')
        target.width = bitmap.width
        target.height = bitmap.height
        const ctx = target.getContext('2d')
        if (!ctx) throw new Error('Missing export context')
        ctx.drawImage(bitmap, 0, 0)
        bitmap.close()
        samples.push({
          type: blob.type,
          width: target.width,
          height: target.height,
          background: Array.from(ctx.getImageData(100, 100, 1, 1).data),
          blue: ctx.getImageData(10, 10, 1, 1).data[2],
        })
      }
      return samples
    },
    { file, path: enginePath, watermark: defaultWatermark },
  )
  expect(outputs.map((o) => o.type)).toEqual([
    'image/png',
    'image/jpeg',
    'image/webp',
  ])
  for (const output of outputs) {
    expect(output).toMatchObject({ width: 320, height: 320 })
    expect(output.blue).toBeGreaterThan(240)
    if (output.type === 'image/jpeg')
      expect(output.background).toEqual([255, 255, 255, 255])
    else expect(output.background[3]).toBe(0)
  }
})

test('a delayed font cannot repaint a cancelled preview', async ({ page }) => {
  const file = await fixture(page, 480, 320)
  const result = await page.evaluate(
    async ({ file, path, watermark }) => {
      const { preparePreview }: Engine = await import(path)
      const preview = await preparePreview(file)
      const target = document.createElement('canvas')
      const native = document.fonts.load
      const controller = new AbortController()
      try {
        document.fonts.load = () =>
          new Promise((resolve) => {
            window.addEventListener('font-ready', () => resolve([]), {
              once: true,
            })
          })
        const pending = preview.render(target, {
          watermark,
          signal: controller.signal,
        })
        controller.abort()
        preview.release()
        target.width = target.height = 0
        window.dispatchEvent(new Event('font-ready'))
        await pending
        return 'unexpected success'
      } catch (error) {
        return {
          aborted: error === controller.signal.reason,
          width: target.width,
          height: target.height,
        }
      } finally {
        document.fonts.load = native
      }
    },
    { file, path: enginePath, watermark: defaultWatermark },
  )
  expect(result).toEqual({ aborted: true, width: 0, height: 0 })
})

test('encoder fallback and failure reject and release temporary canvases', async ({
  page,
}) => {
  const file = await fixture(page, 240, 180)
  const result = await page.evaluate(
    async ({ file, path, watermark }) => {
      const { renderExport }: Engine = await import(path)
      const surfaces: HTMLCanvasElement[] = []
      const native = HTMLCanvasElement.prototype.toBlob
      HTMLCanvasElement.prototype.toBlob = function (callback) {
        surfaces.push(this)
        callback(
          surfaces.length === 1
            ? new Blob(['fallback'], { type: 'image/png' })
            : null,
        )
      }
      try {
        const failures = []
        for (const format of ['image/webp', 'image/jpeg'] as const) {
          try {
            await renderExport(file, { watermark }, { format })
          } catch (error) {
            if (error instanceof Error) failures.push(error.message)
          }
        }
        return { failures, sizes: surfaces.map((c) => [c.width, c.height]) }
      } finally {
        HTMLCanvasElement.prototype.toBlob = native
      }
    },
    { file, path: enginePath, watermark: defaultWatermark },
  )
  expect(result.failures[0]).toContain('cannot encode image/webp')
  expect(result.failures[1]).toContain('encoding failed')
  expect(result.sizes).toEqual([
    [0, 0],
    [0, 0],
  ])
})
