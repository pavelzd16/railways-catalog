import { test, expect } from '@playwright/test'

// Run only against a local build. GETs can use the public catalog.
// No form, analytics or chat writes may reach upstream.
test.beforeEach(async ({ page, baseURL }) => {
  const local = new URL(baseURL!)
  expect(['localhost', '127.0.0.1']).toContain(local.hostname)
  await page.route('**/*', route => {
    const req = route.request()
    return req.method() === 'GET' && new URL(req.url()).origin === local.origin
      ? route.continue() : route.abort()
  })
})

test('mobile first visit: catalog and quote stay clickable at all target widths', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', err => errors.push(err.message))
  const repeated: string[] = []
  page.on('request', r => { if (/\/api\/product-category|[?&]sort=popular/.test(r.url())) repeated.push(r.url()) })
  await page.goto('/')
  await expect(page.locator('.cookie-notice')).toBeVisible()
  for (const [width, height] of [[320,568],[360,640],[375,667],[390,844],[414,896],[430,932]]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    for (const selector of ['.hero-copy button', '.hero-copy a[href="/catalog"]']) {
      const control = page.locator(selector).first()
      await expect(control).toBeInViewport({ ratio: 1 })
      expect(await control.evaluate(el => {
        const box = el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(box.x + box.width / 2, box.bottom - 3))
      })).toBe(true)
    }
  }
  expect(errors).toEqual([])
  expect(repeated).toEqual([])
})

test('home estimate opens picker and accepts email with an attachment', async ({ page }) => {
  let payload = ''
  await page.route('**/api/request', route => {
    payload = route.request().postDataBuffer()!.toString()
    return route.fulfill({ json: { id: 'mock-request' } })
  })
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  await expect(page.locator('.cookie-notice')).toBeVisible()
  const file = page.waitForEvent('filechooser', { timeout: 5000 })
  await page.locator('.hero-copy').getByText('Прикрепить смету или ТЗ').click()
  await (await file).setFiles({ name: 'estimate.pdf', mimeType: 'application/pdf', buffer: Buffer.from('mock') })
  const form = page.getByRole('dialog')
  await form.getByText('Email', { exact: true }).click()
  await form.locator('[name=email]').fill('buyer@example.org')
  await form.getByRole('checkbox').check()
  await form.locator('button[type=submit]').click()
  await expect(form.getByText(/Заявка отправлена/)).toBeVisible()
  expect(payload).toContain('estimate.pdf')
  expect(payload).toContain('buyer@example.org')
  expect(payload).not.toContain('name="phone"')
  expect(payload).toContain('name="idempotencyKey"')
})

test('КР70 keeps product identity and phone on retry', async ({ page }) => {
  const posts: string[] = []
  await page.route('**/api/request', route => {
    posts.push(route.request().postDataBuffer()!.toString())
    return posts.length === 1 ? route.abort() : route.fulfill({ json: { id: 'mock-kr' } })
  })
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/catalog/kranovye-relsy/relsy-kranovye-kr-70')
  await expect(page.locator('.cookie-notice')).toBeVisible()
  await expect(page.locator('h1')).toHaveText('КР70')
  await expect(page.locator('select[aria-label="Сортировка"]')).toHaveCount(0)
  await expect(page.locator('.catalog-list-price button')).toHaveCount(2)
  await page.locator('.catalog-list-price button').first().click()
  const form = page.getByRole('dialog')
  await form.locator('[name=phone]').fill('79991112233')
  await form.getByLabel('Количество (необязательно)').fill('10')
  await form.getByRole('checkbox').check()
  await form.locator('button[type=submit]').click()
  await expect(form.getByRole('alert')).toBeVisible()
  await form.locator('button[type=submit]').click()
  await expect(form).toBeHidden()
  expect(posts).toHaveLength(2)
  expect(posts[0]).toContain('name="productId"')
  expect(posts[0]).toContain('name="quantity"')
  const keys = posts.map(text => text.match(/name="idempotencyKey"\r\n\r\n([^\r]+)/)?.[1])
  expect(keys[0]).toBeTruthy()
  expect(keys[0]).toBe(keys[1])
})

test('Р43 calculator populates the quote and updates for a new length requirement', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/catalog/starogodnye-materialy-vsp/starogodnye-relsy')
  await expect(page.locator('.cookie-notice')).toBeVisible()
  const calculator = page.locator('section[aria-labelledby=used-price]')
  const option = calculator.locator('option').filter({ hasText: 'TM-0844' })
  await calculator.getByLabel('Марка и исполнение').selectOption(await option.getAttribute('value') as string)
  await expect(calculator).toContainText('8 шт.')
  await calculator.getByLabel('Требуемое количество').fill('101')
  await expect(calculator).toContainText('9 шт.')
  await calculator.getByText('Запросить расчёт партии').click()
  await expect(page.getByRole('dialog').locator('textarea')).toHaveValue(/TM-0844[\s\S]+9 шт/)
})

test('without JS, category navigation and product links are present', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL, viewport: { width: 1440, height: 900 } })
  await page.goto('/')
  await page.locator('summary').filter({ hasText: 'Каталог' }).first().click()
  await expect(page.locator('#catalog-panel a[href="/catalog/zhd-podkladki"]')).toBeVisible()
  expect(await page.locator('main a[href*="/product/"]').count()).toBeGreaterThan(2)
  await expect(page.locator('body')).not.toContainText('Загрузка товаров')
  await page.close()
})
