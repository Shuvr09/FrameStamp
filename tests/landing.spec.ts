import { expect, test } from '@playwright/test'

test('the sample comparison is local and never opens a file picker', async ({
  page,
  baseURL,
}) => {
  if (!baseURL) throw new Error('The Playwright base URL is required')
  const siteOrigin = new URL(baseURL).origin
  const external = new Set<string>()
  page.on('request', (request) => {
    const { origin, protocol } = new URL(request.url())
    if (protocol.startsWith('http') && origin !== siteOrigin)
      external.add(origin)
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Your photos. Your signature.',
  )
  const demo = page.getByRole('figure', { name: 'Sample watermark comparison' })
  const toggle = demo.getByRole('switch', { name: 'Watermark' })
  await expect(toggle).toBeChecked()
  await toggle.press('Space')
  await expect(demo.getByText('Photography')).toHaveCount(0)
  const coast = demo.getByRole('button', { name: 'Show Coast sample' })
  await coast.click()
  await expect(coast).toHaveAttribute('aria-pressed', 'true')
  await expect(demo.getByRole('img', { name: /white waves/i })).toBeVisible()
  await expect(toggle).not.toBeChecked()
  await toggle.click()
  await expect(demo.getByText('Photography')).toBeVisible()
  await expect(page.locator('input[type=file]')).toHaveCount(0)
  expect([...external]).toEqual([])
})

test('editor offers local import and route changes keep the selected theme', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await page.getByRole('link', { name: 'Start Editing' }).click()
  await expect(page).toHaveURL('/editor')
  await expect(
    page.getByRole('heading', { name: 'Untitled session' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Choose photos' }),
  ).toBeVisible()
  await expect(page.locator('input[type=file]')).toHaveCount(1)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('link', { name: 'FrameStamp home' }).click()
  await expect(page).toHaveURL('/')
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'About' })
    .click()
  await expect(page).toHaveURL('/about')
  await expect(
    page.getByRole('heading', { name: 'About FrameStamp' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Our privacy approach' }).click()
  await expect(page.locator('#privacy')).toBeFocused()
  await expect(page.getByText('Developed By Suvra Chandra Das')).toBeVisible()
})

test('section links move focus and FAQ disclosures use native keyboard behavior', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Explore Features' }).press('Enter')
  await expect(page.locator('#features')).toBeFocused()
  await expect(page.locator('#features')).toBeInViewport()
  await page.getByRole('link', { name: 'FAQ', exact: true }).click()
  await expect(page.locator('#faq')).toBeFocused()
  await page.keyboard.press('Tab')
  const disclosure = page.locator('#faq details').first()
  const question = disclosure.locator('summary')
  await expect(question).toBeFocused()
  const answer = disclosure.locator('p')
  await expect(answer).toContainText('customize a text watermark')
  await expect(answer).toBeHidden()
  await question.press('Enter')
  await expect(answer).toBeVisible()
  await question.press('Space')
  await expect(answer).toBeHidden()
})

test('phone navigation supports Escape and section links with reduced motion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 320)
  const menu = page.getByRole('button', { name: 'Open menu' })
  await menu.press('Enter')
  await page.keyboard.press('Tab')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByRole('link', { name: 'Home' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await menu.click()
  await nav.getByRole('link', { name: 'Features' }).click()
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('#features')).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Start Editing' })).toHaveCSS(
    'transition-duration',
    '0s',
  )
})
