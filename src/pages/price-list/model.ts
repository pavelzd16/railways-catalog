import type { Product } from '../../entities/product/model/types.ts'
import type { PaginatedResponse } from '../../shared/api/types.ts'
import { groupCategories } from '../../shared/lib/category-groups.ts'
import { catalogMass } from '../../shared/lib/catalog-mass.ts'
import { plainText } from '../../shared/lib/plain-text.ts'
import { primaryRailPrice } from '../../shared/lib/price-convert.ts'
import { priceUnitLabel } from '../../shared/lib/price-unit.ts'
import { productPath } from '../../shared/seo/route-data.ts'

export type PriceRow = {
  id: string
  sku: string
  title: string
  url: string
  standard: string
  mass: string
  stock: boolean
  used: boolean
  price: number | null
  from: boolean
  unit: string
}

/** count задан у раздела, строки которого сервер не передал (rows пустой): их догружает браузер. */
export type PriceSection = { slug: string; name: string; rows: PriceRow[]; count?: number }

/** Число позиций раздела — и для загруженного, и для отложенного. */
export const sectionCount = (section: PriceSection) => section.count ?? section.rows.length

/**
 * Первые разделы целиком, у остальных — только название и число позиций. Сервер рендерит прайс так,
 * чтобы HTML не разрастался (аудит 15.12.2026: 965 КБ), остальные строки браузер берёт с /prays/positions.
 */
export function previewPrices(sections: PriceSection[], budget = 100): PriceSection[] {
  let rows = 0
  return sections.map((section, index) => {
    if (index === 0 || rows + section.rows.length <= budget) {
      rows += section.rows.length
      return section
    }
    rows = Infinity
    return { slug: section.slug, name: section.name, rows: [], count: section.rows.length }
  })
}

export function toPriceRow(product: Product): PriceRow {
  const rail = primaryRailPrice(product)
  const price = rail?.price ?? product.price
  const specs = product.specs ?? []
  const rawUnit = plainText(specs.find(s => /единица/i.test(s.label))?.value).replace(/[;.]$/, '')
  const unit = rail?.unit ?? (rawUnit.includes(' или ') ? '' :
    rawUnit === 'комплект на стык' ? 'за комплект на стык' : priceUnitLabel(specs))
  const standard = plainText(product.gost) || plainText(specs.find(s => /^(ГОСТ|ТУ|Стандарт|Нормативный документ)$/i.test(s.label.trim()))?.value)
  return {
    id: product.id, sku: product.sku, title: plainText(product.title), url: productPath(product),
    mass: catalogMass(product), standard, stock: product.stock > 0, used: product.condition === 'used',
    price: price != null && price > 0 ? price : null, from: Boolean(rail),
    unit: unit || (rawUnit ? rawUnit + ' (уточнить)' : 'уточните единицу'),
  }
}

type Category = { slug: string; name: string }

export async function collectPrices(categories: Category[], get: (page: number) => Promise<PaginatedResponse<Product>>) {
  const { items, pagination } = await get(1)
  const { totalPages, total } = pagination
  if (!Number.isSafeInteger(totalPages) || totalPages < 0 || !Array.isArray(items)) throw Error('Нет данных прайса')
  const rows = [...items]
  // До трёх одновременных запросов. При сдвиге страниц нельзя выгружать неполный прайс.
  for (let page = 2; page <= totalPages; page += 3) {
    const pages = Array.from({ length: Math.min(3, totalPages - page + 1) }, (_, i) => page + i)
    const batch = await Promise.all(pages.map(get))
    for (const [i, response] of batch.entries()) {
      if (response.pagination.total !== total || response.pagination.page !== pages[i]) throw Error('Каталог изменился')
      rows.push(...response.items)
    }
  }
  if (rows.length !== total || new Set(rows.map(p => p.id)).size !== total) throw Error('Неполный прайс')
  const sections = new Map<string, PriceSection>()
  for (const { slug, name } of groupCategories(categories).flatMap(group => group.categories)) {
    sections.set(slug, { slug, name, rows: [] })
  }
  for (const product of rows) {
    const section = sections.get(product.categorySlug)
    if (!section) throw Error('Раздел каталога не найден')
    section.rows.push(toPriceRow(product))
  }
  return [...sections.values()].filter(s => s.rows.length)
}

export function priceKey(value: string) {
  return value.toLowerCase().replaceAll('ё', 'е').replace(/[xх×]/g, 'х').replaceAll('p', 'р')
    .replaceAll('m', 'м').replaceAll('t', 'т').replaceAll('k', 'к').replaceAll('r', 'р')
    .replace(/[^а-яa-z0-9]/g, '')
}

export function priceFilters(search: URLSearchParams) {
  const prices = search.get('cena')
  return {
    query: search.get('q') ?? '', section: search.get('razdel') ?? '',
    prices: prices === 'known' || prices === 'request' ? prices : '',
  }
}

export function selectPrices(sections: PriceSection[], filters: ReturnType<typeof priceFilters>) {
  const words = filters.query.split(/\s+/).map(priceKey).filter(Boolean)
  const matched = sections.map(section => ({
    ...section,
    rows: section.rows.filter(row => {
      if (filters.prices === 'known' && row.price == null) return false
      if (filters.prices === 'request' && row.price != null) return false
      if (!words.length) return true
      const key = [row.sku, row.title, row.standard, row.used ? 'б/у' : '', section.name].map(priceKey).join(' ')
      return words.every(word => key.includes(word))
    }),
  }))
  const shown = matched.filter(s => s.rows.length && (!filters.section || s.slug === filters.section))
  return { matched, shown, count: shown.reduce((sum, s) => sum + s.rows.length, 0) }
}
