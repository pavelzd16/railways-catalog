import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collectPrices, priceFilters, selectPrices, toPriceRow } from '../src/pages/price-list/model.ts'
import { isKnownPath, rendersOnServer } from '../src/shared/seo/route-data.ts'
import { getMetadata } from '../src/shared/seo/metadata.ts'

const rail = {
  id: 'rail', title: 'Рельс Р-65, 12,5 м', slug: 'rels-r65', sku: 'TM-0039',
  condition: 'new', price: 100000, stock: 5, categorySlug: 'zheleznodorozhnye-relsy',
  subcategorySlug: 'magistralnye-relsy', gost: 'ГОСТ Р 51685-2013 (заменён на ГОСТ Р 51685-2022)',
  specs: [{ label: 'Масса 1 м', value: '64,88 кг' }, { label: 'Единица измерения', value: 'тонна' }],
}
const bolt = {
  id: 'bolt', title: 'Болт М18×120', slug: 'bolt', sku: 'TM-0808',
  condition: 'used', price: null, stock: 0, categorySlug: 'zhd-krepezh',
  specs: [{ label: 'Масса 1000 шт. (теоретическая), кг', value: '135,83' }],
}
const categories = [{ slug: bolt.categorySlug, name: 'Путевой крепёж' }, { slug: rail.categorySlug, name: 'Рельсы' }]
const get = async page => ({ items: [page === 1 ? bolt : rail], pagination: { page, totalPages: 2, total: 2 } })

test('Прайс выводит цену за мерный рельс и сохраняет обе редакции ГОСТа', () => {
  const row = toPriceRow(rail)
  assert.equal(row.price, 81100)
  assert.equal(row.from, true)
  assert.equal(row.unit, 'за рельс 12,5 м')
  assert.equal(row.mass, '64,88 кг/м')
  assert.equal(row.standard, rail.gost)
  assert.equal(row.url, '/catalog/zheleznodorozhnye-relsy/magistralnye-relsy/product/rels-r65')
  assert.equal(rail.price, 100000)
})

test('Учитываем массу партии, а не только число. Древесину и ресурс за массу и норматив не принимаем', () => {
  const row = toPriceRow(bolt)
  assert.equal(row.mass, '135,83 кг / 1 000 шт.')
  assert.equal(row.price, null)
  assert.equal(row.stock, false)
  const wood = toPriceRow({ ...bolt, price: 0, specs: [
    { label: 'Порода древесины', value: 'сосна' }, { label: 'Нормативный ресурс до снятия', value: '12' },
  ] })
  assert.equal(wood.mass, '—')
  assert.equal(wood.standard, '')
  assert.equal(wood.price, null)
  const ambiguous = toPriceRow({ ...bolt, price: 123, specs: [{ label: 'Единица измерения', value: 'комплект или метр' }] })
  assert.match(ambiguous.unit, /уточнить/)
})

test('Собираем все страницы по разделам каталога, не выдаём дубли или часть данных', async () => {
  const sections = await collectPrices(categories, get)
  assert.deepEqual(sections.map(s => s.name), ['Рельсы', 'Путевой крепёж'])
  await assert.rejects(collectPrices(categories, async page => ({ ...await get(page), items: [bolt] })), /Неполный/)
  await assert.rejects(collectPrices(categories, async page => ({ ...await get(page), items: [] })), /Неполный/)
  await assert.rejects(collectPrices(categories, async () => get(1)), /изменился/)
  await assert.rejects(collectPrices([], get), /не найден/)
})

test('Поиск и фильтры работают вместе, в Excel и на экране один список', async () => {
  const sections = await collectPrices(categories, get)
  const select = params => selectPrices(sections, priceFilters(new URLSearchParams(params)))
  for (const q of ['p65', 'Р65', 'TM0039', 'ГОСТ 51685-2022', 'рельс 12.5']) {
    assert.equal(select({ q, cena: 'known' }).shown[0].rows[0].id, rail.id)
  }
  for (const q of ['M18x120', 'болт м18х120', 'б/у', 'крепеж']) {
    assert.equal(select({ q, cena: 'request' }).shown[0].rows[0].id, bolt.id)
  }
  assert.equal(select({ q: 'bolt-876123' }).count, 0)
  assert.equal(select({ razdel: bolt.categorySlug, cena: 'known' }).count, 0)
  assert.equal(select({}).count, 2)
  assert.equal(select({ razdel: 'unknown' }).count, 0)
})

test('Прайс доступен на сервере, фильтры не порождают индексируемые дубли', () => {
  const data = { siteUrl: 'https://prorelsa.ru', ssr: true, url: '/prays', status: 200 }
  assert.ok(isKnownPath(data.url) && rendersOnServer(data.url))
  const meta = getMetadata(data.url, data)
  assert.match(meta.title, /Прайс-лист/)
  assert.match(meta.robots, /^index/)
  const variant = getMetadata('/prays?q=Р65', data)
  assert.match(variant.robots, /noindex/)
  assert.equal(variant.canonical, 'https://prorelsa.ru/prays')
})

test('server preview keeps the first sections whole and only counts for the rest', async () => {
  const { previewPrices, sectionCount } = await import('../src/pages/price-list/model.ts')
  const rows = (n) => Array.from({ length: n }, (_, i) => ({ id: String(i) }))
  const sections = [['a', 60], ['b', 30], ['c', 20], ['d', 5]].map(([slug, n]) => ({ slug, name: slug.toUpperCase(), rows: rows(n) }))
  const preview = previewPrices(sections, 100)
  assert.deepEqual(preview.map((s) => [s.slug, s.rows.length, s.count]), [['a', 60, undefined], ['b', 30, undefined], ['c', 0, 20], ['d', 0, 5]], 'after the first deferred section everything is deferred')
  assert.deepEqual(preview.map(sectionCount), [60, 30, 20, 5])
  assert.equal(previewPrices([{ slug: 'big', name: 'Big', rows: rows(500) }], 100)[0].rows.length, 500, 'the first section is always whole')
})
