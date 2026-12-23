import { expect, test } from '@playwright/test'
import { productPath } from '../src/shared/seo/route-data'
import products from '../src/pages/catalog/model/crane-reference-products.json' with { type: 'json' }
import { localPreview } from './product-cards/preview.ts'

test.use({ serviceWorkers: 'block' })

test('Обычные и справочные товары не показывают и не загружают комментарии', async ({ context, page, baseURL }) => {
  await localPreview(context, baseURL)
  const requests: string[] = []
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/product-comments/')) requests.push(request.url())
  })

  for (const [path, width] of [
    ['/catalog/kranovye-relsy/relsy-kranovye-kr-70/product/relsy-kranovye-kr-70', 1366],
    [productPath(products[0]), 360],
  ] as const) {
    await page.setViewportSize({ width, height: 900 })
    const response = await page.goto(path + '#comments')
    expect(response?.status()).toBe(200)
    expect(await response!.text()).not.toMatch(/(?:id="comments"|href="#comments")/)
    await expect(page.getByRole('button', { name: 'Распечатать' })).toBeVisible()
    await page.getByRole('navigation', { name: 'Содержание' }).getByText('Характеристики').click()
    await expect(page).toHaveURL(/#spec$/)
    await expect(page.locator('#comments, a[href$="#comments"], .prn-rating')).toHaveCount(0)
    await expect(page.getByText('Оставить комментарий', { exact: true })).toHaveCount(0)
  }
  expect(requests).toEqual([])
})
