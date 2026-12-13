import { test, expect } from '@playwright/test'
import { archive, newsUrl } from '../src/entities/news/archive'

test('Комментарии к новостям — имя и текст, сохранение при ошибке и повторная отправка', async ({ page, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== '127.0.0.1') throw Error('Только локальный тест')
  const news = archive[0]
  const endpoint = '/api/news-comments/' + news.slug
  const saved = { id: 17, name: 'Кира', body: 'Спасибо за разбор!', rating: 4, createdAt: new Date().toISOString() }
  const submissions: { name: string; body: string; rating?: number; submissionId: string }[] = []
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
  await page.goto('/novosti')
  const links = page.getByRole('link', { name: /^Оставить комментарий к новости/ })
  await expect(links).toHaveCount(archive.length)
  await expect(page.getByRole('searchbox', { name: 'Поиск по новостям' })).toBeEnabled()
  await links.first().click()
  await expect(page).toHaveURL(baseURL + newsUrl(news) + '#comments')
  const form = page.locator('#comments')
  await expect(form.locator('h2')).toBeInViewport()
  const submit = form.getByRole('button', { name: 'Опубликовать' })
  await expect(submit).toBeEnabled()
  await page.getByRole('button', { name: 'Понятно', exact: true }).click({ timeout: 2500 }).catch(() => {})
  await expect(form.getByRole('textbox')).toHaveCount(2)
  const stars = form.getByRole('radio')
  await expect(stars).toHaveCount(5)
  await expect(form.locator(':checked')).toHaveCount(0)
  await stars.nth(2).check()
  await stars.nth(2).press('ArrowRight')
  await expect(stars.nth(3)).toBeChecked()
  await form.getByRole('button', { name: 'Сбросить оценку' }).click()
  await expect(form.locator(':checked')).toHaveCount(0)
  await stars.nth(3).check()
  await form.getByLabel('Ваше имя').fill('   ')
  await form.getByLabel('Комментарий').fill(saved.body)
  await submit.click()
  await expect(form.getByRole('alert')).toContainText('Укажите имя')
  expect(submissions).toHaveLength(0)
  await form.getByLabel('Ваше имя').fill(saved.name)
  await submit.click()
  await expect(form.getByRole('alert')).toContainText('Текст сохранён')
  await expect(form.getByLabel('Комментарий')).toHaveValue(saved.body)
  await expect(stars.nth(3)).toBeChecked()
  await submit.click()
  await expect(form.getByRole('status')).toContainText('опубликован')
  expect(submissions).toHaveLength(2)
  expect(submissions[0]).toEqual(submissions[1])
  expect(submissions[0]).toEqual({ name: saved.name, body: saved.body, rating: 4, submissionId: expect.any(String) })
  await expect(form.locator(':checked')).toHaveCount(0)
  const score = form.getByRole('img', { name: 'Оценка новости — 4 из 5' })
  await expect(score.locator('svg[data-filled=true]')).toHaveCount(4)
  await expect(form.getByText(saved.body)).toHaveCount(1)
  await page.reload()
  await expect(form.getByText(saved.body)).toHaveCount(1)
  await expect(score).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('Оценку можно изменить после ошибки, а комментарий отправить без неё', async ({ page, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== '127.0.0.1') throw Error('Только локальный тест')
  const news = archive[1]
  const old = { id: 1, name: 'Анна', body: 'Первый вопрос', createdAt: new Date().toISOString() }
  const sent: { rating?: number; submissionId: string }[] = []
  await page.route('**/*', route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== baseURL) return route.abort()
    if (url.pathname === '/api/news-comments/' + news.slug) {
      if (req.method() === 'GET') return route.fulfill({ json: { items: [old], total: 1, next: null } })
      if (req.method() === 'POST') {
        sent.push(req.postDataJSON())
        if (sent.length === 1) return route.fulfill({ status: 503 })
        return route.fulfill({ status: 201, json: { ...old, id: 2, body: 'Второй вопрос', rating: null } })
      }
    }
    return req.method() === 'GET' ? route.continue() : route.abort()
  })
  await page.goto(newsUrl(news) + '#comments')
  const form = page.locator('#comments')
  const submit = form.getByRole('button', { name: 'Опубликовать' })
  await expect(submit).toBeEnabled()
  await form.getByLabel('Ваше имя').fill(old.name)
  await form.getByLabel('Комментарий').fill('Второй вопрос')
  await form.getByRole('radio', { name: '5 из 5' }).check()
  await submit.click()
  await expect(form.getByRole('alert')).toBeVisible()
  await form.getByRole('button', { name: 'Сбросить оценку' }).click()
  await submit.click()
  await expect(form.getByRole('article')).toHaveCount(2)
  await expect(form.getByRole('img')).toHaveCount(0)
  expect(sent[0].rating).toBe(5)
  expect(sent[1]).not.toHaveProperty('rating')
  expect(sent[1].submissionId).not.toBe(sent[0].submissionId)
})
