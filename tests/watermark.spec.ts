import { expect, test, type Page } from '@playwright/test'
import {
  defaultWatermark,
  type WatermarkSettings,
} from '../src/types/rendering.ts'

const text = 'আলোকচিত্র\nStudio'

async function openPhoto(page: Page) {
  await page.goto('/editor')
  const file = await page
    .locator('input[type=file]')
    .evaluateHandle(async (input) => {
      if (!(input instanceof HTMLInputElement))
        throw new Error('Missing picker')
      const canvas = document.createElement('canvas')
      canvas.width = 720
      canvas.height = 480
      const png = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve),
      )
      if (!png) throw new Error('PNG unavailable')
      const file = new File([png], 'blank.png', { type: 'image/png' })
      const transfer = new DataTransfer()
      transfer.items.add(file)
      input.files = transfer.files
      input.dispatchEvent(new Event('change', { bubbles: true }))
      return file
    })
  await page.locator('.active-photo').waitFor()
  return file
}

async function pixels(page: Page) {
  return page.locator('.active-photo').evaluate((canvas) => {
    if (!(canvas instanceof HTMLCanvasElement))
      throw new Error('Missing canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Missing drawing context')
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    let maximum = 0,
      ink = 0
    for (let i = 3; i < data.length; i += 4) {
      maximum = Math.max(maximum, data[i])
      ink += data[i]
    }
    return { maximum, ink }
  })
}

test('blank drafts and zero opacity clear the mark, reset restores it and unrelated state skips painting', async ({
  page,
}) => {
  await openPhoto(page)
  const initial = await pixels(page)
  expect(initial.ink).toBeGreaterThan(0)
  await page.evaluate(() => {
    const ctx = document.querySelector('canvas')?.getContext('2d')
    if (!ctx) throw new Error('Missing drawing context')
    let paints = 0
    const clear = ctx.clearRect.bind(ctx)
    ctx.clearRect = (...args) => {
      document.body.dataset.paints = String(++paints)
      clear(...args)
    }
    const decode = window.createImageBitmap
    window.createImageBitmap = new Proxy(decode, {
      apply(fn, receiver, args) {
        document.body.dataset.decoded = 'yes'
        return Reflect.apply(fn, receiver, args)
      },
    })
  })
  await page.getByLabel('Select all').check()
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  )
  await expect(page.locator('body')).not.toHaveAttribute('data-paints', /./)
  const field = page.getByLabel('Watermark text')
  await field.fill('')
  await expect.poll(() => pixels(page)).toEqual({ maximum: 0, ink: 0 })
  await field.fill('Preview')
  await page.getByRole('switch', { name: 'Shadow' }).uncheck()
  const opacity = page.getByLabel('Opacity')
  await opacity.press('End')
  await expect.poll(async () => (await pixels(page)).maximum).toBe(255)
  await opacity.press('Home')
  await expect.poll(() => pixels(page)).toEqual({ maximum: 0, ink: 0 })
  await page.getByRole('button', { name: 'Reset to defaults' }).click()
  await expect(field).toHaveValue(defaultWatermark.text)
  await expect(opacity).toHaveValue('80')
  await expect.poll(() => pixels(page)).toEqual(initial)
  await expect(page.locator('body')).not.toHaveAttribute('data-decoded', 'yes')
})

