import { expect, test } from '@playwright/test'

const supply = {
  id: 'r24-ulyanovsk',
  title: 'Поставка Р24',
  description: 'Погрузка в Зеленодольске.\n\nДоставка в Ульяновск.',
  photos: ['pogruzka', 'nakladki', 'komplekt', 'relsy-r24'].map(name => ({
    src: '/photo/postavki/r24-ulyanovsk/' + name + '.jpg', alt: name,
  })),
}

test.beforeEach(async ({ page, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== '127.0.0.1') throw Error('Только локальный тест')
  await page.route('**/*', route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin !== new URL(baseURL).origin) return route.abort()
    if (url.pathname === '/api/supplies') return route.fulfill({ json: [supply] })
    if (url.pathname === '/api/auth/profile') return route.fulfill({ json: { username: 'test' } })
    if (url.pathname.startsWith('/api/') || request.method() !== 'GET') return route.abort()
    return route.continue()
  })
})

test('Переход из раздела о компании, четыре фото и перелистывание на телефоне', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/about')
  await page.getByRole('button', { name: 'Понятно', exact: true }).click()
  await page.getByRole('link', { name: /Наши поставки/ }).first().click()
  const story = page.getByRole('article', { name: supply.title })
  await expect(story.locator('p')).toHaveText(supply.description.split('\n\n'))
  await expect(story.locator('img')).toHaveCount(4)
  await story.locator('button').first().click()
  for (const photo of supply.photos) {
    await expect(page.getByRole('dialog').locator('img')).toHaveAttribute('src', photo.src)
    await page.keyboard.press('ArrowRight')
  }
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('Правка текста и порядка фото сохраняет версию записи, новую поставку можно оставить черновиком', async ({ page }) => {
  const original = { ...supply, status: 'published', updatedAt: '2026-12-15T10:00:00.000Z' }
  await page.addInitScript(() => localStorage.setItem('admin_access_token', 'local-test'))
  await page.route('**/api/supplies/admin', route => route.fulfill({ json: [original] }))
  await page.route('**/api/supplies/' + supply.id, route => route.fulfill({ json: { ...original, ...route.request().postDataJSON() } }))
  await page.route('**/api/supplies', route => route.fulfill({ json: { ...original, ...route.request().postDataJSON(), id: 'new' } }))
  await page.goto('/admin/supplies')
  await page.getByRole('button', { name: 'Редактировать' }).click()
  await page.getByLabel('Заголовок').fill('Новый заголовок')
  await page.getByLabel('Заголовок').press('Enter')
  await page.getByRole('button', { name: 'Переместить фото 2 выше' }).click()
  await page.getByRole('button', { name: 'Убрать фото 4' }).click()
  const update = page.waitForRequest(req => req.method() === 'PUT')
  await page.getByRole('button', { name: 'Сохранить изменения' }).click()
  expect((await update).postDataJSON()).toEqual({
    title: 'Новый заголовок', description: supply.description, updatedAt: original.updatedAt,
    status: 'published', photos: [supply.photos[1], supply.photos[0], supply.photos[2]],
  })
  await page.getByRole('button', { name: 'Добавить поставку' }).click()
  await page.getByLabel('Заголовок').fill('Ещё одна поставка')
  await page.getByLabel('Описание', { exact: true }).fill('Описание поставки')
  await page.getByRole('button', { name: 'Сохранить черновик' }).click()
  await expect(page.getByRole('article').filter({ hasText: 'Ещё одна поставка' })).toContainText('Черновик')
})
