import { test, expect, type Page } from '@playwright/test'
import { fixture, readDownload, inspect } from './download.ts'
import JSZip from 'jszip'

async function setup(page: Page) {
  await page.goto('/editor')
  await page
    .getByLabel('Choose local images')
    .setInputFiles([
      await fixture(page, 2000, 800, 'same.png'),
      await fixture(page, 300, 600, 'same.png'),
      await fixture(page, 400, 400, 'third.png'),
    ])
  await expect(page.locator('.thumbnail')).toHaveCount(3)
  await page.locator('.watermark-selection').waitFor()
}

test('the downloaded JPEG applies EXIF orientation once and omits the original EXIF segment', async ({
  page,
}) => {
  await page.goto('/editor')
  const original = await fixture(page, 320, 180, 'rotated.jpg', 'teal')
  // Synthetic APP1 header with EXIF orientation 6.
  const exif = Buffer.from(
    'ffe1002245786966000049492a0008000000010012010300010000000600000000000000',
    'hex',
  )
  const source = Buffer.concat([
    original.buffer.subarray(0, 2),
    exif,
    original.buffer.subarray(2),
  ])
  await page
    .getByLabel('Choose local images')
    .setInputFiles({ ...original, buffer: source })
  await page.getByRole('button', { name: 'Export Photo' }).click()
  const { data, name } = await readDownload(page)
  expect(name).toBe('rotated_framestamp.jpg')
  expect(data.includes(exif)).toBe(false)
  expect(await inspect(page, data)).toMatchObject({ width: 180, height: 320 })
})

test('active photo download uses full resolution, chosen encoders and revokes the download URL', async ({
  page,
}) => {
  await setup(page)
  await page.locator('.gallery-thumbnails input').last().check()
  await expect(page.locator('canvas.active-photo')).toHaveJSProperty(
    'width',
    1600,
  )
  const requests: string[] = []
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url())
  })
  for (const format of ['jpeg', 'webp', 'png']) {
    await page.getByLabel('Export format').selectOption('image/' + format)
    if (format === 'png')
      await expect(page.getByLabel('Quality')).toBeDisabled()
    else await page.getByLabel('Quality').fill('72')
    await page.getByRole('button', { name: 'Export Photo' }).click()
    const dlg = page.getByRole('dialog', { name: 'Review export' })
    await expect(dlg).toContainText('EXIF')
    if (format !== 'png') await expect(dlg).toContainText('72%')
    await dlg.getByLabel('File name').fill('Peaks')
    await dlg.getByLabel('Suffix').fill('_client')
    const { name, data } = await readDownload(page)
    expect(name).toBe('Peaks_client.' + (format === 'jpeg' ? 'jpg' : format))
    if (format === 'jpeg')
      expect(data.subarray(0, 3).toString('hex')).toBe('ffd8ff')
    if (format === 'webp') expect(data.subarray(8, 12).toString()).toBe('WEBP')
    if (format === 'png') expect(data.subarray(1, 4).toString()).toBe('PNG')
    const info = await inspect(page, data)
    expect(info).toMatchObject({ width: 2000, height: 800 })
    expect(info.center[3]).toBe(format === 'jpeg' ? 255 : 0)
    const link = page.getByRole('link', { name: /Download .* again/ })
    const url = await link.getAttribute('href')
    if (!url) throw new Error('No recovery download')
    await page.getByRole('button', { name: 'Done' }).click()
    await expect
      .poll(() =>
        page.evaluate(async (url) => {
          try {
            return (await fetch(url)).ok
          } catch {
            return false
          }
        }, url),
      )
      .toBe(false)
  }
  expect(requests).toEqual([])
})

test('selected ZIP uses stable names, per-photo original logos and text without editor guides', async ({
  page,
}) => {
  await setup(page)
  await page.getByRole('switch', { name: 'This photo only' }).check()
  await page.getByRole('tab', { name: 'Logo' }).click()
  await page
    .getByLabel('Local logo file')
    .setInputFiles(await fixture(page, 50, 50, 'red.png', 'red'))
  await page.getByRole('button', { name: 'Center', exact: true }).click()
  await page.getByLabel('Opacity').fill('100')
  const checks = page.locator('.gallery-thumbnails input')
  await checks.first().check()
  await checks.nth(1).check()
  await page.locator('.thumbnail').last().click()
  await page.getByLabel('Export format').selectOption('image/png')
  await page.getByRole('button', { name: 'Export Selected' }).click()
  const { name, data } = await readDownload(page)
  expect(name).toBe('FrameStamp.zip')
  const zip = await JSZip.loadAsync(data, { checkCRC32: true })
  expect(Object.keys(zip.files)).toEqual([
    'same_framestamp.png',
    'same_framestamp_2.png',
  ])
  const first = await inspect(
    page,
    await zip.files['same_framestamp.png'].async('nodebuffer'),
  )
  expect(first).toMatchObject({
    width: 2000,
    height: 800,
    center: [255, 0, 0, 255],
    minX: 900,
    maxX: 1099,
  })
  const second = await inspect(
    page,
    await zip.files['same_framestamp_2.png'].async('nodebuffer'),
  )
  expect(second).toMatchObject({ width: 300, height: 600 })
  expect(second.minX).toBeGreaterThan(150)
  expect(second.maxX).toBeLessThan(300)
  await expect(page.getByRole('dialog')).toContainText(
    '2 completed · 0 failed · 0 cancelled',
  )
})

