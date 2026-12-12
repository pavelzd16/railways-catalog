import { expect, test } from '@playwright/test'

// Не передаём тестовые данные ни серверу сайта, ни внешним сервисам.
test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  test.skip(!['127.0.0.1', 'localhost'].includes(new URL(origin).hostname), 'Только локальная сборка')
  await page.addInitScript(() => {
    localStorage.setItem('invia-cookie-consent-v1', JSON.stringify({ version: 1, choice: 'necessary', savedAt: Date.now() }))
  })
  await page.route('**/*', route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== origin || req.method() !== 'GET') return route.abort()
    if (url.pathname === '/api/product') {
      const sku = url.searchParams.get('search')
      const items = sku === 'TM-0039' ? [{
        sku, title: 'Рельсы Р65', categorySlug: 'relsy', slug: 'r65', condition: 'new',
        price: 1000, specs: [{ label: 'Единица измерения', value: 'тонна' }],
      }] : []
      return route.fulfill({ json: { items } })
    }
    return route.continue()
  })
  await page.goto('/calculator')
})

test('при открытии и после сброса конструктор рассчитывает участок 100 м', async ({ page }) => {
  const length = page.getByLabel('Длина участка, м')
  const counts = page.locator('.track-counts dd')
  await expect(length).toHaveValue('100')
  await expect(counts).toHaveText(['16', '184', '16'])
  await length.fill('250')
  await expect(counts).toHaveText(['40', '460', '40'])
  await page.getByRole('button', { name: 'Сбросить', exact: true }).click()
  await expect(length).toHaveValue('100')
  await expect(counts).toHaveText(['16', '184', '16'])
})

test('ведомость, выгрузки и заявка используют один расчёт', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.getByLabel('Длина участка, м').fill('13')
  await expect(page.locator('.track-cost')).toContainText('3 244 ₽')
  await expect(page.locator('.track-cost')).toContainText('1 из 11')
  for (const [type, extension] of [['Excel', '.xlsx'], ['PDF', '.pdf']]) {
    const download = page.waitForEvent('download')
    await button('Скачать ' + type).click()
    const file = await download
    expect(file.suggestedFilename()).toContain(extension)
    expect(await file.failure()).toBeNull()
  }
  let payload = ''
  await page.route('**/api/request', route => {
    payload = route.request().postDataBuffer()?.toString('utf8') ?? ''
    return route.fulfill({ json: { preview: true } })
  })
  await button('Запросить КП').click()
  const comment = await page.locator('textarea[name="comment"]').inputValue()
  expect(comment).toContain('13 м пути')
  expect(comment).toContain('24 шт.')
  expect(comment).toContain('TM-0039')
  await page.locator('input[name="name"]').fill('Тест')
  await page.locator('input[name="phone"]').fill('70000000000')
  await page.locator('input[id$="-policy"]').check({ force: true })
  await button('Отправить заявку').click()
  await expect.poll(() => payload.replaceAll('\r\n', '\n')).toContain(comment)
})

test('телефон, смена скрепления, сохранение параметров и обработка ошибок', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.getByRole('button', { name: 'Р75', exact: true }).click()
  await expect(page.locator('.track-table')).toContainText('Костыль')
  await expect(page.locator('.track-table')).not.toContainText('Клемма')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await page.getByRole('tab', { name: 'Рельсы' }).click()
  await page.getByRole('combobox', { name: 'Единица' }).selectOption('sht')
  await page.getByRole('textbox', { name: 'Количество' }).fill('3,5')
  await expect(page.getByText(/Штуки указывайте целым числом/).filter({ visible: true })).toBeVisible()
  await page.getByRole('tab', { name: 'Конструктор пути' }).click()
  await expect(page.getByRole('button', { name: 'Р75', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Длина участка, м').fill('0')
  await expect(page.locator('.track-table')).toHaveCount(0)
})
