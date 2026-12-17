import { test, expect, type Page } from '@playwright/test'
import { defaultLogo } from '../src/types/rendering.ts'

async function raster(
  page: Page,
  name: string,
  width: number,
  height: number,
  mimeType = 'image/png',
  photo = false,
) {
  const bytes = await page.evaluate(
    async ({ width, height, mimeType, photo }) => {
      const c = document.createElement('canvas')
      c.width = width
      c.height = height
      const ctx = c.getContext('2d')
      if (!ctx) throw new Error('Missing fixture canvas')
      ctx.fillStyle = photo ? '#0000ff' : '#ff0000'
      ctx.fillRect(0, 0, width, height)
      if (!photo)
        ctx.clearRect(width * 0.4, height * 0.4, width * 0.2, height * 0.2)
      const blob = await new Promise<Blob | null>((resolve) =>
        c.toBlob(resolve, mimeType),
      )
      if (!blob || blob.type !== mimeType)
        throw new Error('Fixture encoding failed')
      return Array.from(new Uint8Array(await blob.arrayBuffer()))
    },
    { width, height, mimeType, photo },
  )
  return { name, mimeType, buffer: Buffer.from(bytes) }
}

async function photo(page: Page) {
  await page
    .getByLabel('Choose local images')
    .setInputFiles(await raster(page, 'photo.png', 800, 600, 'image/png', true))
  await expect(page.locator('.active-photo')).toBeVisible()
}

async function pixel(page: Page, x: number, y: number) {
  return page.locator('.active-photo').evaluate(
    (canvas, { x, y }) => {
      if (!(canvas instanceof HTMLCanvasElement))
        throw new Error('Missing photo canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Missing preview context')
      return Array.from(ctx.getImageData(x, y, 1, 1).data)
    },
    { x, y },
  )
}

const blue = [0, 0, 255, 255]

test.beforeEach(async ({ page }) => {
  await page.goto('/editor')
  await page.getByRole('button', { name: 'Choose photos' }).waitFor()
})

test('transparent PNG composites onto a photograph and each mode retains independent controls', async ({
  page,
}) => {
  await photo(page)
  const file = await raster(page, 'wide.png', 200, 100)
  await page.getByLabel('Watermark text').fill('Studio')
  await page.getByLabel('Opacity').fill('63')
  await page.getByRole('tab', { name: 'Logo' }).click()
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Choose Logo' }).press('Enter')
  await (await chooser).setFiles(file)
  await expect(
    page.getByRole('img', { name: 'Logo preview: wide.png' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Center', exact: true }).click()
  await page.getByLabel('Logo size').fill('40')
  await page.getByLabel('Opacity').fill('50')
  // 240 by 120 on blue. The transparent cutout stays blue.
  await expect
    .poll(async () => (await pixel(page, 300, 300))[0])
    .toBeCloseTo(128, -1)
  expect(await pixel(page, 400, 300)).toEqual(blue)
  expect(await pixel(page, 400, 200)).toEqual(blue)
  expect(await pixel(page, 275, 300)).toEqual(blue)
  await page.getByLabel('Rotation').fill('90')
  await expect.poll(() => pixel(page, 300, 300)).toEqual(blue)
  expect(await pixel(page, 400, 200)).toEqual([128, 0, 127, 255])
  await page.getByRole('tab', { name: 'Text' }).click()
  await expect(page.getByLabel('Watermark text')).toHaveValue('Studio')
  await expect(page.getByLabel('Opacity')).toHaveValue('63')
  await expect(page.getByLabel('Rotation')).toHaveValue('0')
  await expect.poll(() => pixel(page, 400, 200)).toEqual(blue)
  await page.getByRole('tab', { name: 'Logo' }).click()
  await expect(page.getByLabel('Logo size')).toHaveValue('40')
  await expect(page.getByLabel('Opacity')).toHaveValue('50')
  await expect(page.getByLabel('Rotation')).toHaveValue('90')
  await expect.poll(() => pixel(page, 400, 200)).toEqual([128, 0, 127, 255])
  await page.getByLabel('Opacity').fill('0')
  await expect.poll(() => pixel(page, 400, 200)).toEqual(blue)
  await page.getByRole('button', { name: 'Reset to defaults' }).click()
  await expect(page.getByLabel('Logo size')).toHaveValue('25')
  await expect(page.getByText('wide.png', { exact: true })).toBeVisible()
  await expect
    .poll(async () => (await pixel(page, 650, 540))[0])
    .toBeGreaterThan(190)
  await page.getByRole('button', { name: 'Remove logo' }).click()
  await expect.poll(() => pixel(page, 650, 540)).toEqual(blue)
  await expect(page.getByLabel('Logo size')).toBeDisabled()
})

test('logo drop is separate from photos, invalid replacements keep the current logo, and fallback URLs are revoked', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Logo' }).click()
  const logo = await raster(page, 'portrait.jpg', 80, 240, 'image/jpeg')
  const replacement = await raster(page, 'square.webp', 150, 150, 'image/webp')
  const requests: string[] = []
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) requests.push(req.url())
  })
  await page.evaluate(() => {
    Object.defineProperty(window, 'createImageBitmap', { value: undefined })
    const create = URL.createObjectURL.bind(URL)
    const revoke = URL.revokeObjectURL.bind(URL)
    const live = new Set<string>()
    URL.createObjectURL = (blob) => {
      const url = create(blob)
      live.add(url)
      document.body.dataset.live = String(live.size)
      return url
    }
    URL.revokeObjectURL = (url) => {
      revoke(url)
      live.delete(url)
      document.body.dataset.live = String(live.size)
    }
  })
  await page.getByText('Drop a logo here').evaluate(
    (el, bytes) => {
      const transfer = new DataTransfer()
      transfer.items.add(
        new File([new Uint8Array(bytes)], 'portrait.jpg', {
          type: 'image/jpeg',
        }),
      )
      el.dispatchEvent(
        new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          dataTransfer: transfer,
        }),
      )
    },
    [...logo.buffer],
  )
  await expect(page.getByText('80 × 240 px')).toBeVisible()
  await expect(page.getByText('No images in gallery')).toBeVisible()
  const input = page.getByLabel('Local logo file')
  const alert = page.getByRole('alert')
  await input.setInputFiles({
    name: 'drawing.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
  })
  await expect(alert).toContainText('Unsupported')
  await input.setInputFiles({
    name: 'corrupt.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from([255, 216, 255, 1]),
  })
  await expect(alert).toContainText('Could not decode')
  await expect(page.getByText('portrait.jpg')).toBeVisible()
  await input.setInputFiles(replacement)
  await expect(page.getByText('150 × 150 px')).toBeVisible()
  await expect(alert).toHaveCount(0)
  await expect(page.getByText('portrait.jpg')).toHaveCount(0)
  await page.getByRole('button', { name: 'Remove logo' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-live', '0')
  expect(requests).toEqual([])
})

