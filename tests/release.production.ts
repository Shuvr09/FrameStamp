import { expect, test } from '@playwright/test'
import JSZip from 'jszip'
import { fixture, inspect, readDownload } from './download.ts'

for (const width of [375, 1440]) {
  test.describe(`production at ${width}px`, () => {
    const phone = width === 375
    test.use({
      viewport: { width, height: phone ? 812 : 900 },
      hasTouch: phone,
    })
    test('direct routes and local editing through single and ZIP downloads', async ({
      page,
      context,
      baseURL,
    }) => {
      const errors: string[] = []
      const network: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('websocket', (socket) => network.push(socket.url()))
      // Reject off-site activity even during initial asset loading.
      let editing = false
      context.on('request', (request) => {
        const url = new URL(request.url())
        if (
          /^https?:$/.test(url.protocol) &&
          (editing || url.origin !== baseURL || request.method() !== 'GET')
        )
          network.push(request.url())
      })
      const button = (name: string) =>
        page.getByRole('button', { name, exact: true })
      await page.goto('/')
      await expect(page).toHaveTitle('FrameStamp — Free Photo Watermark Editor')
      await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
        'href',
        '/favicon.svg',
      )
      const icon = await page.request.get('/favicon.svg')
      expect(icon.headers()['content-type']).toContain('image/svg+xml')
      await page.goto('/design-system')
      await expect(page).toHaveTitle('FrameStamp — Page not found')
      await page.goto('/about')
      await expect(page).toHaveTitle('FrameStamp — About')
      await page.goto('/editor')
      await page.reload({ waitUntil: 'networkidle' })
      await expect(button('Choose photos')).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      editing = true
      const photos = [
        await fixture(page, 960, 540, 'same.png'),
        await fixture(page, 420, 820, 'same.png'),
        {
          name: 'damaged.png',
          mimeType: 'image/png',
          buffer: Buffer.from('89504e470d0a1a0a', 'hex'),
        },
      ]
      const picker = page.getByLabel('Choose local images')
      // Retain the actual input Files before React resets the picker.
      const originals = await picker.evaluateHandle((input) => {
        const files: File[] = []
        if (!(input instanceof HTMLInputElement))
          throw new Error('Missing input')
        input.addEventListener(
          'change',
          () => files.push(...Array.from(input.files ?? [])),
          { once: true },
        )
        return files
      })
      await picker.setInputFiles(photos)
      await expect(page.getByRole('alert')).toContainText('damaged.png')
      await button('Dismiss errors').click()
      await expect(page.locator('.watermark-selection')).toBeVisible()
      if (phone) await button('Watermark').tap()
      await page.getByLabel('Watermark text').fill('Studio')
      await page.getByRole('tab', { name: 'Logo' }).click()
      await page
        .getByLabel('Local logo file')
        .setInputFiles(await fixture(page, 60, 30, 'brand.png', 'red'))
      await expect(button('Replace logo')).toBeVisible()
      await button('Center').click()
      // 20% of the 540px short edge gives 108px, centered at x=470 after the nudge.
      await page.getByLabel('Logo size').fill('20')
      await page.getByLabel('Opacity').fill('100')
      if (phone) await page.keyboard.press('Escape')
      await page.locator('.watermark-selection').press('Shift+ArrowLeft')
      if (phone) await button('Export').tap()
      await page.getByLabel('Export format').selectOption('image/png')
      await button('Export Photo').click()
      const single = await readDownload(page)
      expect(single.name).toBe('same_framestamp.png')
      expect(await inspect(page, single.data)).toMatchObject({
        width: 960,
        height: 540,
        minX: 416,
        maxX: 523,
        center: [255, 0, 0, 255],
      })
      await button('Done').click()
      if (phone && !(await button('Export All').isVisible()))
        await button('Export').tap()
      await button('Export All').click()
      const batch = await readDownload(page)
      expect(batch.name).toBe('FrameStamp.zip')
      const zip = await JSZip.loadAsync(batch.data, { checkCRC32: true })
      const second = 'same_framestamp_2.png'
      expect(Object.keys(zip.files)).toEqual([single.name, second])
      expect(
        (await zip.files[single.name].async('nodebuffer')).equals(single.data),
      ).toBe(true)
      expect(
        await inspect(page, await zip.files[second].async('nodebuffer')),
      ).toMatchObject({ width: 420, height: 820, center: [255, 0, 0, 255] })
      await button('Done').click()
      const after = await originals.evaluate((files) =>
        Promise.all(
          files.map(async (file) =>
            Array.from(new Uint8Array(await file.arrayBuffer())),
          ),
        ),
      )
      await originals.dispose()
      expect(after.map((bytes) => Buffer.from(bytes))).toEqual(
        photos.map((p) => p.buffer),
      )
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width)
      expect(errors).toEqual([])
      expect(network).toEqual([])
    })
  })
}
