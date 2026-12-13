import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculateOrder, displayedQuantity, orderOptions, steppedQuantity } from '../src/pages/catalog/model/product-order.ts'

const by = value => ({ label: 'Единица измерения', value })
const rail = {
  title: 'Крановый рельс КР70', categorySlug: 'kranovye-relsy', stock: 54, price: 147584.91,
  specs: [by('т'), { label: 'Масса 1 м', value: '47,47 кг' }, { label: 'Мерная длина', value: '11 м' }],
}

test('КР70 — цена за целый рельс и заявка на 100 м по примеру, запас и копейки', () => {
  const options = orderOptions(rail)
  assert.deepEqual(options.conversion.options.map(o => o.key), ['pc-11', 't', 'kg', 'm'])
  const order = calculateOrder(options, { raw: '100', unit: 'm' })
  assert.equal(order.cost, 770644.10)
  assert.deepEqual(order.batch, { pc: 10, m: 110, t: 5.2217, length: 11, extra: 10, cost: 770644.10 })
  assert.deepEqual(order.lines, [
    'Потребность — 100 пог. м.',
    'Предварительный расчёт — 10 шт. по 11 м, всего 110 м, около 5,2217 т.',
  ])
})

test('Границы партии, обратимое отображение и защита от переполнения', () => {
  const options = orderOptions({ ...rail, stock: 10 })
  const need = { raw: '100', unit: 'm' }
  const { batch } = calculateOrder(options, need)
  assert.deepEqual(['pc', 't', 'm'].map(unit => displayedQuantity(need, unit, batch)), ['10', '5,2217', '100'])
  for (const raw of ['5,2217', '5.221700']) {
    assert.equal(calculateOrder(options, { unit: 't', raw }).missing, 0)
  }
  const next = calculateOrder(options, { unit: 't', raw: '5.221701' })
  assert.equal(next.missing, 1)
  assert.equal(next.cost, 847708.51)
  assert.equal(calculateOrder(options, { unit: 'pc', raw: '9999999' }).valid, true)
  for (const raw of ['0', '-1', '1e2', '1.0000001', '10000000', '1,5', '', 'Infinity']) {
    const invalid = calculateOrder(options, { raw, unit: 'pc' })
    assert.equal(invalid.valid, false, raw)
    assert.deepEqual(invalid.lines, [])
    assert.equal(invalid.cost, null)
  }
  const expensive = orderOptions({ ...rail, price: 50000000 })
  assert.equal(calculateOrder(expensive, { raw: '9999999', unit: 'pc' }).valid, false)
  assert.equal(calculateOrder(options, need, 0).valid, false)
})

test('Р43 — массу 12,5 м не округляем до граммов до подбора целой партии', () => {
  const options = orderOptions({
    title: 'Рудничные рельсы Р43', categorySlug: 'zheleznodorozhnye-relsy', price: 144820.65,
    specs: [by('тонна'), { label: 'Масса 1 м', value: '44,745 кг' }, { label: 'Мерная длина', value: '12,5 и 25 м' }],
  })
  const result = calculateOrder(options, { raw: '73,27', unit: 't' }, 12.5)
  assert.equal(result.batch.pc, 132)
  assert.equal(result.batch.t, 73.82925)
  assert.equal(result.batch.extra, 0.55925)
  assert.equal(result.cost, 10692000)
  assert.equal(calculateOrder(options, { raw: '131', unit: 'pc' }, 12.5).batch.t, 73.2699375)
  assert.equal(calculateOrder(options, { raw: '1,118625', unit: 't' }, 12.5).batch.pc, 2)
})

test('Минус не повышает допустимую дробную потребность меньше шага', () => {
  assert.equal(steppedQuantity('0,05', 't', -1), '0,05')
  assert.equal(steppedQuantity('0,2', 'm', -1), '0,2')
  assert.equal(steppedQuantity('1,2', 'kg', -1), '0,2')
  assert.equal(steppedQuantity('0,15', 't', -1), '0,05')
  assert.equal(steppedQuantity('1', 'pc', -1), '1')
})