test('an encoder fallback fails just that file and retry downloads only the failure', async ({
  page,
}) => {
  await setup(page)
  await page.evaluate(() => {
    const native = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = function (cb, format, quality) {
      if (this.width === 300) {
        HTMLCanvasElement.prototype.toBlob = native
        return native.call(this, cb, 'image/png')
      }
      native.call(this, cb, format, quality)
    }
  })
  await page.getByRole('button', { name: 'Export All' }).click()
  const zip = await JSZip.loadAsync((await readDownload(page)).data, {
    checkCRC32: true,
  })
  expect(Object.keys(zip.files)).toEqual([
    'same_framestamp.jpg',
    'third_framestamp.jpg',
  ])
  const dlg = page.getByRole('dialog')
  await expect(dlg).toContainText('2 completed · 1 failed')
  await expect(dlg).toContainText('cannot encode image/jpeg')
  const retry = await readDownload(page, 'Retry failed')
  expect(retry.name).toBe('same_framestamp_2.jpg')
  expect(await inspect(page, retry.data)).toMatchObject({
    width: 300,
    height: 600,
  })
  await expect(dlg).toContainText('3 completed · 0 failed')
})

test('cancelling during a pending encode stops the queue before a second decode and suppresses download', async ({
  page,
}) => {
  await setup(page)
  const downloads: string[] = []
  page.on('download', (d) => downloads.push(d.suggestedFilename()))
  await page.evaluate(() => {
    const native = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = function (cb, ...args) {
      document.body.dataset.encoding = 'true'
      window.addEventListener(
        'resume-encoding',
        () => native.call(this, cb, ...args),
        { once: true },
      )
    }
    const decode = window.createImageBitmap
    window.createImageBitmap = new Proxy(decode, {
      apply(target, receiver, args) {
        document.body.dataset.calls = String(
          Number(document.body.dataset.calls ?? 0) + 1,
        )
        return Reflect.apply(target, receiver, args)
      },
    })
  })
  await page.getByRole('button', { name: 'Export All' }).click()
  await page.getByRole('button', { name: 'Export and download' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-encoding', 'true')
  await expect(page.getByRole('progressbar')).toHaveJSProperty('value', 0)
  await page.getByRole('button', { name: 'Cancel export' }).click()
  await page.evaluate(() => window.dispatchEvent(new Event('resume-encoding')))
  await expect(page.getByRole('dialog')).toContainText(
    '0 completed · 0 failed · 3 cancelled',
  )
  await expect(page.locator('body')).toHaveAttribute('data-calls', '1')
  expect(downloads).toEqual([])
})

test('a download that throws releases its URL and can be retried', async ({
  page,
}) => {
  await setup(page)
  await page.evaluate(() => {
    const native = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function () {
      HTMLAnchorElement.prototype.click = native
      document.body.dataset.failedDownload = this.href
      throw new DOMException('Blocked')
    }
  })
  await page.getByRole('button', { name: 'Export Photo' }).click()
  await page.getByRole('button', { name: 'Export and download' }).click()
  await expect(page.getByRole('dialog')).toContainText(
    'Download could not be prepared',
  )
  await expect(
    page.getByRole('link', { name: /Download .* again/ }),
  ).toHaveCount(0)
  expect(
    await page.evaluate(async () => {
      const url = document.body.dataset.failedDownload
      if (!url) throw new Error('Missing attempted URL')
      return fetch(url).then(
        () => true,
        () => false,
      )
    }),
  ).toBe(false)
  expect((await readDownload(page, 'Retry failed')).name).toBe(
    'same_framestamp.jpg',
  )
})

test('mobile split downloads keep filenames across groups and panel changes', async ({
  page,
}) => {
  await setup(page)
  await page.setViewportSize({ width: 320, height: 690 })
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  await page.getByRole('button', { name: 'Export All' }).click()
  const panel = page.getByRole('dialog', { name: 'Review export' })
  await panel.getByLabel('Photos per download').selectOption('2')
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  )
  const first = await readDownload(page, 'Export first 2')
  expect(first.name).toBe('FrameStamp-part-1.zip')
  await page.setViewportSize({ width: 1024, height: 740 })
  const second = await readDownload(page, 'Export next 1')
  expect(second.name).toBe('third_framestamp.jpg')
  await expect(page.getByRole('dialog')).toContainText('3 completed')
})
