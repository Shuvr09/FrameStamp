import { test, expect, type Page } from '@playwright/test'
import { defaultWatermark } from '../src/types/rendering.ts'

async function photo(
  page: Page,
  name = 'sample.png',
  mimeType = 'image/png',
  width = 640,
  height = 400,
) {
  const bytes = await page.evaluate(
    async ({ width, height, mimeType }) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Need a 2D context')
      ctx.fillStyle = 'teal'
      ctx.fillRect(0, 0, width, height)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, mimeType),
      )
      if (!blob || blob.type !== mimeType)
        throw new Error('Fixture encoding failed')
      return Array.from(new Uint8Array(await blob.arrayBuffer()))
    },
    { width, height, mimeType },
  )
  return { name, mimeType, buffer: Buffer.from(bytes) }
}

test.describe('local gallery', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/editor')
    await page.getByRole('button', { name: 'Choose photos' }).waitFor()
  })

  test('multiple formats, duplicate filenames, independent selection and active photo fallback', async ({
    page,
  }) => {
    const files = [
      await photo(page, 'same.png'),
      await photo(page, 'same.png', 'image/png', 300, 600),
      await photo(page, 'third.jpeg', 'image/jpeg'),
      await photo(page, 'fourth.webp', 'image/webp'),
    ]
    const requests: string[] = []
    page.on('request', (request) => {
      if (/^https?:/.test(request.url())) requests.push(request.url())
    })
    const picker = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Add Images' }).click()
    await (await picker).setFiles(files)
    const rows = page.getByRole('listitem')
    await expect(rows).toHaveCount(4)
    const active = page.locator('.active-photo')
    await expect(active).toHaveJSProperty('width', 640)
    await expect(rows.first().locator('img')).toHaveJSProperty(
      'naturalWidth',
      160,
    )
    await expect(rows.nth(1).locator('img')).toHaveJSProperty(
      'naturalHeight',
      160,
    )
    await rows
      .nth(1)
      .getByRole('button', { name: /Preview/ })
      .press('Enter')
    await expect(active).toHaveJSProperty('width', 300)
    await expect(page.locator('.preview-meta')).toContainText('300 × 600 px')
    await expect(page.locator('.preview-meta')).toContainText('PNG')
    await expect(page.locator('.preview-meta span[title]')).toHaveAttribute(
      'title',
      `${files[1].buffer.length} bytes`,
    )
    await rows.first().getByRole('checkbox').check()
    await rows.nth(2).getByRole('checkbox').check()
    await expect(page.getByText('2 images selected')).toBeVisible()
    await expect(page.getByLabel('Select all')).toHaveJSProperty(
      'indeterminate',
      true,
    )
    await page.getByRole('button', { name: 'Remove selected images' }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Remove', exact: true })
      .click()
    await expect(rows).toHaveCount(2)
    await expect(active).toHaveJSProperty('width', 300)
    await rows
      .first()
      .getByRole('button', { name: /Remove/ })
      .click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Remove', exact: true })
      .click()
    await expect(active).toHaveAttribute('aria-label', 'fourth.webp')
    await expect(page.getByText('0 images selected')).toBeVisible()
    await page.getByLabel('Select all').check()
    await expect(page.getByText('1 image selected')).toBeVisible()
    await page.getByRole('button', { name: 'Clear gallery' }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Clear gallery', exact: true })
      .click()
    await expect(rows).toHaveCount(0)
    await expect(page.getByText('Add photos to your gallery')).toBeVisible()
    expect(requests).toEqual([])
  })

  test('mixed drop reports per-file failures, imports untyped JPEG, and leaves a usable gallery', async ({
    page,
  }) => {
    const jpeg = await photo(page, 'real.jpg', 'image/jpeg')
    await page.locator('.preview-stage').evaluate(
      (stage, bytes) => {
        const transfer = new DataTransfer()
        transfer.items.add(
          new File(['text'], 'not-a-photo.txt', { type: 'text/plain' }),
        )
        transfer.items.add(
          new File([new Uint8Array([255, 216, 255, 1, 0])], 'corrupt.jpg', {
            type: 'image/jpeg',
          }),
        )
        transfer.items.add(
          new File([new Uint8Array(bytes)], 'wrong.png', { type: 'image/png' }),
        )
        transfer.items.add(new File([new Uint8Array(bytes)], 'real.jpg'))
        for (const type of ['dragover', 'drop']) {
          stage.dispatchEvent(
            new DragEvent(type, {
              dataTransfer: transfer,
              bubbles: true,
              cancelable: true,
            }),
          )
        }
      },
      [...jpeg.buffer],
    )
    await expect(page.locator('.active-photo')).toHaveJSProperty('width', 640)
    await expect(page.locator('.preview-meta')).toContainText('JPEG')
    const errors = page.getByRole('alert')
    await expect(errors).toContainText('not-a-photo.txt — Unsupported')
    await expect(errors).toContainText('corrupt.jpg — Could not decode')
    await expect(errors).toContainText('wrong.png — File type does not match')
    await expect(
      page
        .getByRole('list', { name: 'Image thumbnails' })
        .getByRole('listitem'),
    ).toHaveCount(1)
    await page.getByRole('button', { name: 'Dismiss errors' }).click()
    await expect(errors).toHaveCount(0)
    await page.locator('input[type=file]').setInputFiles(jpeg)
    await expect(page.getByRole('listitem')).toHaveCount(2)
  })

  test('an oriented JPEG keeps its original bytes when reselected and removed', async ({
    page,
  }) => {
    const file = await photo(page, 'portrait.jpg', 'image/jpeg', 480, 320)
    // JPEG APP1 segment with EXIF orientation 6 (90 degrees clockwise).
    const orientation = Buffer.from(
      'ffe1002245786966000049492a0008000000010012010300010000000600000000000000',
      'hex',
    )
    const bytes = Buffer.concat([
      file.buffer.subarray(0, 2),
      orientation,
      file.buffer.subarray(2),
    ])
    const picker = page.locator('input[type=file]')
    const original = await picker.evaluateHandle(
      (input, data) => {
        const transfer = new DataTransfer()
        const source = new File([new Uint8Array(data)], 'portrait.jpg', {
          type: 'image/jpeg',
        })
        transfer.items.add(source)
        if (!(input instanceof HTMLInputElement))
          throw new Error('Missing file input')
        input.files = transfer.files
        input.dispatchEvent(new Event('change', { bubbles: true }))
        return source
      },
      [...bytes],
    )
    const preview = page.locator('.active-photo')
    await expect(preview).toHaveJSProperty('width', 320)
    await expect(preview).toHaveJSProperty('height', 480)
    const finalSize = await original.evaluate(
      async (file, { path, watermark }) => {
        const {
          renderExport,
        }: typeof import('../src/image-processing/render.ts') = await import(
          path
        )
        const blob = await renderExport(
          file,
          { watermark },
          { format: 'image/jpeg' },
        )
        const output = await createImageBitmap(blob)
        const dimensions = [output.width, output.height]
        output.close()
        return dimensions
      },
      { path: '/src/image-processing/render.ts', watermark: defaultWatermark },
    )
    expect(finalSize).toEqual([320, 480])
    await expect(page.locator('.preview-meta')).toContainText('320 × 480 px')
    await expect(picker).toHaveValue('')
    await picker.setInputFiles({ ...file, buffer: bytes })
    await expect(page.getByRole('listitem')).toHaveCount(2)
    await page.getByLabel('Select all').check()
    await page.getByRole('button', { name: 'Remove selected images' }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Remove', exact: true })
      .click()
    await expect(preview).toHaveCount(0)
    const stored = await original.evaluate(async (source) =>
      Array.from(new Uint8Array(await source.arrayBuffer())),
    )
    expect(Buffer.from(stored).equals(bytes)).toBe(true)
    await original.dispose()
  })

  test('URLs are released on switch, removal, clear and navigation even without createImageBitmap', async ({
    page,
  }) => {
    await page.evaluate(() => {
      Object.defineProperty(window, 'createImageBitmap', { value: undefined })
      const create = URL.createObjectURL.bind(URL)
      const revoke = URL.revokeObjectURL.bind(URL)
      const live = new Set<string>()
      const report = () => (document.body.dataset.urls = String(live.size))
      URL.createObjectURL = (blob) => {
        const url = create(blob)
        live.add(url)
        report()
        return url
      }
      URL.revokeObjectURL = (url) => {
        live.delete(url)
        revoke(url)
        report()
      }
    })
    const input = page.locator('input[type=file]')
    const file = await photo(page)
    await input.setInputFiles([file, file])
    const urls = async (n: number) =>
      expect(page.locator('body')).toHaveAttribute('data-urls', String(n))
    await expect(page.getByRole('listitem')).toHaveCount(2)
    const active = page.locator('canvas.active-photo')
    await expect(active).toHaveJSProperty('width', 640)
    await urls(2)
    const first = await active.evaluateHandle((canvas) => canvas)
    await page
      .getByRole('button', { name: 'Preview sample.png, image 2' })
      .click()
    await expect(active).toBeVisible()
    expect(await first.evaluate((el) => el.getAttribute('width'))).toBe('0')
    await first.dispose()
    await urls(2)
    await page
      .getByRole('button', { name: 'Remove sample.png, image 2' })
      .click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Remove', exact: true })
      .click()
    await expect(active).toBeVisible()
    await urls(1)
    await page.getByRole('button', { name: 'Clear gallery' }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Clear gallery', exact: true })
      .click()
    await urls(0)
    await input.setInputFiles(file)
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await expect(active).toBeVisible()
    await urls(1)
    await page.getByRole('link', { name: 'FrameStamp home' }).click()
    await page.getByRole('button', { name: 'Leave editor' }).click()
    await urls(0)
  })

  test('a cancelled decode cannot repopulate the gallery or overlap the next batch', async ({
    page,
  }) => {
    const file = await photo(page, 'cancelled.png')
    const next = await photo(page, 'next.png')
    await page.evaluate(() => {
      const decode = window.createImageBitmap.bind(window)
      let calls = 0
      let live = 0
      let closed = 0
      const originalClose = ImageBitmap.prototype.close
      ImageBitmap.prototype.close = function () {
        live--
        document.body.dataset.closed = String(++closed)
        originalClose.call(this)
      }
      Object.defineProperty(window, 'createImageBitmap', {
        value: async (blob: Blob) => {
          const first = ++calls === 1
          if (++live > 1) document.body.dataset.overlap = 'true'
          if (first)
            await new Promise<void>((resolve) => {
              window.addEventListener('resume-decode', () => resolve(), {
                once: true,
              })
              document.body.dataset.waiting = 'true'
            })
          return decode(blob)
        },
      })
    })
    const input = page.locator('input[type=file]')
    await input.setInputFiles([file, file])
    await expect(page.locator('body')).toHaveAttribute('data-waiting', 'true')
    await expect(page.getByText('Importing 1 of 2')).toBeVisible()
    await page.getByRole('button', { name: 'Cancel import' }).click()
    await input.setInputFiles(next)
    await page.evaluate(() => window.dispatchEvent(new Event('resume-decode')))
    await expect(page.locator('.active-photo')).toHaveAttribute(
      'aria-label',
      'next.png',
    )
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await expect(page.locator('.active-photo')).toBeVisible()
    // Cancelled import, successful import and active photo rendering.
    await expect(page.locator('body')).toHaveAttribute('data-closed', '3')
    await expect(page.locator('body')).not.toHaveAttribute(
      'data-overlap',
      'true',
    )
  })

  test('mobile picker and gallery preserve the active image across layout changes', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    const file = await photo(
      page,
      'a-very-long-file-name-that-must-never-widen-any-panel.png',
    )
    await page.getByRole('button', { name: 'Gallery', exact: true }).click()
    const picker = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Add Images' }).click()
    await (await picker).setFiles(file)
    const sheet = page.getByRole('dialog')
    const row = sheet.getByRole('listitem')
    await row.getByRole('checkbox').check()
    expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    )
    await row.getByRole('button', { name: /Preview/ }).click()
    await expect(sheet).toBeHidden()
    await expect(page.locator('.active-photo')).toHaveJSProperty('width', 640)
    await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 320)
    await page.setViewportSize({ width: 1280, height: 720 })
    await expect(page.getByText('1 image selected')).toBeVisible()
    await expect(page.locator('.active-photo')).toHaveAttribute(
      'aria-label',
      file.name,
    )
  })
})
