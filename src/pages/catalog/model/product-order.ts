import type { ProductDetailed } from '@/entities/product/api/product.api'
import { plainText } from '../../../shared/lib/plain-text.ts'
import { isRailProduct, massPerMeter, productPriceConversion, railLengths, RAIL_MASS } from '../../../shared/lib/price-convert.ts'
import { priceUnitLabel } from '../../../shared/lib/price-unit.ts'
import { numberRu, parseQuantity, railBatch, type Unit } from './r65-selection.ts'

export type OrderUnit = Unit | 'kg' | 'kit' | 'quantity'
export type Need = { raw: string; unit: OrderUnit }
export const unitLabels = { m: 'м', pc: 'шт.', t: 'т', kg: 'кг', kit: 'компл.', quantity: '' }
const saleUnits: Record<string, OrderUnit> = {
  'за тонну': 't', 'за кг': 'kg', 'за метр': 'm', 'за шт.': 'pc', 'за комплект': 'kit',
}
export const wholeUnits = (unit: OrderUnit) => unit === 'pc' || unit === 'kit' || unit === 'quantity'

export function steppedQuantity(value: string, unit: OrderUnit, direction: 1 | -1) {
  const current = Number(value.replace(',', '.'))
  const increment = unit === 't' ? 0.1 : 1
  if (direction < 0 && current > 0 && current <= increment) return value
  const next = Math.round(((Number.isFinite(current) ? current : 0) + direction * increment) * 1e6) / 1e6
  return String(next > 0 ? next : increment).replace('.', ',')
}

const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' })
export const totalPrice = (cost: number | null) => cost === null ? 'По запросу' : 'от ' + money.format(cost)
export const tons = (t: number) => t.toLocaleString('ru-RU', { maximumFractionDigits: t < 0.0001 ? 6 : 4 })

export function orderOptions(product: ProductDetailed, reference = false) {
  const rail = !reference && isRailProduct(product)
  // «Комплект или метр» нельзя умножать как цену комплекта. Саму ставку из каталога сохраняем.
  const statedUnit = plainText(product.specs?.find(s => /единица/i.test(s.label))?.value)
  const priceUnit = reference || /\sили\s|\//i.test(statedUnit) ? ''
    : /^компл\.?$/i.test(statedUnit) ? 'за комплект' : priceUnitLabel(product.specs)
  const saleUnit = saleUnits[priceUnit] ?? 'quantity'
  const price = !reference && product.price && Number.isFinite(product.price) && product.price > 0 ? product.price : null
  const conversion = price && priceUnit ? productPriceConversion(product) : null
  // Тот же источник массы для рельсов без характеристики, что и у PriceSwitch.
  const type = product.title.match(/(?:^|[^А-Яа-яЁёA-Za-z])Р-?(\d{1,3})(?!\d)/)?.[1]
  const kgPerM = rail ? massPerMeter(product.specs) || (type ? RAIL_MASS[type] : 0) : 0
  const knownLengths = rail && kgPerM > 0 && Number.isFinite(kgPerM) ? railLengths(product) : []
  const pieces = rail && kgPerM > 0 ? conversion?.options.filter(o => o.key.startsWith('pc-')) ?? [] : []
  const lengths = new Set([...pieces.map(o => Number(o.key.slice(3))), ...knownLengths])
  const sizes = Array.from(lengths, m => ({
    m,
    estimated: !knownLengths.includes(m),
    price: pieces.find(o => o.key === 'pc-' + m)?.price ?? (saleUnit === 'pc' ? price : null),
  }))
  const unit: OrderUnit = sizes.length ? 'm' : saleUnit
  const stock = !reference && Number.isFinite(product.stock) && product.stock >= 0 ? product.stock : null
  return { conversion, kgPerM, sizes, stock, priceUnit, price, unit, saleUnit, rail }
}

function invalid(summary: string) {
  return { valid: false, summary, batch: null, cost: null, missing: 0, lines: [] as string[] }
}

