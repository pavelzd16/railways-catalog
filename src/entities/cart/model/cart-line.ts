import type { CartItem } from './types.ts'
import type { Product } from '../../product/model/types.ts'
import {
  batchCost,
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
}): Selection | null {
  if (!order.valid) return null
  const { need, batch } = order
  const amount = parseQuantity(need.raw, 'm')
  if (!amount) return null
  if (!batch) return { quantity: amount }
  return {
    quantity: batch.pc,
    railLength: batch.length,
    requested: need.unit === 'm' || need.unit === 't' ? { amount, unit: need.unit } : undefined,
  }
}

// В каталоге у мерного рельса показана цена одного рельса первой длины.
// Старые строки без длины остаются в единицах прайса, в том числе в тоннах.
export function singleItem(product: Product): Selection {
  return { quantity: 1, railLength: orderOptions(product).sizes[0]?.m }
}

export function lineId(item: CartItem) {
  return item.railLength == null ? item.product.id : item.product.id + ':' + item.railLength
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
  const unit = railLength != null ? 'pc' : options.saleUnit
  const label = unitLabels[unit]
  const rate = railLength != null ? (size?.price ?? null) : options.priceUnit ? options.price : null
  const cost = batchCost(rate, quantity)
  const amount = [numberRu(quantity), label].filter(Boolean).join(' ')
  const details = []
  if (railLength != null) {
    details.push('по ' + numberRu(railLength) + ' м', 'всего ' + numberRu(railLength * quantity) + ' м')
    if (options.kgPerM)
      details.push('≈ ' + tons((quantity * Math.round(railLength * options.kgPerM * 1e6)) / 1e9) + ' т')
    if (size?.estimated) details.push('длина расчётная')
    if (requested) details.push('запрошено ' + numberRu(requested.amount) + ' ' + unitLabels[requested.unit])
  } else if (!label) details.push('единицу уточнит менеджер')
  // /order умножает целое количество на исходную цену из каталога.
  const requiresRequest =
    !Number.isInteger(quantity) ||
    unit !== options.saleUnit ||
    unit === 'quantity' ||
    (options.price !== null && (cost === null || !Number.isFinite(cost)))
  return {
    amount,
    label,
    rate,
    details: details.join(' · '),
    requiresRequest,
    cost: Number.isFinite(cost) ? cost : null,
  }
}

export function changeByOne(item: CartItem, direction: 1 | -1) {
  const step = !item.railLength && orderOptions(item.product).saleUnit === 't' ? 0.1 : 1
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
