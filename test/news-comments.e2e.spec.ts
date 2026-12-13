import { test, expect } from '@playwright/test'
import { archive, newsUrl } from '../src/entities/news/archive'

test('Комментарии к новостям — имя и текст, сохранение при ошибке и повторная отправка', async ({ page, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== '127.0.0.1') throw Error('Только локальный тест')
  const news = archive[0]
  const endpoint = '/api/news-comments/' + news.slug
  const saved = { id: 17, name: 'Кира', body: 'Спасибо за разбор!', createdAt: new Date().toISOString() }
  const submissions: { name: string; body: string; submissionId: string }[] = []
  await page.route('**/*', route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== baseURL) return route.abort()
    if (url.pathname === endpoint) {
      if (req.method() === 'GET') {
        const items = submissions.length > 1 ? [saved] : []
        return route.fulfill({ json: { items, total: items.length, next: null } })
      }
      if (req.method() === 'POST') {
        submissions.push(req.postDataJSON())
        return submissions.length === 1 ? route.fulfill({ status: 503 }) : route.fulfill({ status: 201, json: saved })
      }
    }
    return req.method() === 'GET' ? route.continue() : route.abort()
  })
  await page.setViewportSize({ width: 360, height: 840 })
  await page.goto(newsUrl(news) + '#comments')
  const form = page.locator('#comments')
  const submit = form.getByRole('button', { name: 'Опубликовать' })
  await expect(submit).toBeEnabled()
  await page.getByRole('button', { name: 'Понятно', exact: true }).click({ timeout: 2500 }).catch(() => {})
  await expect(form.getByRole('textbox')).toHaveCount(2)
  await form.getByLabel('Ваше имя').fill('   ')
  await form.getByLabel('Комментарий').fill(saved.body)
  await submit.click()
  await expect(form.getByRole('alert')).toContainText('Укажите имя')
  expect(submissions).toHaveLength(0)
  await form.getByLabel('Ваше имя').fill(saved.name)
  await submit.click()
  await expect(form.getByRole('alert')).toContainText('Текст сохранён')
  await expect(form.getByLabel('Комментарий')).toHaveValue(saved.body)
  await submit.click()
  await expect(form.getByRole('status')).toContainText('опубликован')
  expect(submissions).toHaveLength(2)
  expect(submissions[0]).toEqual(submissions[1])
  expect(submissions[0]).toEqual({ name: saved.name, body: saved.body, submissionId: expect.any(String) })
  await expect(form.getByText(saved.body)).toHaveCount(1)
  await page.reload()
  await expect(form.getByText(saved.body)).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
