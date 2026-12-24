import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateOrder, displayedQuantity, orderOptions } from '../src/pages/catalog/model/product-order.ts'
import { cartLine, cartSelection, cartSummary, cartMessage, changeByOne, mergeItem } from '../src/entities/cart/model/cart-line.ts'
import { extraPrices, plateMass, railLots, saleTerms } from '../src/shared/lib/catalog-sale.ts'

const unit = value => ({ label: 'Единица измерения', value })
const weight = value => ({ label: 'Масса 1 шт.', value })
const kb = {
  id: 'kb', sku: 'TM-0021', title: 'Подкладка КБ-65', categorySlug: 'zhd-podkladki',
  specs: [unit('тонна'), weight('6,85 кг'), weight('6,85 кг')], price: 210000, stock: 5,
}
const joint = {
  ...kb, id: 'joint', sku: 'TM-0076', title: 'Накладка 1Р-65', categorySlug: 'stykovye-zhd-nakladki',
  specs: [unit('тонна'), weight('29,44 кг')], price: 144000,
}
const hundred = { raw: '100', unit: 'pc' }

test('Подкладки и накладки — количество, масса и сумма совпадают в карточке, корзине и тексте заявки', () => {
  for (const [product, kg, cost] of [[kb, 685, 143850], [joint, 2944, 423936]]) {
    const options = orderOptions(product)
    assert.equal(options.unit, 't')
    const result = calculateOrder(options, hundred)
    assert.equal(result.cost, cost)
    assert.equal(result.pieces.kg, kg)
    assert.equal(result.missing, 0)
    assert.equal(extraPrices(product)[0].price, cost / 100)
    const raw = displayedQuantity(hundred, 't', result.batch, result.pieces)
    assert.equal(calculateOrder(options, { raw, unit: 't' }).cost, cost)
    const item = { product, ...cartSelection({ ...result, need: hundred }) }
    assert.equal(cartLine(item).amount, '100 шт.')
    assert.equal(changeByOne(item, 1), 101)
    const rows = JSON.parse(JSON.stringify([item]))
    assert.equal(cartSummary(rows).totalPrice, cost)
    assert.equal(cartSummary(rows).requiresRequest, true)
    assert.ok(cartMessage(rows).includes(kg.toLocaleString('ru-RU') + ' кг'))
    assert.equal(cartLine(mergeItem(rows, item)[0]).cost, 2 * cost)
    const old = { product, quantity: 1 }
    assert.equal(mergeItem(rows, old).length, 2)
    assert.equal(cartLine(old).cost, product.price)
    const delivery = { ...item, extras: ['Доставка — Казань', 'Крепёж отдельно'] }
    assert.equal(mergeItem(rows, delivery).length, 2)
    assert.match(cartMessage([delivery]), /Казань.*Крепёж отдельно/)
  }
})

test('Округляем потребность до целого изделия, а сумму только в конце', () => {
  const options = orderOptions({ ...kb, price: 210001 })
  const result = calculateOrder(options, hundred)
  assert.equal(result.cost, 143850.69)
  const next = calculateOrder(options, { unit: 't', raw: '0,685001' })
  assert.equal(next.pieces.pc, 101)
  assert.equal(next.pieces.kg, 691.85)
  for (const raw of ['0', '1,5', '-2', '1e3', '99999999']) {
    assert.equal(calculateOrder(options, { unit: 'pc', raw }).valid, false)
  }
  const unknown = calculateOrder(orderOptions({ ...kb, price: null }), hundred)
  assert.equal(unknown.pieces.kg, 685)
  assert.equal(unknown.cost, null)
})

test('Поштучная цена остаётся исходной, комплект и неизвестная масса не пересчитываются', () => {
  const sale = orderOptions({ ...kb, specs: [unit('шт.'), weight('5 кг')], price: 500 })
  assert.equal(sale.conversion.options[1].price, 100000)
  assert.equal(calculateOrder(sale, hundred).cost, 50000)
  assert.equal(calculateOrder(sale, hundred).missing, 95)
  for (const specs of [[unit('комплект'), weight('5 кг')], [unit('т')], [unit('т'), weight('4–6 кг')],
    [unit('т'), weight('4 кг'), weight('6 кг')], [unit('т'), weight('0,1 т')]]) {
    assert.equal(orderOptions({ ...kb, specs }).piece, null)
    assert.deepEqual(extraPrices({ ...kb, specs }), [])
  }
  const ref = { ...kb, sku: 'TM-0236', slug: 'podkladka-sk-50-tm0236', specs: [unit('т')] }
  assert.deepEqual(plateMass(ref), { grams: 8300, reference: true })
  assert.equal(plateMass({ ...ref, slug: 'different' }), null)
})

