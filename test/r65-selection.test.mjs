import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadR65Offers, parseQuantity, railBatch, railRequest } from '../src/pages/catalog/model/r65-selection.ts'
import { R65_PATH, R65_OFFERS } from '../src/shared/lib/r65-offers.ts'
import { catalogSelection, isKnownPath, rendersOnServer } from '../src/shared/seo/route-data.ts'
import { getMetadata } from '../src/shared/seo/metadata.ts'

test('У Р65 один адрес для поиска, отдельный от списков категорий', () => {
  assert.ok(isKnownPath(R65_PATH) && rendersOnServer(R65_PATH))
  assert.equal(catalogSelection(R65_PATH), null)
  assert.equal(catalogSelection('/catalog/zheleznodorozhnye-relsy/magistralnye-relsy').subcategorySlug, 'magistralnye-relsy')
  const siteUrl = 'https://prorelsa.ru'
  const meta = path => getMetadata(path, { status: 200, siteUrl, url: path, ssr: true })
  assert.match(meta(R65_PATH).title, /Рельсы Р65/)
  assert.match(meta(R65_PATH).robots, /^index/)
  assert.equal(meta(R65_PATH + '?sku=TM-0748').canonical, siteUrl + R65_PATH)
  assert.match(meta(R65_PATH + '?sku=TM-0748').robots, /^noindex/)
})

const spec = (label, value) => ({ label, value })
const rail = {
  ...R65_OFFERS[0], id: '1', sku: 'TM-0747', slug: 'dt350', title: 'Рельс Р65 ДТ350 новый',
  price: 126000, stock: 5, specs: [spec('Тип рельса', 'Р65'), spec('Длина, м', 25), spec('Единица измерения', 'тонна')],
}
const used = {
  ...R65_OFFERS[1], id: '2', sku: 'TM-0509', title: 'Рельс Р65 старогодный', stock: 0, price: 54000,
  specs: [spec('Длина', '12,5 м, 25 м, немерные — по наличию'), spec('Единица отпуска', 'тонна')],
}
function response(items, page = 1, totalPages = 1) {
  return { items, pagination: { page, totalPages, hasNextPage: page < totalPages } }
}

test('Подбор объединяет оба раздела с пагинацией и исключает другие профили', async () => {
  const rows = await loadR65Offers(async ({ subcategory, page, limit }) => {
    assert.equal(limit, 100)
    if (subcategory === used.subcategorySlug) return response([used])
    if (page === 1) return response([{ ...rail, slug: 'r50', specs: [spec('Тип рельса', 'Р50')] }], 1, 2)
    return response([rail], 2, 2)
  })
  assert.deepEqual(rows.map(row => row.sku), ['TM-0747', 'TM-0509'])
  assert.deepEqual(rows[0].sizes, [{ m: 25, price: 204372 }])
  assert.equal(rows[1].stock, 0)
  assert.deepEqual(rows[1].sizes, [{ m: 12.5, price: 43794 }, { m: 25, price: 87588 }])
  const batch = railBatch(rows[1].sizes[1], rows[1].kgPerM, 'pc', '10')
  const request = railRequest(rows[1], batch, ' Казань ')
  for (const fragment of ['TM-0509', '10 шт. по 25 м', '16,22 т', 'без учёта износа', 'Доставка — Казань.']) {
    assert.ok(request.includes(fragment), fragment)
  }
})

test('Округляем потребность вверх до целых рельсов, сохраняя точные границы', () => {
  const calc = (unit, input) => railBatch({ m: 25, price: 204372 }, 64.88, unit, input)
  assert.deepEqual(calc('m', '240'), { pc: 10, m: 250, t: 16.22, cost: 2043720, extra: 10, length: 25 })
  assert.deepEqual(calc('t', '16,22'), calc('pc', '10'))
  assert.equal(calc('t', '16.220001').pc, 11)
  assert.equal(calc('m', '250.01').pc, 11)
  for (const invalid of ['-2', '1,5', '0', 'NaN', '1e3', '', '   ']) assert.equal(parseQuantity(invalid, 'pc'), null)
})

test('Без цены сохраняются длина и масса, нулевой цены в расчёте нет', async () => {
  const [offer] = await loadR65Offers(async ({ category }) =>
    response(category === rail.categorySlug ? [{ ...rail, price: null }] : []))
  assert.equal(offer.pricePerTon, null)
  assert.equal(offer.sizes[0].m, 25)
  const result = railBatch(offer.sizes[0], offer.kgPerM, 'pc', '1')
  assert.equal(result.t, 1.622)
  assert.equal(result.cost, null)
})
