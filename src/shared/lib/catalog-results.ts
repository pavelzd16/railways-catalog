import type { GetProductsParams, Product } from '../../entities/product/model/types'
import type { PaginatedResponse } from '../api/types'

type GetProducts = (query: GetProductsParams) => Promise<PaginatedResponse<Product>>

export interface CatalogResults {
  response: PaginatedResponse<Product>
  otherSections?: 'found' | 'unavailable'
}

export async function loadCatalogResults(
  query: GetProductsParams,
  getProducts: GetProducts,
): Promise<CatalogResults> {
  const response = await getProducts(query)
  if (Object.keys(query.attributes ?? {}).some(k => k.startsWith('pick-')) || response.pagination.total !== 0 || !query.category || !query.search?.trim()) {
    return { response }
  }

  try {
    const matches = await searchOtherSections(query, response.pagination, getProducts)
    if (matches.pagination.total > 0) {
      return { response: matches, otherSections: 'found' }
    }
    return { response }
  } catch {
    return { response, otherSections: 'unavailable' }
  }
}

async function searchOtherSections(
  query: GetProductsParams,
  { page, limit }: PaginatedResponse<Product>['pagination'],
  getProducts: GetProducts,
): Promise<PaginatedResponse<Product>> {
  const outsideSection = (product: Product) =>
    product.categorySlug !== query.category ||
    (!!query.subcategory && product.subcategorySlug !== query.subcategory)
  const unscoped = { ...query, category: undefined, subcategory: undefined, attributes: undefined }

  // При тех же фильтрах пустая выдача раздела означает, что все совпадения уже вне него.
  if (!Object.keys(query.attributes ?? {}).length) {
    const matches = await getProducts(unscoped)
    if (matches.items.every(outsideSection)) return matches
  }

  // После снятия фильтров раздела исключаем его товары до разбивки на страницы.
  const batch = { ...unscoped, page: 1, limit: 100 }
  const first = await getProducts(batch)
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.pagination.totalPages - 1) }, (_, index) =>
      getProducts({ ...batch, page: index + 2 }),
    ),
  )
  const products = [first, ...rest].flatMap(({ items }) => items.filter(outsideSection))
  const total = products.length
  const totalPages = Math.ceil(total / limit)
  const offset = (page - 1) * limit
  return {
    items: products.slice(offset, offset + limit),
    pagination: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPreviousPage: page > 1 },
  }
}