test('a tall logo and its square replacement keep their proportions across phone sheet remounts', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await photo(page)
  const open = page.getByRole('button', { name: 'Watermark', exact: true })
  await open.click()
  await page.getByRole('tab', { name: 'Logo' }).click()
  const input = page.getByLabel('Local logo file')
  await input.setInputFiles(
    await raster(page, 'tall.jpg', 100, 300, 'image/jpeg'),
  )
  const panel = page.getByRole('dialog')
  await panel.getByRole('button', { name: 'Center', exact: true }).click()
  await panel.getByLabel('Logo size').fill('50')
  await panel.getByLabel('Opacity').fill('100')
  // 100 x 300, centered on an 800 x 600 photo.
  await expect
    .poll(async () => (await pixel(page, 400, 160))[0])
    .toBeGreaterThan(240)
  expect(await pixel(page, 340, 300)).toEqual(blue)
  await page.keyboard.press('Escape')
  await open.click()
  await expect(page.getByRole('tab', { name: 'Logo' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(panel.getByLabel('Logo size')).toHaveValue('50')
  await input.setInputFiles(
    await raster(page, 'square.webp', 150, 150, 'image/webp'),
  )
  await expect
    .poll(async () => (await pixel(page, 260, 300))[0])
    .toBeGreaterThan(240)
  expect(await pixel(page, 400, 140)).toEqual(blue)
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  )
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(
    page.getByRole('img', { name: 'Logo preview: square.webp' }),
  ).toBeVisible()
  await expect
    .poll(async () => (await pixel(page, 260, 300))[0])
    .toBeGreaterThan(240)
})

test('replacing, removing and navigating release cached canvases and ignore a late decode', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Logo' }).click()
  const first = await raster(page, 'first.png', 96, 48)
  const next = await raster(page, 'next.png', 120, 60)
  const delayed = await raster(page, 'pending.png', 200, 100)
  const input = page.getByLabel('Local logo file')
  await page.evaluate(() => {
    const native = document.createElement.bind(document)
    const surfaces: HTMLCanvasElement[] = []
    document.createElement = new Proxy(native, {
      apply(fn, self, args) {
        const el = Reflect.apply(fn, self, args)
        if (el instanceof HTMLCanvasElement) surfaces.push(el)
        return el
      },
    })
    window.addEventListener('audit-logo', () => {
      document.body.dataset.canvases = String(
        surfaces.filter((c) => c.width && c.height).length,
      )
    })
    const decode = window.createImageBitmap.bind(window)
    let closed = 0
    const close = ImageBitmap.prototype.close
    ImageBitmap.prototype.close = function () {
      close.call(this)
      document.body.dataset.closed = String(++closed)
    }
    Object.defineProperty(window, 'createImageBitmap', {
      value: async (file: File) => {
        if (file.name === 'pending.png')
          await new Promise<void>((resolve) => {
            window.addEventListener('resume-logo', () => resolve(), {
              once: true,
            })
            document.body.dataset.waiting = 'true'
          })
        return decode(file)
      },
    })
  })
  const audit = () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event('audit-logo'))
      return Number(document.body.dataset.canvases)
    })
  await input.setInputFiles(first)
  await expect(page.getByText('first.png')).toBeVisible()
  await input.setInputFiles(next)
  await expect(page.getByText('next.png')).toBeVisible()
  // One clean raster and one visible logo preview.
  await expect.poll(audit).toBe(2)
  await input.setInputFiles(delayed)
  await expect(page.locator('body')).toHaveAttribute('data-waiting', 'true')
  await page.getByRole('button', { name: 'Remove logo' }).click()
  await page.evaluate(() => window.dispatchEvent(new Event('resume-logo')))
  await expect(page.locator('body')).toHaveAttribute('data-closed', '3')
  await expect.poll(audit).toBe(0)
  await expect(page.getByRole('button', { name: 'Choose Logo' })).toBeVisible()
  await input.setInputFiles(first)
  await expect(page.getByText('first.png')).toBeVisible()
  await page.getByRole('link', { name: 'FrameStamp home' }).click()
  await page.getByRole('button', { name: 'Leave editor' }).click()
  await expect.poll(audit).toBe(0)
})

