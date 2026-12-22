import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculateOrder, orderOptions } from '../src/pages/catalog/model/product-order.ts'
import {
  cartLine,
  cartMessage,
  cartSelection,
  cartSummary,
  changeByOne,
  lineId,
  mergeItem,
  singleItem,
} from '../src/entities/cart/model/cart-line.ts'

const by = (value) => ({ label: 'Единица измерения', value })
const kit = { id: '1', sku: 'TM-0099', title: 'Брус переводной А4', price: 297000, specs: [by('комплект')] }
const rail = {
  id: '2',
  sku: 'TM-0509',
  title: 'Рельс Р65',
  categorySlug: 'zheleznodorozhnye-relsy',
  price: 54000,
  specs: [
    by('тонна'),
    { label: 'Масса 1 м', value: '64,88 кг' },
    { label: 'Мерная длина', value: '12,5 и 25 м' },
  ],
}
function selected(product, unit, raw, length) {
  const need = { unit, raw }
  const order = calculateOrder(orderOptions(product), need, length)
  const selection = cartSelection({ ...order, need })
  if (!selection) return null
  const item = { product, ...selection }
  assert.equal(cartLine(item).cost, order.cost)
  return item
}

test('А4 — три комплекта и цена за всю партию до и после перезагрузки', () => {
  const item = selected(kit, 'kit', '3')
  assert.equal(item.quantity, 3)
  assert.equal(cartLine(item).amount, '3 компл.')
  const saved = JSON.parse(JSON.stringify([item]))
  assert.equal(cartSummary(saved).totalPrice, 891000)
  assert.equal(cartSummary(saved).requiresRequest, false)
  assert.equal(cartSummary(saved).quantityLabel, '3 компл.')
  assert.equal(cartSummary(mergeItem(saved, item)).totalPrice, 1782000)
  assert.equal(changeByOne(item, -1), 2)
  assert.equal(changeByOne(item, 1), 4)
  for (const raw of ['0', '-1', '1,5', '', '99999999']) assert.equal(selected(kit, 'kit', raw), null)
})

test('Цена и количество для кг, м, т и шт., суммы в копейках, смешанные единицы', () => {
  const rows = [
    ['кг', 'kg', '2,5', '2,5 кг'],
    ['метр', 'm', '3,25', '3,25 м'],
    ['тонна', 't', '0,1', '0,1 т'],
    ['шт', 'pc', '4', '4 шт.'],
  ].map(([unit, key, raw, amount]) => {
    const item = selected({ ...kit, id: key, price: 12.35, specs: [by(unit)] }, key, raw)
    assert.equal(cartLine(item).amount, amount)
    return item
  })
  assert.equal(cartSummary(rows).quantityLabel, '4')
  assert.equal(cartSummary(rows).totalPrice, 121.66)
  assert.equal(cartSummary(rows).requiresRequest, true)
  assert.equal(changeByOne(rows[2], 1), 0.2)
  assert.equal(mergeItem([rows[2]], { ...rows[2], quantity: 0.2 })[0].quantity, 0.3)
  assert.match(cartMessage(rows), /2,5 кг/)
  assert.equal(cartSummary([]).totalPrice, 0)
})

test('Разные длины рельса не объединяются, пересчёт в целые рельсы совпадает с карточкой', () => {
  const short = selected(rail, 'm', '30', 12.5)
  const long = selected(rail, 't', '1,5', 25)
  const rows = mergeItem([short], long)
  assert.equal(rows.length, 2)
  assert.notEqual(lineId(short), lineId(long))
  assert.equal(short.quantity, 3)
  assert.equal(long.quantity, 1)
  assert.equal(mergeItem(rows, short)[0].quantity, 6)
  assert.match(cartMessage(rows), /по 12,5 м · всего 37,5 м/)
  assert.match(cartMessage(rows), /запрошено 1,5 т/)
  assert.equal(cartSummary(rows).requiresRequest, true)
  assert.equal(cartLine({ ...singleItem(rail), product: rail }).label, 'шт.')
  assert.equal(cartLine({ product: rail, quantity: 1 }).label, 'т')
  assert.equal(cartLine({ product: rail, quantity: 1 }).cost, 54000)
})

test('Цена по запросу и неоднозначные единицы не дают вымышленную стоимость', () => {
  const unpriced = selected({ ...kit, price: null }, 'kit', '2')
  const unknown = selected({ ...kit, specs: [by('комплект или метр')] }, 'quantity', '2')
  assert.equal(cartLine(unknown).cost, null)
  assert.equal(cartLine(unknown).label, '')
  assert.equal(cartSummary([unpriced]).hasPriceOnRequest, true)
  assert.equal(cartSummary([unpriced, selected(kit, 'kit', '1')]).totalPrice, 297000)
})
