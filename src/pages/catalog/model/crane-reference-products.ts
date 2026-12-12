import type { ProductDetailed } from '../../../entities/product/api/product.api.ts'
import type { GetProductsParams } from '../../../entities/product/model/types.ts'
import category from './crane-reference-category.json' with { type: 'json' }
import productsJson from './crane-reference-products.json' with { type: 'json' }
import { searchKey } from './crane-fastener-markings.ts'
import { fastenerMass } from './crane-reference-mass.ts'

const products: ProductDetailed[] = productsJson.map(product => {
  const mass = product.specs.some(spec => spec.id === 'weight') ? undefined : fastenerMass(product.slug)
  return {
    ...product,
    specs: mass ? [...product.specs, mass] : product.specs,
    condition: 'new',
    category: { ...product.category, description: category.description, image: category.image },
  }
})
const bySlug = new Map(products.map(product => [product.slug, product]))
const byName = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' }).compare
const inNameOrder = [...products].sort((a, b) => byName(a.title, b.title))
const searchFields = new Map(products.map(product => [
  product.id,
  [product.title, product.sku, product.descriptionTags ?? '', ...product.specs?.filter(spec => spec.id === 'brand').map(spec => `${spec.value} ${product.sku}`) ?? []].map(searchKey),
]))

export function findCraneReferenceProduct(slug: string): ProductDetailed | undefined {
  return bySlug.get(slug)
}

export function craneReferenceResults(query: GetProductsParams) {
  const key = searchKey(query.search ?? '')
  const matches = inNameOrder.filter(product =>
    (!query.subcategory || product.subcategorySlug === query.subcategory) &&
    (!key || searchFields.get(product.id)?.some(field => field.includes(key))) &&
    !query.gost && !query.stock && (!query.condition || query.condition === 'all') &&
    query.priceMin === undefined && query.priceMax === undefined &&
    Object.entries(query.attributes ?? {}).every(([id, value]) => product.specs?.some(spec => spec.id === id && String(spec.value) === value)),
  )
  const page = Math.max(1, query.page ?? 1)
  const limit = Math.max(1, Math.min(100, query.limit ?? 20))
  const total = matches.length
  const totalPages = Math.ceil(total / limit)
  return {
    items: matches.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPreviousPage: page > 1 },
  }
}
