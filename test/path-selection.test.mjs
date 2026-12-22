import test from 'node:test'
import assert from 'node:assert/strict'
import { selectionOptions, selectProducts, modelAvailable } from '../src/shared/lib/catalog-selection.ts'
import { publicCatalogProducts } from '../src/shared/lib/public-catalog-products.ts'
import { trackItems } from '../src/entities/track3d/catalog.ts'
import { initialPath, previewGeometry, withUnitMass } from '../src/features/kalkulyator/model/path.ts'
import { combinations, examples, part } from '../src/features/kalkulyator/model/sets.ts'
import { proveritPut, rasschitatPut } from '../src/features/kalkulyator/model/raschet.ts'
import { estimate } from '../src/features/kalkulyator/model/smeta.ts'

const specs = (entries) => Object.entries(entries).map(([label, value]) => ({ label, value }))
const sample = {
  title: 'Рельс Р65',
  slug: 'test',
  condition: 'new',
  sku: 'test',
  categorySlug: 'zheleznodorozhnye-relsy',
  images: [],
}
test('Профиль не путается с категорией стали, длины приведены к метрам', () => {
  const options = selectionOptions(sample.categorySlug, [
    {
      ...sample,
      title: 'Рельс Р65 ДТ350',
      specs: specs({ Категория: 'ДТ350 — описание', Длина: '12500 мм' }),
    },
  ])
  assert.deepEqual(
    options.map((s) => s.options.map((o) => o.value)),
    [['Р65'], ['12,5 м'], ['ДТ350']],
  )
})
test('Марка, проект и фильтр модели применяются вместе до разбивки по страницам', async () => {
  const source = Array.from({ length: 205 }, (_, id) => ({
    ...sample,
    ...trackItems[0],
    categorySlug: 'zhd-shpaly',
    id,
    specs: specs({ 'Марка крестовины': '1/9', Проект: id >= 99 ? '2434' : '2215' }),
  }))
  const fetch = async ({ page, limit, attributes }) => {
    assert.deepEqual(attributes, { stockcode: 'a' })
    assert.equal(limit, 100)
    return { items: source.slice((page - 1) * 100, page * 100), pagination: { totalPages: 3 } }
  }
  const query = {
    page: 6,
    limit: 20,
    attributes: { 'pick-model': 'yes', 'pick-frog': '1/9', 'pick-project': '2434', stockcode: 'a' },
  }
  const result = await publicCatalogProducts(query, fetch)
  assert.equal(result.pagination.total, 106)
  assert.equal(result.items.length, 6)
  assert.equal(result.items[0].id, 199)
  assert.equal(result.pagination.hasNextPage, false)
  assert.equal(query.attributes['pick-model'], 'yes')
  assert.equal(modelAvailable({ ...source[0], condition: 'used' }), false)
})
test('Болт без дублирующих характеристик находится по размерам в названии', () => {
  const values = selectionOptions(
    'zhd-krepezh',
    ['М22х175', 'М22x175', 'М22×175'].map((s) => ({
      ...sample,
      categorySlug: 'zhd-krepezh',
      title: 'Болт закладной ' + s,
    })),
  )
  assert.deepEqual(
    values.map((o) => o.options.map((item) => item.value)),
    [['22 мм'], ['175 мм']],
  )
})
test('Две группы отверстий накладки суммируются', async () => {
  const result = await selectProducts({ attributes: { 'pick-holes': '6' } }, async () => ({
    items: [{ ...sample, specs: specs({ Отверстия: '3 × d30, 3 × 40×30' }) }, sample],
    pagination: { totalPages: 1 },
  }))
  assert.equal(result.items.length, 1)
})
test('Все варианты с главной и из карточки сохраняют расчёт, комплект и допущения по массе', () => {
  for (const set of examples) {
    for (const sku of set.items) {
      const p = { ...part(sku), sku, condition: 'new' }
      assert.ok(
        combinations(p).some(
          (group) => group.rail === set.rail && group.wood === set.wood && !group.items.includes(sku),
        ),
      )
      assert.equal(combinations({ ...p, condition: 'used' }).length, 0)
    }
    const v = initialPath(set.rail, set.wood)
    assert.deepEqual(proveritPut(v), [])
    const initial = rasschitatPut(v)
    const rows = withUnitMass(initial, set.wood ? 85 : 270, 0.126)
    assert.equal(initial[1].tonny, null)
    assert.ok(rows.every((r) => r.tonny > 0))
    const result = estimate(
      v,
      rows.map((r) => ({ ...r, sum: null })),
    )
    assert.match(result.text, /принято/)
    assert.ok(!result.notes[0].includes('Не учтен'))
    assert.ok(previewGeometry(v, rows[1].sht).count <= 12)
    assert.ok(result.mass > initial[0].tonny)
  }
})
