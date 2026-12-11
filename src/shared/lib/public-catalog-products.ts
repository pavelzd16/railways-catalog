import type { GetProductsParams, Product } from '../../entities/product/model/types.ts'
import type { PaginatedResponse } from '../api/types.ts'
import { craneFastenerNativeSlug } from '../seo/crane-fastener-draft.ts'

export async function publicCatalogProducts(
  query: GetProductsParams,
  getProducts: (params: GetProductsParams) => Promise<PaginatedResponse<Product>>,
): Promise<PaginatedResponse<Product>> {
  if (query.category === craneFastenerNativeSlug) {
    const { craneReferenceResults } = await import('../../pages/catalog/model/crane-reference-products.ts')
    return craneReferenceResults(query)
  }
  const result = await getProducts(query)
  if (!query.category && query.search?.trim() && result.pagination.total === 0) {
    const { craneReferenceResults } = await import('../../pages/catalog/model/crane-reference-products.ts')
    return craneReferenceResults(query)
  }
  return result
}
