import { composition, totalPrice, type Detail } from './composition.ts'
import type { Fastening } from './registry.ts'
import { priceUnitLabel } from '../../shared/lib/price-unit.ts'

export type Basis = 'шпала' | 'узел'

export function pack(f: Fastening, basis: Basis) {
  const sleeper = basis === 'шпала' || f.sale === 'шпала'
  const pair = sleeper && f.slug === 'kb-65'
  return {
    sku: pair ? '0890' : f.target,
    nodes: sleeper ? 2 : 1,
    packs: f.sale === 'подкладка' ? 0 : sleeper && f.sale === 'узел' && !pair ? 2 : 1,
  }
}

interface Article {
  sku?: string | null
  price?: number | null
  specs?: { label: string; value?: unknown }[] | null
}
export function kitPrice(target: ReturnType<typeof pack>, product: Article | null, count = 1) {
  if (
    product?.sku !== 'TM-' + target.sku ||
    priceUnitLabel(product.specs) !== 'за комплект' ||
    !validCount(count)
  )
    return null
  return totalPrice(product.price ?? null, count * target.packs)
}

export function validCount(count: number) {
  return Number.isSafeInteger(count) && count > 0 && count <= 99999
}

export function embedded(f: Fastening, d: Detail) {
  return f.family === 'АРС' && d.key === 5
}

export function billRows(f: Fastening, nodes: number) {
  return composition(f)
    .filter((d) => d.key !== 11)
    .map((d) => ({
      part: d,
      quantity: embedded(f, d) ? null : d.count * nodes,
    }))
}

export function billCsv(f: Fastening, basis: Basis, count: number) {
  if (!validCount(count)) throw new RangeError('Количество должно быть от 1 до 99 999')
  const target = pack(f, basis)
  const nodes = target.nodes * count
  const lines = [
    ['Скрепление', f.name],
    [target.nodes === 2 ? 'Шпал' : 'Узлов', count],
    ['Всего узлов', nodes],
    [],
    ['Деталь', 'Артикул', 'На узел, шт.', 'Всего, шт.'],
    ...billRows(f, nodes).map(({ part, quantity }) => [
      part.name,
      part.sku ? 'TM-' + part.sku : '',
      quantity === null ? 'В шпале' : part.count,
      quantity ?? 'В шпале',
    ]),
    [],
    ['Примечание', 'По учебной модели без запаса, рельсов, шпал и доставки.'],
  ]
  return (
    '\uFEFF' +
    lines.map((row) => row.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(';')).join('\r\n')
  )
}
