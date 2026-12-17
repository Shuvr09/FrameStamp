import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/editor')
})

test('empty desktop workspace enables import and text settings but keeps export disabled', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await expect(page).toHaveTitle('FrameStamp — Editor')
  await expect(
    page.getByRole('complementary', { name: 'Image Gallery' }),
  ).toBeVisible()
  await expect(
    page.getByRole('complementary', { name: 'Watermark' }),
  ).toBeVisible()
  await expect(page.getByText('0 images selected')).toBeVisible()
  await expect(
    page.getByRole('list', { name: 'Image thumbnails' }).getByRole('listitem'),
  ).toHaveCount(0)
  await expect(page.getByText('Add photos to your gallery')).toBeVisible()
  await expect(page.locator('.preview-meta')).toHaveText(
    /Original size\s*—\s*Format\s*—/,
  )
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('input[type=file]')).toHaveJSProperty(
    'multiple',
    true,
  )
  await expect(page.getByRole('button', { name: 'Add Images' })).toBeEnabled()
  for (const name of [
    'Remove selected images',
    'Undo',
    'Redo',
    'Zoom in',
    'Zoom out',
    'Fit to view',
    'Export Selected',
    'Export All',
  ]) {
    await expect(page.getByRole('button', { name, exact: true })).toBeDisabled()
  }
  await expect(
    page.getByRole('button', { name: 'Reset to defaults' }),
  ).toBeEnabled()
  await expect(
    page.getByRole('textbox', { name: 'Watermark text' }),
  ).toBeEnabled()
  await expect(page.getByLabel('Text color')).toBeEnabled()
  await expect(
    page
      .getByRole('group', { name: 'Position' })
      .getByRole('button', { disabled: false }),
  ).toHaveCount(9)
  await expect(page.getByRole('slider', { disabled: true })).toHaveCount(1)
  await expect(page.getByRole('combobox', { disabled: true })).toHaveCount(1)
  const prevented = await page
    .locator('main')
    .evaluate(
      (element) =>
        !element.dispatchEvent(
          new Event('drop', { bubbles: true, cancelable: true }),
        ),
    )
  expect(prevented).toBe(true)
})

test('watermark tabs switch with arrow keys and enable local logo import', async ({
  page,
}) => {
  const text = page.getByRole('tab', { name: 'Text' })
  const logo = page.getByRole('tab', { name: 'Logo' })
  await text.press('ArrowRight')
  await expect(logo).toBeFocused()
  await expect(logo).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tabpanel', { name: 'Logo' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Choose Logo' })).toBeEnabled()
  await expect(page.getByLabel('Logo size')).toBeDisabled()
  await expect(page.getByLabel('Watermark text')).toBeHidden()
  await logo.press('Home')
  await expect(text).toBeFocused()
  await expect(page.getByRole('tabpanel', { name: 'Text' })).toBeVisible()
})

test('workspace settings control the grid and restore keyboard focus', async ({
  page,
}) => {
  const trigger = page.getByRole('button', { name: 'Workspace settings' })
  await trigger.focus()
  await expect(page.getByRole('tooltip')).toBeVisible()
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Workspace settings' })
  const toggle = dialog.getByRole('switch', { name: 'Show preview grid' })
  await expect(toggle).toBeChecked()
  await toggle.press('Space')
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(page.locator('.preview-stage')).toHaveCSS(
    'background-image',
    'none',
  )
  await page.reload()
  await expect(page.locator('.preview-stage')).not.toHaveCSS(
    'background-image',
    'none',
  )
})

test('tablet sidebars collapse and leave space for the preview', async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  const gallery = page.getByRole('button', { name: 'Gallery', exact: true })
  const watermark = page.getByRole('button', { name: 'Watermark', exact: true })
  await expect(gallery).toHaveAttribute('aria-expanded', 'true')
  await watermark.press('Enter')
  await expect(watermark).toHaveAttribute('aria-expanded', 'true')
  await gallery.press('Enter')
  await expect(gallery).toHaveAttribute('aria-expanded', 'true')
  await expect(watermark).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('button', { name: 'Add Images' })).toBeVisible()
  await gallery.press('Space')
  await expect(page.getByRole('complementary')).toHaveCount(0)
  await expect(
    page.getByRole('region', { name: 'Image preview' }),
  ).toBeInViewport()
  await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 768)
  await page.setViewportSize({ width: 1200, height: 800 })
  await expect(page.getByRole('complementary')).toHaveCount(2)
})

test.describe('touch panels', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 640 } })
  test('all sheets fit the screen and close back to their triggers', async ({
    page,
  }) => {
    await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 320)
    for (const [button, title, action] of [
      ['Gallery', 'Image Gallery (0)', 'Add Images'],
      ['Watermark', 'Watermark', 'Reset to defaults'],
      ['Export', 'Export', 'Export Selected'],
    ]) {
      const trigger = page.getByRole('button', { name: button, exact: true })
      await trigger.tap()
      const sheet = page.getByRole('dialog', { name: title })
      await expect(sheet).toBeInViewport({ ratio: 0.99 })
      expect(
        await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true)
      const control = sheet.getByRole('button', { name: action })
      await control.scrollIntoViewIfNeeded()
      await expect(control).toBeInViewport()
      if (button === 'Export') await expect(control).toBeDisabled()
      else await expect(control).toBeEnabled()
      const close = sheet.getByRole('button', { name: 'Close dialog' })
      await expect(close).toBeInViewport()
      if (button === 'Watermark') await close.tap()
      else await page.keyboard.press('Escape')
      await expect(trigger).toBeFocused()
    }
  })
})
