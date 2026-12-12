import type { Product, GetProductsParams } from '../../../entities/product/model/types'
import type { PaginatedResponse } from '../../../shared/api'
import { massPerMeter, productPriceConversion, railLengths, RAIL_MASS } from '../../../shared/lib/price-convert.ts'
import { isR65Rail, R65_OFFERS } from '../../../shared/lib/r65-offers.ts'

export const numberRu = (value: number) => value.toLocaleString('ru-RU', { maximumFractionDigits: 6 })
export const nominalMass = RAIL_MASS['65']
export type Unit = 'pc' | 'm' | 't'
export type RailOffer = ReturnType<typeof makeOffer>

// Длина для пересчёта цены в карточке не всегда является доступной мерной длиной.
function makeOffer(product: Product) {
  const { id, sku, title, slug, categorySlug, subcategorySlug, condition, stock } = product
  const spec = (label: string) => String(product.specs?.find(s => s.label === label)?.value ?? '')
  const grade = spec('Категория')
  const years = spec('Год выпуска')
  const holes = spec('Болтовые отверстия')
  const used = condition === 'used'
  const code = grade.split(/[\s(]/)[0]
  const prices = productPriceConversion(product)?.options
  const price = (key: string) => prices?.find(p => p.key === key)?.price ?? null
  const sizes = railLengths(product).sort((a, b) => a - b).map(m => ({ m, price: price('pc-' + m) }))
  const name = used ? 'Р65 старогодный' : 'Р65 ' + (code || 'новый')
  const label = used ? 'Б/у · износ по партии'
    : years ? 'Выпуск ' + years + ' гг.'
    : holes ? holes[0].toUpperCase() + holes.slice(1)
    : grade ? grade.replace(code, '').replace(/[()]/g, '').trim() || 'Новый' : 'Категория по паспорту'
  const detail = used ? 'Длину и износ подтвердим по партии. Масса рассчитана по номинальному профилю.'
    : years ? 'Складское хранение. Годы выпуска ' + years + '.'
    : grade || 'Категорию и наличие болтовых отверстий уточним по партии.'
  return {
    id, sku, title, slug, categorySlug, subcategorySlug, stock, used, name, label, detail,
    sizes, kgPerM: massPerMeter(product.specs) || nominalMass, pricePerTon: price('t'),
  }
}

export async function loadR65Offers(get: (params: GetProductsParams) => Promise<PaginatedResponse<Product>>) {
  const groups = await Promise.all(R65_OFFERS.map(async ({ categorySlug, subcategorySlug }) => {
    const rows: RailOffer[] = []
    for (let page = 1; ; page++) {
      const result = await get({ category: categorySlug, subcategory: subcategorySlug, limit: 100, page, sort: 'name' })
      if (!Array.isArray(result?.items) || result.pagination?.page !== page) throw Error('Ошибка каталога Р65')
      rows.push(...result.items.filter(isR65Rail).map(makeOffer))
      if (page >= result.pagination.totalPages || !result.pagination.hasNextPage) return rows
    }
  }))
  // Сначала новые рельсы 25 и 100 м, затем короткие и старогодные.
  const rank = (r: RailOffer) => r.used ? 3 : r.sizes[0]?.m === 25 ? 0 : r.sizes[0]?.m === 100 ? 1 : 2
  return groups.flat().sort((a, b) => rank(a) - rank(b) || a.sku.localeCompare(b.sku, 'ru'))
}

export function parseQuantity(raw: string, unit: Unit) {
  const value = raw.trim().replace(',', '.')
  if (!/^\d+(?:\.\d{1,6})?$/.test(value)) return null
  const n = Number(value)
  if (n <= 0 || !Number.isSafeInteger(Math.round(n * 1e6)) || (unit === 'pc' && !Number.isInteger(n))) return null
  return n
}

/** Масса одного рельса в граммах. На точной границе партии дробная тонна не добавляет лишний рельс. */
export function railBatch(size: RailOffer['sizes'][number], kgPerM: number, unit: Unit, raw: string) {
  const n = parseQuantity(raw, unit)
  if (n === null) return null
  const grams = Math.round(size.m * kgPerM * 1000)
  const perPiece = { pc: 1e6, m: Math.round(size.m * 1e6), t: grams }[unit]
  const requested = Math.round(n * 1e6)
  const pc = Math.ceil(requested / perPiece)
  if (!Number.isSafeInteger(pc * grams) || !Number.isSafeInteger(pc * Math.round(size.m * 1e6))) return null
  const extra = (pc * perPiece - requested) / 1e6
  const cost = size.price === null ? null : Math.round(size.price * 100) * pc / 100
  return { pc, m: pc * size.m, t: pc * grams / 1e6, length: size.m, extra, cost }
}

export function railRequest(offer: RailOffer, batch: ReturnType<typeof railBatch>, city: string) {
  return [
    offer.title + ' (' + offer.sku + ')',
    batch && (numberRu(batch.pc) + ' шт. по ' + numberRu(batch.length) + ' м, всего ' + numberRu(batch.m) + ' м рельсов.'),
    batch && ('Расчётная масса ' + numberRu(batch.t) + ' т' + (offer.used ? ' без учёта износа.' : '.')),
    city.trim() && 'Доставка — ' + city.trim() + '.',
    offer.used && 'Уточните износ и фактическую массу партии.',
    'Прошу подтвердить наличие, цену и срок отгрузки.',
  ].filter(Boolean).join('\n')
}
