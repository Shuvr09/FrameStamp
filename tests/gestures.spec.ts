import { test, expect, type Page, type Locator } from '@playwright/test'

async function box(locator: Locator) {
  const rect = await locator.boundingBox()
  if (!rect) throw new Error('Expected a visible rectangle')
  return { ...rect, cx: rect.x + rect.width / 2, cy: rect.y + rect.height / 2 }
}
async function drag(page: Page, handle: Locator, x: number, y: number) {
  const rect = await box(handle)
  await page.mouse.move(rect.cx, rect.cy)
  await page.mouse.down()
  await page.mouse.move(x, y, { steps: 8 })
  await page.mouse.up()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/editor')
  await page
    .getByLabel('Choose local images')
    .setInputFiles([
      'src/assets/photos/alps.webp',
      'src/assets/photos/forest.webp',
    ])
  await page.locator('.watermark-selection').waitFor()
  await expect(page.locator('.thumbnail')).toHaveCount(2)
})

test('center guides, drag history, Escape and keyboard nudging respect original pixels', async ({
  page,
}) => {
  const selection = page.locator('.watermark-selection')
  const original = await box(selection)
  const photo = await box(page.locator('.active-photo'))
  await page.mouse.move(original.cx, original.cy)
  await page.mouse.down()
  await page.mouse.move(photo.cx + 2, photo.cy - 3, { steps: 9 })
  await expect(page.locator('.center-guide')).toHaveCount(2)
  await page.mouse.up()
  await expect(page.locator('.center-guide')).toHaveCount(0)
  expect((await box(selection)).cx).toBeCloseTo(photo.cx, 1)
  expect((await box(selection)).cy).toBeCloseTo(photo.cy, 1)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  expect((await box(selection)).cx).toBeCloseTo(original.cx, 1)
  await expect(
    page.getByRole('button', { name: 'Undo', exact: true }),
  ).toBeDisabled()
  await page.keyboard.press('Control+Shift+z')
  expect((await box(selection)).cx).toBeCloseTo(photo.cx, 1)
  await page.mouse.move(photo.cx, photo.cy)
  await page.mouse.down()
  await page.mouse.move(photo.cx - 100, photo.cy - 50)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  expect((await box(selection)).cx).toBeCloseTo(photo.cx, 1)
  await selection.press('ArrowRight')
  await selection.press('Shift+ArrowDown')
  const after = await box(selection)
  expect(after.cx - photo.cx).toBeCloseTo(photo.width / 1500, 1)
  expect(after.cy - photo.cy).toBeCloseTo((10 * photo.height) / 1000, 1)
})

test('corner drag, rotation and pan use the zoomed image coordinates', async ({
  page,
}) => {
  const selection = page.locator('.watermark-selection')
  const photo = page.locator('.active-photo')
  await page.getByRole('button', { name: 'Center', exact: true }).click()
  const initial = await box(selection)
  const handle = page.locator('[data-corner="se"]')
  const corner = await box(handle)
  await drag(
    page,
    handle,
    corner.cx + initial.width * 0.5,
    corner.cy + initial.height * 0.5,
  )
  const larger = await box(selection)
  expect(larger.width / initial.width).toBeCloseTo(1.5, 1)
  expect(larger.x).toBeCloseTo(initial.x, 1)
  await drag(page, page.locator('.rotate-handle'), larger.cx + 70, larger.cy)
  expect(Number(await page.getByLabel('Rotation').inputValue())).toBeCloseTo(
    90,
    -1,
  )
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.getByLabel('Rotation')).toHaveValue('0')
  const fit = await box(photo)
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await page.getByRole('button', { name: 'Zoom in' }).click()
  const zoomed = await box(photo)
  expect(zoomed.width / fit.width).toBeCloseTo(1.5, 2)
  await page.mouse.move(fit.cx, fit.cy - 90)
  await page.mouse.down()
  await page.mouse.move(fit.cx + 50, fit.cy - 90)
  await page.mouse.up()
  const panned = await box(photo)
  expect(panned.cx - zoomed.cx).toBeCloseTo(50, 0)
  await drag(
    page,
    selection,
    panned.x + panned.width * 0.4,
    panned.y + panned.height * 0.55,
  )
  await page.getByRole('button', { name: 'Fit to view' }).click()
  const atFit = await box(selection)
  expect((atFit.cx - fit.x) / fit.width).toBeCloseTo(0.4, 2)
  expect((atFit.cy - fit.y) / fit.height).toBeCloseTo(0.55, 2)
})

