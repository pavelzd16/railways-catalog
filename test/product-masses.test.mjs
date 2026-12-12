import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalogMass, resolveMassConflict, supplementalMass } from '../src/shared/lib/catalog-mass.ts'
import { massReferences } from '../src/shared/lib/catalog-mass-data.ts'
import { massPerPiece } from '../src/shared/lib/price-convert.ts'
import { splitSpecs } from '../src/shared/lib/product-specs.ts'
import { toPriceRow } from '../src/pages/price-list/model.ts'
import { findCraneReferenceProduct } from '../src/pages/catalog/model/crane-reference-products.ts'
import fasteners from '../src/pages/catalog/model/crane-reference-products.json' with { type: 'json' }

const row = (label, value) => ({ id: label + value, label, value })
const product = (sku, specs = []) => ({ sku, slug: massReferences[sku]?.[0], title: '', specs })

test('Порода и износ древесины, плотность масла и противовес не задают массу изделия', () => {
  for (const label of ['Порода древесины', 'Сорт древесины', 'Износ древесины под подкладками', 'Противовес']) {
    assert.equal(catalogMass(product('test', [row(label, '5 мм')])), '—')
  }
  assert.equal(catalogMass(product('TM-0730', [row('Плотность', '1090 кг/м³')])), 'Зависит от объёма партии')
  const wood = { ...product('TM-0694', [row('Порода древесины', 'сосна')]), title: 'Брус мостовой деревянный' }
  assert.match(catalogMass(wood), /влажности/)
})

test('Общая масса важнее аккумулятора, ограничение на массу блока сохраняется', () => {
  const item = product('TM-0639', [row('Масса аккумулятора', '6 кг'), row('Общая масса', '25 кг')])
  assert.equal(catalogMass(item), '25 кг')
  assert.equal(toPriceRow(item).mass, '25 кг')
  assert.equal(splitSpecs(item.specs).main[0].value, '25 кг')
  assert.equal(catalogMass(product('TM-0655', [row('Масса блока измерения, не более', '4,0 кг')])),
    'Блок измерения до 4,0 кг')
  assert.equal(catalogMass(product('TM-0761', [row('Теоретическая масса 1 шт., кг', '0,458')])), '0,458 кг')
})

test('Масса 1000 болтов без гаек не задаёт цену комплекта в сборе', () => {
  const item = { ...product('TM-0512', [row('Масса 1000 шт. (теоретическая), кг', '135,83')]),
    slug: 'bolt-stykovoj-m16h72' }
  assert.equal(catalogMass(item), '135,83 кг / 1 000 болтов без гаек')
  assert.equal(massPerPiece(resolveMassConflict(item).specs), 0)
  assert.equal(item.specs[0].value, '135,83')
  assert.equal(catalogMass(product('TM-0792')), '145,2 кг / 1 000 шт. (исп. 1)')
  assert.equal(catalogMass(product('TM-0252')), '13 780 кг / компл.')
  assert.equal(catalogMass(product('TM-0146')), '15,5 кг / шт.')
  assert.equal(catalogMass(product('TM-0746')), '≈ 30,14 кг/м')
  assert.match(catalogMass(product('TM-0262')), /до 16,5 т без брусьев/)
})

test('Справочная масса привязана к артикулу и адресу, новая характеристика имеет приоритет', () => {
  for (const sku of Object.keys(massReferences)) {
    const item = product(sku)
    const spec = supplementalMass(item)
    assert.match(catalogMass(item), /\d.*(?:кг| т)/)
    assert.equal(toPriceRow(item).mass, catalogMass(item))
    assert.ok(splitSpecs([...Array.from({ length: 10 }, () => row('Описание', 'текст')), spec]).main.includes(spec))
    assert.equal(catalogMass({ ...item, slug: 'other' }), '—')
    assert.equal(catalogMass({ ...item, specs: [row('Масса', '1 кг')] }), '1 кг')
    assert.deepEqual(item.specs, [])
  }
})

test('КБ и АРС совпадают с расчётом состава на шпалу и на узел', () => {
  for (const [sku, value] of [
    ['TM-0756', '≈ 12,3 кг на узел'], ['TM-0890', '≈ 24,6 кг на шпалу'],
    ['TM-0889', '≈ 24,3 кг на шпалу'], ['TM-0757', '≈ 3,4 кг на узел без анкера'],
  ]) {
    assert.equal(catalogMass(product(sku)), value)
    assert.equal(toPriceRow(product(sku)).mass, value)
  }
  assert.equal(catalogMass(product('TM-0756', [row('Масса комплекта', '12 кг')])), '12 кг / компл.')
})

test('Спорные значения и расчёт штук в тонне убираются вместе, единичная новая запись сохраняется', () => {
  const kg = v => row('Масса 1 шт.', v + ' кг')
  const p1 = product('TM-0013', [kg('2,35'), kg('2,4')])
  assert.equal(catalogMass(p1), '2,4 кг')
  assert.equal(resolveMassConflict(p1).specs.length, 1)
  for (const [sku, a, b] of [['TM-0035', '0,9', '0,91'], ['TM-0016', '0,25', '0,23'],
    ['TM-0028', '0,56', '0,59'], ['TM-0024', '85', '86,8'], ['TM-0044', '70', '80']]) {
    const original = { ...product(sku, [kg(b), kg(a), row('Штук в тонне', '123')]), price: 200, stock: 7 }
    const clean = resolveMassConflict(original)
    assert.equal(massPerPiece(clean.specs), 0)
    assert.equal(clean.specs.length, 1)
    assert.doesNotMatch(catalogMass(clean), /\d/)
    assert.equal(clean.price, original.price)
    assert.equal(clean.stock, original.stock)
    assert.equal(original.specs.length, 3)
    assert.equal(catalogMass(product(sku, [kg(a)])), a + ' кг')
  }
})

test('У разных маркировок и единиц измерения свои значения, масса детали явно подписана', () => {
  for (const [slug, value] of [
    ['beket-beket-414-31-16', '0,390 кг'], ['beket-rp145', '1,85 кг/м'],
    ['gantrex-b10-ai', '≈ 0,34 кг'], ['gantrex-b10-bi', '≈ 0,35 кг'],
    ['gantrex-weldlok-43-85p', '≈ 3,40 кг в сборе'], ['gantrex-raillok-mk9-1-f90', '≈ 1,0 кг/м'],
    ['gantrail-2520-24-45', '1,1 кг без гайки, болта и шайбы'], ['gantrex-3226-85', '≈ 1,72 кг без болтов'],
    ['sinchold-3224-15-45', '2 кг'], ['bemo-rail-wm20-n19', 'Масса верхней пластины 0,661 кг'],
    ['bemo-rail-sts16dr-s', 'Масса основания прижима 0,409 кг'], ['beket-beket-414-31-18', '—'],
  ]) assert.equal(catalogMass(findCraneReferenceProduct(slug)), value, slug)

  for (const original of fasteners) {
    const item = findCraneReferenceProduct(original.slug)
    const weights = item.specs.filter(s => ['weight', 'fastener-mass'].includes(s.id))
    assert.ok(weights.length <= 1, item.slug)
    if (/кг/.test(original.description)) assert.equal(weights.length, 1, item.slug)
    if (item.subcategorySlug === 'podrelsovye-prokladki' && weights.length) {
      assert.match(catalogMass(item), /кг\/м/, item.slug)
    }
  }
})