test('mixed Bangla and Latin settings reach the canvas and match an independently encoded PNG', async ({
  page,
}) => {
  const file = await openPhoto(page)
  const outside: string[] = []
  page.on('request', (req) => {
    if (new URL(req.url()).origin !== new URL(page.url()).origin)
      outside.push(req.url())
  })
  await page.getByLabel('Font family').selectOption('Noto Sans Bengali')
  await page.getByLabel('Watermark text').fill(text)
  await page.getByLabel('Font weight').selectOption('700')
  await page.getByLabel('Font style').selectOption('italic')
  await page.getByLabel('Text color').fill('#ff0000')
  await page.getByRole('button', { name: 'Align text right' }).press('Enter')
  await page.getByLabel('Font size').press('ArrowRight')
  await page.getByLabel('Letter spacing').press('ArrowRight')
  await page.getByLabel('Opacity').press('End')
  await page.getByLabel('Rotation').press('ArrowLeft')
  await page.getByRole('switch', { name: 'Outline' }).check()
  await page.getByRole('button', { name: 'Top left' }).press('Enter')
  const watermark: WatermarkSettings = {
    ...defaultWatermark,
    text,
    fontFamily: 'Noto Sans Bengali',
    fontWeight: 700,
    fontStyle: 'italic',
    color: '#ff0000',
    textAlign: 'right',
    fontSize: 0.055,
    letterSpacing: 0.01,
    opacity: 1,
    rotation: -1,
    outline: true,
    position: 'Top left',
  }
  const result = await page.evaluate(
    async ({ file, watermark, path }) => {
      const {
        renderExport,
      }: typeof import('../src/image-processing/render.ts') = await import(path)
      const preview = document.querySelector('canvas')
      const ctx = preview?.getContext('2d')
      if (!preview || !ctx) throw new Error('Missing preview')
      const blob = await renderExport(
        file,
        { watermark },
        { format: 'image/png' },
      )
      const bitmap = await createImageBitmap(blob)
      const output = document.createElement('canvas')
      output.width = bitmap.width
      output.height = bitmap.height
      const full = output.getContext('2d')
      if (!full) throw new Error('Missing export context')
      full.drawImage(bitmap, 0, 0)
      bitmap.close()
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      )
      const live = ctx.getImageData(0, 0, 720, 480).data
      const final = full.getImageData(0, 0, 720, 480).data
      let red = 0,
        outline = 0,
        different = 0
      for (let i = 0; i < live.length; i += 4) {
        if (live[i] === 255 && live[i + 1] === 0 && live[i + 3] > 240) red++
        // The thin white outline is antialiased. Neither the red fill nor
        // the black shadow contributes green to the transparent fixture.
        outline += (live[i + 1] * live[i + 3]) / (255 * 255)
        if (Math.abs(live[i + 3] - final[i + 3]) > 2) different++
      }
      let bengali = false
      document.fonts.forEach((face) => {
        if (face.family === 'Noto Sans Bengali' && face.status === 'loaded')
          bengali = true
      })
      return {
        red,
        outline,
        different,
        bengali,
      }
    },
    { file, watermark, path: '/src/image-processing/render.ts' },
  )
  expect(result.bengali).toBe(true)
  expect(result.red).toBeGreaterThan(100)
  expect(result.outline).toBeGreaterThan(50)
  expect(result.different).toBe(0)
  expect(outside).toEqual([])
})

test('a long rotated watermark fits the image and leaves all four borders clear', async ({
  page,
}) => {
  await openPhoto(page)
  await page.getByLabel('Watermark text').fill('W'.repeat(120))
  await page.getByRole('switch', { name: 'Outline' }).check()
  await page.getByLabel('Rotation').fill('45')
  await expect
    .poll(() =>
      page.locator('.active-photo').evaluate((canvas) => {
        if (!(canvas instanceof HTMLCanvasElement))
          throw new Error('Missing preview')
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('Missing drawing context')
        const { width, height } = canvas
        const { data } = ctx.getImageData(0, 0, width, height)
        let minY = height,
          maxY = 0
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 30) continue
          const x = Math.floor(i / 4) % width
          const y = Math.floor(i / 4 / width)
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1)
            return false
          minY = Math.min(y, minY)
          maxY = Math.max(y, maxY)
        }
        return maxY - minY > height * 0.85
      }),
    )
    .toBe(true)
})

test('the phone sheet leaves the active photo visible and keeps settings across layouts', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await openPhoto(page)
  await page.getByRole('button', { name: 'Watermark', exact: true }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('Watermark text').fill(text)
  await sheet.getByLabel('Font family').selectOption('Mrs Saint Delafield')
  await sheet.getByLabel('Rotation').press('End')
  await expect(page.locator('.active-photo')).toBeVisible()
  const photo = await page.locator('.active-photo').boundingBox()
  const panel = await sheet.boundingBox()
  if (!photo || !panel) throw new Error('Missing editor layout')
  expect(photo.y + photo.height).toBeLessThanOrEqual(panel.y)
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1200, height: 720 })
  await expect(page.getByLabel('Watermark text')).toHaveValue(text)
  await expect(page.getByLabel('Rotation')).toHaveValue('180')
  await expect(page.getByLabel('Font family')).toHaveValue(
    'Mrs Saint Delafield',
  )
  await expect(page.locator('.active-photo')).toBeVisible()
  await expect.poll(async () => (await pixels(page)).ink).toBeGreaterThan(0)
})