test('final PNG reads the original logo after its reduced preview was discarded', async ({
  page,
}) => {
  const result = await page.evaluate(
    async ({ path, defaults }) => {
      const {
        prepareLogo,
        preparePreview,
        renderExport,
      }: typeof import('../src/image-processing/render.ts') = await import(path)
      async function png(width: number, height: number, paint: boolean) {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('Missing drawing context')
        if (paint) {
          ctx.fillStyle = 'red'
          ctx.fillRect(0, 0, width, height)
          ctx.clearRect(width / 3, 0, width / 3, height)
        }
        const data = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve),
        )
        canvas.width = canvas.height = 0
        if (!data) throw new Error('Missing PNG')
        return new File([data], 'source.png', { type: 'image/png' })
      }
      const file = await png(2400, 1800, false)
      const asset = await prepareLogo(await png(2000, 1000, true))
      const watermark = {
        ...defaults,
        asset,
        scale: 0.6,
        rotation: 90,
        opacity: 0.5,
        position: { u: 0.5, v: 0.5 },
      }
      const preview = await preparePreview(file)
      const target = document.createElement('canvas')
      await preview.render(target, { watermark })
      function sample() {
        const ctx = target.getContext('2d')
        if (!ctx) throw new Error('Missing drawing context')
        const { width, height } = target
        return [
          [0, 0],
          [0, -0.25],
          [0.14, 0.25],
          [0.16, 0.25],
          [0, 0.31],
        ].map(
          ([dx, dy]) =>
            ctx.getImageData(
              width / 2 + dx * height,
              height / 2 + dy * height,
              1,
              1,
            ).data[3],
        )
      }
      const reduced = sample()
      const cachedWidth = asset.source.width
      preview.release()
      asset.release()
      const output = await renderExport(
        file,
        { watermark },
        { format: 'image/png' },
      )
      const bitmap = await createImageBitmap(output)
      target.width = bitmap.width
      target.height = bitmap.height
      target.getContext('2d')?.drawImage(bitmap, 0, 0)
      bitmap.close()
      return {
        width: target.width,
        height: target.height,
        reduced,
        full: sample(),
        cachedWidth,
        released: asset.source.width,
      }
    },
    {
      path: '/src/image-processing/render.ts',
      defaults: { ...defaultLogo, asset: null },
    },
  )
  expect(result).toEqual({
    width: 2400,
    height: 1800,
    reduced: [0, 128, 128, 0, 0],
    full: [0, 128, 128, 0, 0],
    cachedWidth: 1600,
    released: 0,
  })
})
