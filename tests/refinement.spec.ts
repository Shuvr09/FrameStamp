import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function openEditor(page: Page) {
  await page.goto('/editor')
  await page
    .getByLabel('Choose local images')
    .setInputFiles([
      'src/assets/photos/alps.webp',
      'src/assets/photos/forest.webp',
    ])
  await page.locator('.watermark-selection').waitFor()
}

test('Before and After change only the preview, preserve pan and keep edited output', async ({
  page,
}) => {
  await page.goto('/editor')
  await page.getByLabel('Choose local images').evaluate(async (node) => {
    if (!(node instanceof HTMLInputElement))
      throw new Error('Missing file picker')
    const canvas = document.createElement('canvas')
    canvas.width = 960
    canvas.height = 640
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve),
    )
    if (!blob) throw new Error('Missing transparent fixture')
    const transfer = new DataTransfer()
    transfer.items.add(new File([blob], 'proof.png', { type: 'image/png' }))
    node.files = transfer.files
    node.dispatchEvent(new Event('change', { bubbles: true }))
  })
  const canvas = page.locator('.active-photo')
  await expect(canvas).toBeVisible()
  const hasMark = () =>
    canvas.evaluate((el) => {
      if (!(el instanceof HTMLCanvasElement)) throw new Error('Preview missing')
      return el
        .getContext('2d')
        ?.getImageData(0, 0, el.width, el.height)
        .data.some((v) => v > 0)
    })
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true })
  await expect.poll(hasMark).toBe(true)
  await button('Zoom in').click()
  await page.getByRole('group', { name: 'Photo viewport' }).press('ArrowLeft')
  const bounds = await canvas.boundingBox()
  await button('Before').press('Enter')
  await expect.poll(hasMark).toBe(false)
  await expect(page.locator('.watermark-selection')).toHaveCount(0)
  await expect(button('Undo')).toBeDisabled()
  await button('After').press('Space')
  await expect.poll(hasMark).toBe(true)
  expect(await canvas.boundingBox()).toEqual(bounds)
  await button('Before').click()
  await page.getByLabel('Export format').selectOption('image/png')
  await button('Export Photo').click()
  await expect(
    page.getByRole('heading', { name: 'Review export' }),
  ).toBeFocused()
  const event = page.waitForEvent('download')
  await button('Export and download').click()
  const data = await readFile(await (await event).path())
  const output = await page.evaluate(async (bytes) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)]))
    const c = document.createElement('canvas')
    c.width = bitmap.width
    c.height = bitmap.height
    const ctx = c.getContext('2d')
    if (!ctx) throw new Error('Missing canvas')
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()
    return [
      c.width,
      c.height,
      ctx.getImageData(0, 0, c.width, c.height).data.some((v) => v > 0),
    ]
  }, Array.from(data))
  expect(output).toEqual([960, 640, true])
  await expect(
    page.getByRole('heading', { name: 'Export summary' }),
  ).toBeFocused()
  await button('Done').click()
  await page.getByLabel('Watermark text').fill('Studio')
  await expect(button('After')).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(hasMark).toBe(true)
})

test('presets work with arrows, follow zoom and keep the rotation handle reachable at the top edge', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 720 })
  await openEditor(page)
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true })
  const mark = page.locator('.watermark-selection')
  const fit = await page.locator('.active-photo').boundingBox()
  await page.getByLabel('Edge margin').fill('0')
  await button('Bottom right').press('Home')
  await expect(button('Top left')).toBeFocused()
  await expect(page.locator('.rotate-handle')).toBeInViewport({ ratio: 0.99 })
  for (let i = 0; i < 4; i++) await button('Zoom in').press('Enter')
  await button('Top left').press('ArrowRight')
  await expect(button('Top center')).toBeFocused()
  await button('Top center').press('End')
  await expect(button('Bottom right')).toHaveAttribute('aria-pressed', 'true')
  await expect(mark).toBeInViewport({ ratio: 0.99 })
  await button('Fit to view').click()
  expect(await page.locator('.active-photo').boundingBox()).toEqual(fit)
})

test('Escape dismisses only the removal confirmation and restores gallery focus on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await openEditor(page)
  await page
    .getByRole('button', { name: 'Gallery', exact: true })
    .press('Enter')
  const clear = page.getByRole('button', { name: 'Clear gallery', exact: true })
  await clear.press('Enter')
  const confirm = page.getByRole('dialog', { name: 'Clear gallery?' })
  await expect(confirm).toHaveAccessibleDescription(/2 photos.*Original files/)
  await page.keyboard.press('Escape')
  await expect(clear).toBeFocused()
  await expect(page.locator('.thumbnail')).toHaveCount(2)
  await clear.press('Enter')
  await confirm.getByRole('button', { name: 'Clear gallery' }).press('Enter')
  await expect(page.getByRole('button', { name: 'Add Images' })).toBeFocused()
  await expect(page.locator('.thumbnail')).toHaveCount(0)
})

test('cancelling removal and leaving preserves the photo and its edits', async ({
  page,
}) => {
  await openEditor(page)
  await page.getByLabel('Watermark text').fill('Private session')
  await page.getByRole('button', { name: 'Remove alps.webp, image 1' }).click()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.getByRole('link', { name: 'FrameStamp home' }).click()
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await expect(page.getByLabel('Watermark text')).toHaveValue('Private session')
  await expect(page.locator('.thumbnail')).toHaveCount(2)
})

test('public pages and editor fit narrow and wide layouts with motion reduced', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const sizes = [375, 768, 1024, 1440]
  async function check() {
    const overflow = await page.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll(
          '.header-row,.editor-toolbar,.preview-tools,.preview-meta,.export-controls,.watermark-controls,.gallery-selection,dialog[open]',
        ),
      ]
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className),
    )
    expect(overflow).toEqual([])
  }
  for (const route of ['/', '/about']) {
    await page.goto(route)
    await page.evaluate(() => document.fonts.ready)
    for (const width of sizes) {
      await page.setViewportSize({ width, height: 800 })
      await check()
    }
  }
  await openEditor(page)
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 800 })
    await page
      .locator(
        '[data-layout="' +
          (width < 736 ? 'phone' : width < 1056 ? 'tablet' : 'desktop') +
          '"] .watermark-selection',
      )
      .waitFor()
    await expect(page.getByRole('button', { name: 'Before' })).toHaveCSS(
      'transition-duration',
      '0s',
    )
    await check()
  }
})