test('TM-1016 — сокращённая единица комплекта остаётся в расчёте и заявке без цены', () => {
  for (const label of ['компл', 'компл.']) {
    const options = orderOptions({ title: 'Ремкомплект РК1 для домкрата ДГП12-200', price: null, specs: [by(label)] })
    const result = calculateOrder(options, { raw: '2', unit: options.unit })
    assert.equal(result.summary, '2 компл. · По запросу')
    assert.deepEqual(result.lines, ['Потребность — 2 компл.'])
    assert.equal(calculateOrder(options, { raw: '1,5', unit: options.unit }).valid, false)
  }
})

test('TM-0792 — для стоимости меньше половины копейки запрашиваем цену, сохраняя количество', () => {
  const options = orderOptions({ title: 'Болт М16×70 ГОСТ 7798-70', price: 352, specs: [by('кг')] })
  const order = calculateOrder(options, { raw: '0,000001', unit: 'kg' })
  assert.equal(order.cost, null)
  assert.equal(order.summary, '0,000001 кг · По запросу')
  assert.deepEqual(order.lines, ['Потребность — 0,000001 кг.'])
  assert.equal(calculateOrder(options, { raw: '0,000014', unit: 'kg' }).cost, null)
  assert.equal(calculateOrder(options, { raw: '0,000015', unit: 'kg' }).cost, 0.01)
})

test('Длина исполнения, расчётная длина и единица продажи других товаров', () => {
  const r65 = {
    title: 'Рельс Р65', categorySlug: 'zheleznodorozhnye-relsy', stock: 3, price: 100000,
    specs: [by('т'), { label: 'Мерная длина', value: '12,5 и 25 м' }],
  }
  const need = { raw: '26', unit: 'm' }
  assert.equal(calculateOrder(orderOptions(r65), need, 12.5).cost, 243300)
  assert.equal(calculateOrder(orderOptions(r65), need, 25).cost, 324400)
  const ref = orderOptions({ ...rail, specs: [...rail.specs.slice(0, 2), { label: 'Длина для пересчёта цены', value: '11 м' }] })
  assert.match(calculateOrder(ref, need).lines[1], /расчётн.*длин/i)
  const noPrice = calculateOrder(orderOptions({ ...rail, price: null }), need)
  assert.equal(noPrice.batch.pc, 3)
  assert.equal(noPrice.cost, null)
  const noLength = orderOptions({ ...r65, specs: [by('т')] })
  assert.equal(noLength.sizes.length, 0)
  assert.equal(noLength.conversion.options[0].key, 't')
  assert.equal(calculateOrder(noLength, { unit: 't', raw: '1,5' }).cost, 150000)

  const item = { title: 'Деталь', stock: 5, price: 100.01 }
  for (const [label, raw, expected] of [['шт.', '8', 800.08], ['комплект', '2', 200.02],
    ['т', '1,25', 125.01], ['кг', '2.5', 250.03], ['пог. м', '3', 300.03]]) {
    const o = orderOptions({ ...item, specs: [by(label)] })
    const result = calculateOrder(o, { unit: o.unit, raw })
    assert.equal(result.cost, expected, label)
    assert.equal(result.batch, null)
    if (label === 'шт.' || label === 'комплект') {
      assert.equal(calculateOrder(o, { unit: o.unit, raw: '2,5' }).valid, false)
    }
  }
  const ambiguous = orderOptions({ ...item, specs: [by('комплект или метр')] })
  assert.equal(ambiguous.price, 100.01)
  assert.equal(ambiguous.priceUnit, '')
  assert.equal(orderOptions(item).price, 100.01)
  assert.equal(orderOptions(rail, true).price, null)
  for (const o of [ambiguous, orderOptions({ ...item, specs: [by('шт или т')] }), orderOptions(rail, true)]) {
    const result = calculateOrder(o, { unit: o.unit, raw: '3' })
    assert.equal(result.valid, true)
    assert.equal(result.cost, null)
    assert.equal(result.batch, null)
    assert.equal(result.lines.length, 1)
    assert.match(result.summary, /По запросу/)
  }
})
