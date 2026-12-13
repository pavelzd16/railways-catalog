import { test } from 'node:test'
import assert from 'node:assert/strict'
import { productDetails } from '../src/pages/catalog/ui/product-layout/details.ts'
import { findCraneReferenceProduct } from '../src/pages/catalog/model/crane-reference-products.ts'

const craneRail = {
  sku: 'TM-0084', title: 'Крановый рельс КР70', condition: 'new',
  gost: 'ГОСТ Р 53866-2010; ГОСТ 4121-96',
  categorySlug: 'kranovye-relsy', category: { name: 'Крановые рельсы' }, subcategory: { name: 'КР70' },
  specs: [
    ['Ширина подошвы', 120, 'мм'], ['Ширина головки', 70, 'мм'],
    ['Масса 1 м', '47,47', 'кг'], ['Стандарт', 'ГОСТ Р 53866-2010'],
    ['Длина рельса', 11, 'м'], ['Марка стали', '63'], ['Масса 1 шт.', '0,522', 'т'],
    ['Габаритные размеры рельса', '11000×120×120', 'мм'], ['Единица измерения', 'тонна'],
  ].map(([label, value, unit]) => ({ id: label, label, value, unit })),
}

test('КР70 — размеры профиля под фото и первые 6 из 11 характеристик', () => {
  const { main, rest, facts } = productDetails(craneRail)
  assert.deepEqual(main.map(row => row.label), [
    'Стандарт', 'Масса 1 м', 'Длина рельса', 'Марка стали', 'Ширина подошвы', 'Ширина головки',
  ])
  assert.deepEqual(rest.map(row => row.value), [
    '0,522 т', '11000×120×120 мм', 'тонна', 'Крановые рельсы', 'КР70',
  ])
  assert.deepEqual(facts, [
    { label: 'Масса 1 м', value: '47,47 кг' }, { label: 'Высота', value: '120 мм' },
    { label: 'Головка', value: '70 мм' }, { label: 'Подошва', value: '120 мм' },
  ])
})

test('Для профилей ОР и РП ширина головки под фото берётся из характеристик товара', () => {
  for (const [sku, title, width] of [
    ['TM-0742', 'ОР65', '77,5'], ['TM-0743', 'ОР50', '74,0'],
    ['TM-0445', 'РП50', 72], ['TM-0447', 'РП65', 75], ['TM-0105', 'РП75', 75],
  ]) {
    const { facts } = productDetails({
      sku, title, condition: 'new', categorySlug: 'zheleznodorozhnye-relsy',
      gost: title.startsWith('ОР') ? 'ГОСТ Р 55820-2013' : 'ГОСТ Р 51045-2014',
      specs: [{ id: 'head', label: 'Ширина головки, мм', value: width }],
    })
    assert.equal(facts.find(fact => fact.label === 'Головка').value, width + ' мм', sku)
  }
})

test('Для BEKET 101 без фото показываем параметры крепления без повторения маркировки', () => {
  const product = findCraneReferenceProduct('beket-beket-101')
  const { facts, hasDrawing, description } = productDetails(product)
  assert.equal(hasDrawing, false)
  assert.deepEqual(facts.map(row => [row.label, row.value]), [
    ['Марка', 'Beket'], ['Масса прижима', '0,365 кг'], ['Тип крепления', 'Болтовой прижим'],
  ])
  assert.equal(description.join('\n\n'), product.description)
})

test('Карточка без описания и чертежа не обещает сертификацию и не наследует размеры соседнего исполнения', () => {
  const details = productDetails({ ...craneRail, sku: 'TM-NEW', specs: [] })
  assert.deepEqual(details.description, [])
  assert.deepEqual(details.facts, [])
  assert.equal(details.hasDrawing, false)
  assert.deepEqual(details.rest.map(row => row.label), ['Категория', 'Подкатегория'])
})

test('Для других товаров в кратких фактах остаются значения из карточки без служебных и пустых строк', () => {
  const details = productDetails({
    sku: 'TM-NEW', title: 'Прокладка', categorySlug: 'prokladki',
    description: 'Первый абзац.\n\n<p>Второй&nbsp;абзац.</p>',
    specs: [
      { id: 'material', label: 'material', value: '<b>Резина</b>' },
      { id: 'size', label: 'Размер', value: '100&times;50', unit: 'мм' },
      { id: 'standard', label: 'Стандарт', value: ' ' },
      { id: 'unit', label: 'Единица измерения', value: 'штука' },
    ],
  })
  assert.deepEqual(details.facts.map(row => [row.label, row.value]), [
    ['Размер', '100×50 мм'], ['Материал', 'Резина'],
  ])
  assert.deepEqual(details.description, ['Первый абзац.', 'Второй абзац.'])
})

test('Краткая сводка не повторяет длинный состав комплекта, таблица сохраняет его целиком', () => {
  const contents = 'Подкладка, клеммы, клеммные болты с гайками и двухвитковыми шайбами, закладные болты'
  const { main, facts } = productDetails({
    sku: 'TM-NEW', title: 'Скрепление', categorySlug: 'skrepleniya',
    specs: [
      { id: 'composition', label: 'Состав узла', value: contents },
      { id: 'unit', label: 'Единица измерения', value: 'комплект' },
    ],
  })
  assert.equal(main[0].value, contents)
  assert.deepEqual(facts.map(row => row.value), ['комплект'])
})
