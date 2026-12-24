import type { CartItem } from './types.ts'
import type { Product } from '../../product/model/types.ts'
import {
  batchCost,
  pieceBatch,
  orderOptions,
  tons,
  unitLabels,
  type Need,
} from '../../../pages/catalog/model/product-order.ts'
import { numberRu, parseQuantity, type railBatch } from '../../../pages/catalog/model/r65-selection.ts'

type Selection = Omit<CartItem, 'product'>

export function cartSelection(order: {
  valid: boolean
  need: Need
  batch: ReturnType<typeof railBatch>
  pieces?: ReturnType<typeof pieceBatch>
  measured?: { t: number } | null
}): Selection | null {
  if (!order.valid) return null
  const { need, batch } = order
  const amount = parseQuantity(need.raw, 'm')
  if (!amount) return null
  if (order.pieces) return {
    quantity: order.pieces.pc, byPiece: true,
    requested: need.unit === 't' || need.unit === 'kg' ? { amount, unit: need.unit } : undefined,
  }
  if (order.measured) return {
    quantity: order.measured.t,
    requested: need.unit === 'm' || need.unit === 'kg' ? { amount, unit: need.unit } : undefined,
  }
  if (!batch) return { quantity: amount }
  return {
    quantity: batch.pc,
    railLength: batch.length,
    requested: need.unit === 'm' || need.unit === 't' || need.unit === 'kg' ? { amount, unit: need.unit } : undefined,
  }
}

// В каталоге у мерного рельса показана цена одного рельса первой длины.
// Старые строки без длины остаются в единицах прайса, в том числе в тоннах.
export function singleItem(product: Product): Selection {
  const options = orderOptions(product)
  if (options.piece && options.saleUnit === 'pc') return { quantity: 1, byPiece: true }
  return { quantity: 1, railLength: options.sizes[0]?.m }
}

export function lineId(item: CartItem) {
  const id = item.byPiece ? item.product.id + ':pc'
    : item.railLength == null ? item.product.id : item.product.id + ':' + item.railLength
  return item.extras?.length ? id + ':' + JSON.stringify(item.extras) : id
}

const sumQuantities = (a: number, b: number) => (Math.round(a * 1e6) + Math.round(b * 1e6)) / 1e6

export function mergeItem(items: CartItem[], next: CartItem) {
  const match = items.find((row) => lineId(row) === lineId(next))
  if (!match) return [...items, next]
  const requested =
    match.requested && next.requested && match.requested.unit === next.requested.unit
      ? { unit: next.requested.unit, amount: sumQuantities(match.requested.amount, next.requested.amount) }
      : undefined
  return items.map((row) =>
    row === match ? { ...next, quantity: sumQuantities(match.quantity, next.quantity), requested } : row,
  )
}

export function cartLine(item: CartItem) {
  const { product, quantity, railLength, requested } = item
  const options = orderOptions(product)
  const size = options.sizes.find((s) => s.m === railLength)
  const unit = item.byPiece || railLength != null ? 'pc' : options.saleUnit
  const label = unitLabels[unit]
  const pieces = item.byPiece ? pieceBatch(options, quantity) : null
  const rate = item.byPiece ? pieceBatch(options, 1)?.cost ?? null : railLength != null ? (size?.price ?? null) : options.priceUnit ? options.price : null
  const cost = item.byPiece ? pieces?.cost ?? null : batchCost(rate, quantity)
  const amount = [numberRu(quantity), label].filter(Boolean).join(' ')
  const details = []
  if (item.byPiece) {
    details.push(pieces ? numberRu(pieces.kg) + ' кг' : 'массу уточнит менеджер')
    if (options.piece?.reference) details.push('справочная масса')
    if (requested) details.push('запрошено от ' + numberRu(requested.amount) + ' ' + unitLabels[requested.unit])
  } else if (railLength != null) {
    details.push('по ' + numberRu(railLength) + ' м', 'всего ' + numberRu(railLength * quantity) + ' м')
    if (options.kgPerM)
      details.push('≈ ' + tons((quantity * Math.round(railLength * options.kgPerM * 1e6)) / 1e9) + ' т')
    if (size?.estimated) details.push('длина расчётная')
    if (requested) details.push('запрошено ' + numberRu(requested.amount) + ' ' + unitLabels[requested.unit])
  } else if (requested) details.push('запрошено ' + numberRu(requested.amount) + ' ' + unitLabels[requested.unit])
  else if (!label) details.push('единицу уточнит менеджер')
  // /order умножает целое количество на исходную цену из каталога.
  const requiresRequest =
    !!item.extras?.length || !!item.byPiece || !!requested ||
    !Number.isInteger(quantity) ||
    unit !== options.saleUnit ||
    unit === 'quantity' ||
    (options.price !== null && (cost === null || !Number.isFinite(cost)))
  return {
    amount,
    label,
    rate,
    details: [...details, ...(item.extras ?? [])].join(' · '),
    requiresRequest,
    cost: Number.isFinite(cost) ? cost : null,
  }
}

export function changeByOne(item: CartItem, direction: 1 | -1) {
  const step = !item.byPiece && !item.railLength && orderOptions(item.product).saleUnit === 't' ? 0.1 : 1
  return sumQuantities(item.quantity, direction * step)
}

export function cartSummary(items: CartItem[]) {
  const lines = items.map(cartLine)
  const labels = new Set(lines.map((line) => line.label))
  const homogeneous = labels.size === 1 && !!lines[0].label
  const count = items.reduce((sum, item) => sumQuantities(sum, item.quantity), 0)
  const totalItems =
    homogeneous && Number.isInteger(count) && ['шт.', 'компл.'].includes(lines[0].label)
      ? count
      : items.length
  const totalPrice = lines.reduce((sum, line) => sum + Math.round((line.cost ?? 0) * 100), 0) / 100
  return {
    totalItems,
    totalPrice,
    quantityLabel: homogeneous ? numberRu(count) + ' ' + lines[0].label : String(items.length),
    mixed: !homogeneous,
    hasPriceOnRequest: lines.some((line) => line.cost === null),
    requiresRequest:
      lines.some((line) => line.requiresRequest) ||
      new Set(items.map((i) => i.product.id)).size !== items.length,
  }
}

export function cartMessage(items: CartItem[]) {
  return items
    .map((item) => {
      const line = cartLine(item)
      return [
        item.product.sku + ' · ' + item.product.title,
        line.amount,
        line.details,
        line.cost === null ? 'по запросу' : numberRu(line.cost) + ' ₽',
      ]
        .filter(Boolean)
        .join(' · ')
    })
    .join('\n')
}