test('a slider drag is one step and a tiny mark stays draggable', async ({
  page,
}) => {
  const slider = page.getByLabel('Font size')
  await slider.scrollIntoViewIfNeeded()
  const track = await box(slider)
  await drag(page, slider, track.x, track.cy)
  await expect(slider).toHaveValue('1')
  const undo = page.getByRole('button', { name: 'Undo', exact: true })
  await undo.click()
  await expect(slider).toHaveValue('5')
  await expect(undo).toBeDisabled()
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await page.getByLabel('Watermark text').fill('S')
  const selection = page.locator('.watermark-selection')
  await expect.poll(async () => (await box(selection)).width).toBeLessThan(10)
  const photo = await box(page.locator('.active-photo'))
  await drag(page, selection, photo.cx, photo.cy)
  expect((await box(selection)).cx).toBeCloseTo(photo.cx, 1)
  await expect(slider).toHaveValue('1')
})

test('photo overrides isolate changes and applying to all is reversible across photos', async ({
  page,
}) => {
  const text = page.getByLabel('Watermark text')
  const scope = page.getByRole('switch', { name: 'This photo only' })
  const [first, second] = await page.locator('.thumbnail').all()
  await text.fill('Shared studio')
  await scope.check()
  await text.fill('Private edit')
  await page.getByLabel('Edge margin').fill('12')
  await second.click()
  await expect(scope).not.toBeChecked()
  await expect(text).toHaveValue('Shared studio')
  await expect(page.getByLabel('Edge margin')).toHaveValue('3')
  await first.click()
  await expect(text).toHaveValue('Private edit')
  await page.getByRole('button', { name: 'Apply to all' }).click()
  await second.click()
  await expect(text).toHaveValue('Private edit')
  await expect(page.getByLabel('Edge margin')).toHaveValue('12')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(text).toHaveValue('Shared studio')
  await first.click()
  await expect(scope).toBeChecked()
  await scope.uncheck()
  await expect(text).toHaveValue('Shared studio')
})

test('a logo can be dragged, removed and restored without retaining its old canvas', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Logo' }).click()
  await page
    .getByLabel('Local logo file')
    .setInputFiles('src/assets/photos/shore.webp')
  const photo = await box(page.locator('.active-photo'))
  await page.getByRole('img', { name: 'Logo preview: shore.webp' }).waitFor()
  const selection = page.locator('.watermark-selection')
  await selection.waitFor()
  await drag(page, selection, photo.cx, photo.cy)
  await page.getByRole('button', { name: 'Remove logo' }).click()
  await expect(selection).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await page.getByRole('img', { name: 'Logo preview: shore.webp' }).waitFor()
  await selection.waitFor()
  expect((await box(selection)).cx).toBeCloseTo(photo.cx, 1)
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect(selection).toHaveCount(0)
})

test('touch moves the watermark on a narrow preview, with clipping opt-in only', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 375, height: 740 })
  await page.locator('[data-layout=phone] .watermark-selection').waitFor()
  const selection = page.locator('.watermark-selection')
  await selection.waitFor()
  const photo = await box(page.locator('.active-photo'))
  const start = await box(selection)
  const touch = await context.newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: start.cx, y: start.cy }],
  })
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: photo.cx, y: photo.cy }],
  })
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  })
  await expect
    .poll(async () => (await box(selection)).cx)
    .toBeCloseTo(photo.cx, 0)
  await drag(page, selection, photo.x, photo.y)
  expect((await box(selection)).x).toBeGreaterThan(photo.x)
  await page.getByRole('button', { name: 'Watermark', exact: true }).click()
  await page.getByLabel('Allow overflow').check()
  await page.keyboard.press('Escape')
  await drag(page, selection, photo.x, photo.y)
  expect((await box(selection)).x).toBeLessThan(photo.x)
})
