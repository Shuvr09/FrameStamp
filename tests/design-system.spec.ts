import { expect, test } from '@playwright/test'

test('defaults to dark, supports keyboard selection and restores the saved palette', async ({
  page,
}) => {
  await page.goto('/design-system')
  const dark = page.getByRole('radio', { name: 'Dark' })
  await expect(dark).toBeChecked()
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(17, 19, 24)',
  )
  await dark.press('ArrowLeft')
  await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked()
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked()
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(244, 245, 248)',
  )
})

test('storage denial leaves a usable in-memory theme', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      get() {
        throw new Error('Storage denied')
      },
    })
  })
  await page.goto('/design-system')
  await page.getByRole('radio', { name: 'Light' }).check()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked()
})

test('modal handles focus, Escape and return to the trigger', async ({
  page,
}) => {
  await page.goto('/design-system')
  const trigger = page.getByRole('button', { name: 'Open dialog' })
  await trigger.press('Enter')
  const modal = page.getByRole('dialog', { name: 'Example dialog' })
  await expect(modal).toBeVisible()
  await expect(
    modal.getByRole('button', { name: 'Close dialog' }),
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(modal.getByRole('button', { name: 'Done' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(modal).not.toBeVisible()
  await expect(trigger).toBeFocused()
})

test('menu and tooltip respond to keyboard input', async ({ page }) => {
  await page.goto('/design-system')
  await page.getByRole('button', { name: 'Dropdown' }).press('ArrowDown')
  await expect(page.getByRole('menuitem', { name: 'Compact' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Comfortable' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('tooltip')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tooltip')).toBeHidden()
})

test('form controls expose errors, values and disabled states', async ({
  page,
}) => {
  await page.goto('/design-system')
  const name = page.getByRole('textbox', { name: 'Name' })
  await name.fill('  ')
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await expect(name).toHaveAccessibleDescription('Enter a name.')
  await page.getByRole('combobox', { name: 'Format' }).selectOption('PNG')
  const slider = page.getByRole('slider', { name: 'Opacity' })
  await slider.press('ArrowLeft')
  await expect(slider).toHaveAttribute('aria-valuetext', '74%')
  for (const role of ['checkbox', 'switch'] as const) {
    const control = page.getByRole(role)
    await control.press('Space')
    await expect(control).not.toBeChecked()
  }
  await expect(
    page.getByRole('progressbar', { name: 'Progress' }),
  ).toHaveAttribute('value', '64')
  await expect(page.getByRole('button', { name: 'Loading' })).toBeDisabled()
  await page.getByRole('button', { name: 'Reset examples' }).click()
  await expect(name).toHaveValue('Studio collection')
  await expect(slider).toHaveValue('75')
})

test('narrow touch layout keeps controls and overlays within the viewport', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 320, height: 640 },
    hasTouch: true,
  })
  try {
    await page.goto('/design-system')
    await page.getByRole('radio', { name: 'Light' }).tap()
    await page.getByRole('button', { name: 'Open dialog' }).tap()
    await expect(page.getByRole('dialog')).toBeInViewport({ ratio: 1 })
    await page.getByRole('button', { name: 'Done' }).tap()
    await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 320)
  } finally {
    await page.close()
  }
})
