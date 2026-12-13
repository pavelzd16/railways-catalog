import { expect, test } from '@playwright/test'
import { productPath } from '../src/shared/seo/route-data'
import products from '../src/pages/catalog/model/crane-reference-products.json' with { type: 'json' }

test('Справочные карточки имеют собственные обсуждения, включая вопрос без оценки', async ({ page, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== '127.0.0.1') throw Error('Только локальный тест')
  const [first, second] = products
  const entries = new Map<string, { name: string; body: string; rating?: number }[]>()
  await page.route('**/*', route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== baseURL) return route.abort()
    if (url.pathname.startsWith('/api/product-comments/')) {
      const path = url.pathname
      const items = entries.get(path) ?? []
      if (req.method() === 'GET') return route.fulfill({ json: { items, total: items.length, next: null } })
      if (req.method() === 'POST') {
        const item = { ...req.postDataJSON(), id: 1, createdAt: new Date().toISOString() }
        entries.set(path, [item])
        return route.fulfill({ status: 201, json: item })
      }
    }
    return req.method() === 'GET' ? route.continue() : route.abort()
  })
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto(productPath(first))
  const form = page.locator('#comments')
  const send = form.getByRole('button', { name: 'Опубликовать' })
  await expect(send).toBeEnabled()
  await page.getByRole('button', { name: 'Понятно', exact: true }).click({ timeout: 2500 }).catch(() => {})
  await page.getByRole('link', { name: 'Оставить комментарий' }).click()
  await expect(form.locator('h2')).toBeInViewport()
  await expect(form.getByRole('radio')).toHaveCount(5)
  await expect(form.getByText('Оценка товара')).toBeVisible()
  await form.getByLabel('Ваше имя').fill('Лев')
  await form.getByLabel('Комментарий').fill('Проверил комплектность')
  await form.getByRole('radio', { name: '5 из 5' }).check()
  await send.click()
  await expect(form.getByRole('img', { name: 'Оценка товара — 5 из 5' })).toBeVisible()
  await page.goto(productPath(second))
  await expect(send).toBeEnabled()
  await expect(form.getByRole('article')).toHaveCount(0)
  await form.getByLabel('Ваше имя').fill('Елена')
  await form.getByLabel('Комментарий').fill('Есть ли в наличии?')
  await send.click()
  await expect(form.getByRole('article')).toHaveCount(1)
  await expect(form.getByRole('img')).toHaveCount(0)
  expect(entries.get('/api/product-comments/' + first.id)?.[0].rating).toBe(5)
  expect(entries.get('/api/product-comments/' + second.id)?.[0]).not.toHaveProperty('rating')
  await page.goto(productPath(first))
  await expect(form.getByRole('article')).toHaveText(/Проверил комплектность/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
