import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== '127.0.0.1') throw Error('Только локальный тест')
  const origin = new URL(baseURL).origin
  await page.route('**/*', route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin !== origin || request.method() !== 'GET' || url.pathname.startsWith('/api/')) return route.abort()
    return route.continue()
  })
  await page.goto('/about')
})

test('О компании: ссылки в тексте и прикрепление спецификации без отправки', async ({ page }) => {
  await expect(page.locator('h1')).toHaveText('О компании ПроРельс')
  await expect(page.locator('meta[name="description"]')).toHaveCount(1)
  const copy = page.locator('.about-copy')
  for (const [name, path] of [
    ['материалы', '/catalog'],
    ['старогодные материалы', '/catalog/starogodnye-materialy-vsp'],
    ['для подкранового пути', '/services'],
    ['по чертежам заказчика', '/proizvodstvo'],
    ['Наши поставки', '/postavki'],
    ['Для расчёта маршрута', '/delivery'],
  ]) {
    await expect(copy.locator('p').getByRole('link', { name, exact: true })).toHaveAttribute('href', path)
  }
  await page.getByRole('button', { name: 'Понятно', exact: true }).click()
  const trigger = copy.getByRole('link', { name: 'Отправить спецификацию' })
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Расчёт поставки' })
  await dialog.locator('input[type="file"]').setInputFiles({
    name: 'Спецификация.pdf', mimeType: 'application/pdf', buffer: Buffer.from('local test'),
  })
  await expect(dialog.getByText('Спецификация.pdf')).toBeVisible()
  await dialog.getByRole('button', { name: 'Убрать файл' }).click()
  await expect(dialog.getByText('Спецификация.pdf')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(/\/about$/)
})

test.describe('Без JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('О компании: вместо формы открываются контакты', async ({ page }) => {
    await page.getByRole('link', { name: 'Отправить спецификацию' }).click()
    await expect(page).toHaveURL(/\/contacts$/)
    await expect(page.locator('h1')).toHaveText('Контакты')
  })
})
