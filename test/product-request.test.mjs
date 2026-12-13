import { test } from 'node:test'
import assert from 'node:assert/strict'
import { productRequest } from '../src/pages/catalog/model/product-request.ts'

test('Короткий текст по образцу, без повторов и лишних точек, и сохранение ручных правок', () => {
  const product = { id: 'rail', title: 'Крановый рельс КР70', sku: 'TM-0084' }
  const lines = [
    'Потребность — 100 пог. м.',
    'Предварительный расчёт — 10 шт. по 11 м, всего 110 м, около 5,2217 т.',
  ]
  const request = productRequest(product, false, lines, [
    'Эластичный прижим Gantrex 21/080/BQ для КР70 (с прокладкой).',
    'Резка в размер.', 'Резка в размер', '', '  Доставка — Казань  ',
  ])
  assert.equal(request.comment, `Добрый день!

Крановый рельс КР70 (TM-0084).
Потребность — 100 пог. м.
Предварительный расчёт — 10 шт. по 11 м, всего 110 м, около 5,2217 т.

• Эластичный прижим Gantrex 21/080/BQ для КР70 (с прокладкой).
• Резка в размер.
• Доставка — Казань.`)
  assert.equal(request.productId, 'rail')
  assert.equal(request.message('Уточните стоимость.'), 'Уточните стоимость.')
  assert.match(request.message('   '), /Крановый рельс КР70 \(TM-0084\)/)
})

test('Вопрос о Gantrex 3226/85P не заменяет маркировку заказанного Gantrex 3226/85', () => {
  const product = { title: 'Болтовой прижим Gantrex 3226/85', sku: '3226/85', specs: [{ id: 'brand', value: 'Gantrex' }] }
  const request = productRequest(product, true, [], [])
  const question = 'Чем отличается от Gantrex 3226/85P?'
  assert.equal(request.message(question), 'Болтовой прижим Gantrex 3226/85.\n' + question)
  const both = 'Сравните Gantrex 3226/85P и GANTREX 3226/85.'
  assert.equal(request.message(both), both)
  assert.equal(request.message(request.comment), request.comment)
  assert.equal(request.productId, undefined)
})

test('Справочная маркировка и марка сохраняются при правке, без фиктивного productId', () => {
  const product = { id: 'draft2-beket-rp100', title: 'Подрельсовая прокладка', sku: 'RP100',
    specs: [{ id: 'brand', value: 'Beket' }] }
  const request = productRequest(product, true, ['Потребность — 20.'], [])
  assert.equal(request.productId, undefined)
  assert.match(request.comment, /Подрельсовая прокладка.*Beket RP100/)
  assert.match(request.message('Перезвоните.'), /Beket RP100[\s\S]*Перезвоните\./)
  assert.equal(request.message(request.comment), request.comment)
  const clip = productRequest({ ...product, title: 'Болтовой прижим BEKET 101', sku: 'BEKET 101' }, true, [], [])
  assert.equal(clip.message('').match(/beket/ig).length, 1)
  assert.equal(clip.comment.match(/101/g).length, 1)
})