// Ставка в копейках, количество с точностью до миллионной доли.
// Промежуточное произведение для дробного количества может быть больше MAX_SAFE_INTEGER.
export function batchCost(price: number | null, amount: number) {
  if (price === null) return null
  const kopecks = Math.round(price * 100)
  if (!Number.isSafeInteger(kopecks)) return NaN
  if (kopecks <= 0) return null
  const millionths = BigInt(Math.round(amount * 1e6))
  const total = Number((BigInt(kopecks) * millionths + 500000n) / 1000000n)
  if (total === 0) return null
  return Number.isSafeInteger(total) ? total / 100 : NaN
}

export function calculateOrder(options: ReturnType<typeof orderOptions>, need: Need, length = options.sizes[0]?.m) {
  const { unit, raw } = need
  const amount = parseQuantity(raw, wholeUnits(unit) ? 'pc' : 'm')
  if (!amount || amount > 9_999_999) return invalid(wholeUnits(unit)
    ? 'Введите целое число от 1 до 9 999 999.'
    : 'Укажите число больше нуля до 9 999 999. Допустимо до 6 знаков после запятой.')

  const quantity = (numberRu(amount) + ' ' + (unit === 'm' ? 'пог. м' : unitLabels[unit])).trim()
  const lines = ['Потребность — ' + (options.sizes.length && unit === 't' ? 'не менее ' : '') + quantity.replace(/\.$/, '') + '.']
  let batch: ReturnType<typeof railBatch> = null
  let cost: number | null
  if (options.sizes.length) {
    const size = options.sizes.find(s => s.m === length)
    if (!size || !(size.m > 0) || !['m', 'pc', 't'].includes(unit)) return invalid('Уточните длину и единицу ввода.')
    // У Р43 длиной 12,5 м масса 559 312,5 г. Учёт в целых граммах до
    // умножения завышает массу партии и может оставить заказ без одного рельса.
    const mg = Math.round(size.m * options.kgPerM * 1e6)
    if (!Number.isSafeInteger(mg) || mg <= 0) return invalid('Проверьте массу рельса.')
    const requestedMg = unit === 't' ? Math.round(amount * 1e6) * 1000 : 0
    const piece = { m: size.m, price: null }
    batch = unit === 't'
      ? railBatch(piece, options.kgPerM, 'pc', String(Math.ceil(requestedMg / mg)))
      : railBatch(piece, options.kgPerM, unit as Unit, raw)
    if (!batch) return invalid('Проверьте объём партии.')
    batch.t = batch.pc * mg / 1e9
    if (unit === 't') batch.extra = (batch.pc * mg - requestedMg) / 1e9
    cost = batch.cost = batchCost(size.price, batch.pc)
    const warning = size.estimated ? ' Длина расчётная, уточните фактическую длину.' : ''
    lines.push(`Предварительный расчёт — ${numberRu(batch.pc)} шт. по ${numberRu(batch.length)} м, всего ${numberRu(batch.m)} м, около ${tons(batch.t)} т.${warning}`)
  } else {
    if (unit !== options.unit) return invalid('Проверьте единицу ввода.')
    cost = options.priceUnit ? batchCost(options.price, amount) : null
  }
  if (Number.isNaN(cost)) return invalid('Слишком большая сумма. Уменьшите количество.')
  const summary = (batch ? numberRu(batch.pc) + ' шт.' : quantity) + ' · ' + totalPrice(cost)
  const count = batch?.pc ?? (unit === 'pc' || unit === 'kit' ? amount : 0)
  const missing = options.stock === null ? 0 : Math.max(0, count - options.stock)
  return { valid: true, batch, cost, summary, lines, missing }
}

/** Смена вкладки меняет только представление, новый заказ задаётся явным вводом. */
export function displayedQuantity(need: Need, unit: OrderUnit, batch: ReturnType<typeof railBatch>) {
  if (!batch || unit === need.unit || (unit !== 'pc' && unit !== 'm' && unit !== 't')) return need.raw
  return batch[unit].toLocaleString('ru-RU', { maximumFractionDigits: 6, useGrouping: false })
}