test('Р65 — цена погонного метра и стоимость целых рельсов. КР100 — данные выбранного артикула', () => {
  const rail = { title: 'Рельс Р65 ДТ350, 25 м, новый', categorySlug: 'zheleznodorozhnye-relsy', price: 126000, specs: [unit('т')] }
  assert.deepEqual(extraPrices(rail).map(o => o.price), [126000, 8174.88])
  assert.equal(calculateOrder(orderOptions(rail), { raw: '111', unit: 'm' }).cost, 1021860)
  for (const [sku, stock, label] of [['TM-0071', 126, 'Длина рельса'], ['TM-0778', 118, 'Длина для пересчёта цены']]) {
    const p = { sku, title: 'Рельс крановый КР100', categorySlug: 'kranovye-relsy', price: 150979.12, stock,
      specs: [unit('т'), { label, value: '11 м' }, { label: 'Масса 1 м', value: '89,05 кг' }] }
    const options = orderOptions(p)
    assert.equal(options.stock, stock)
    assert.equal(options.sizes[0].estimated, sku === 'TM-0778')
    assert.equal(calculateOrder(options, { raw: '1', unit: 'pc' }).cost, 147891.60)
  }
})

test('Условия отгрузки берём из данных товара, не подставляем общий остаток за остаток партии', () => {
  assert.equal(saleTerms(kb).remaining, '')
  assert.equal(saleTerms(kb).updated, '')
  const terms = saleTerms({ specs: [
    { label: 'Остаток партии', value: 17, unit: 'шт.' },
    { label: 'Сертификат', value: 'https://example.com/doc.pdf' },
    { label: 'Паспорт партии', value: '/uploads/lot.pdf' },
    { label: 'Минимальная партия', value: '10 шт.' },
  ] })
  assert.equal(terms.remaining, '17 шт.')
  assert.equal(terms.minimum, '10 шт.')
  assert.equal(terms.passport, '/uploads/lot.pdf')
  assert.equal(terms.certificate, '')
})

test('Рельсы б/у — данные выбранной партии не смешиваются с общим остатком и соседними партиями', () => {
  const product = { categorySlug: 'starogodnye-materialy-vsp', subcategorySlug: 'starogodnye-relsy',
    condition: 'used', title: 'Рельс Р65 старогодный', price: 52000, stock: 53,
    specs: [unit('тонна'), { label: 'Длина', value: '12,5 м, 25 м' },
      { label: 'Партия А / Длины', value: '12,5 м; 25 м' },
      { label: 'Партия А / Остаток', value: 12, unit: 'шт.' },
      { label: 'Партия Б / Длина', value: 8, unit: 'м' },
      { label: 'Партия А / Износ', value: '2 мм' },
      { label: 'Партия А / Цена за тонну', value: '54 000' },
      { label: 'Партия А / Дата обновления остатка', value: '24.12.2026' },
      { label: 'Партия А / Паспорт партии', value: '/uploads/a.pdf' },
    ] }
  const lots = railLots(product)
  assert.equal(lots.size, 2)
  const a = lots.get('А')
  const b = lots.get('Б')
  assert.deepEqual(orderOptions(a).sizes.map(s => s.m), [12.5, 25])
  assert.equal(orderOptions(a).stock, 12)
  assert.equal(orderOptions(a).price, 54000)
  assert.equal(saleTerms(a).updated, '24.12.2026')
  assert.equal(saleTerms(a).wear, '2 мм')
  assert.equal(saleTerms(a).passport, '/uploads/a.pdf')
  assert.deepEqual(orderOptions(b).sizes.map(s => s.m), [8])
  assert.equal(orderOptions(b).stock, null)
  assert.equal(orderOptions(b).price, null)
  assert.equal(saleTerms(b).passport, '')
  assert.equal(saleTerms(b).wear, '')
})

test('Одинаковая партия КБ-65 в штуках, килограммах и тоннах сохраняет сумму и исходную потребность', () => {
  const options = orderOptions(kb)
  const values = { pc: '100', kg: '685', t: '0,685' }
  for (const [unit, raw] of Object.entries(values)) {
    const need = { unit, raw }
    const result = calculateOrder(options, need)
    for (const [key, expected] of Object.entries(values)) {
      assert.equal(displayedQuantity(need, key, result.batch, result.pieces), expected)
    }
    const item = { product: kb, ...cartSelection({ ...result, need }) }
    assert.equal(cartLine(item).cost, 143850)
    if (unit === 'kg') assert.match(cartMessage([item]), /от 685 кг/)
  }
  assert.equal(calculateOrder(options, { unit: 'kg', raw: '685,000001' }).pieces.pc, 101)
})

test('Рельсы по массе — целые рельсы при известной длине и отдельный расчёт без мерной длины', () => {
  const rail = { title: 'Рельс Р65', categorySlug: 'zheleznodorozhnye-relsy', price: 100000, specs: [unit('т')] }
  const measured = orderOptions({ ...rail, specs: [...rail.specs, { label: 'Длина', value: '12,5 м' }] })
  assert.equal(calculateOrder(measured, { unit: 'kg', raw: '811' }).batch.pc, 1)
  assert.equal(calculateOrder(measured, { unit: 'kg', raw: '811,000001' }).batch.pc, 2)
  const need = { unit: 'm', raw: '10' }
  const result = calculateOrder(orderOptions(rail), need)
  assert.equal(result.cost, 64880)
  assert.equal(displayedQuantity(need, 'kg', null, null, result.measured), '648,8')
  const item = { product: rail, ...cartSelection({ ...result, need }) }
  assert.equal(cartLine(item).cost, result.cost)
  assert.match(cartMessage([item]), /запрошено 10 м/)
})
