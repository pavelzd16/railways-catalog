import type { Category } from '../../entities/category/model/types.ts'
import category from '../../pages/catalog/model/crane-reference-category.json' with { type: 'json' }
import { craneFastenerCategorySlug } from '../seo/crane-fastener-draft.ts'

export function withCraneReferenceCategory(categories: Category[]): Category[] {
  if (categories.some(item => item.slug === category.slug)) return categories
  const parentIndex = categories.findIndex(item => item.slug === craneFastenerCategorySlug)
  const result = [...categories]
  result.splice(parentIndex < 0 ? result.length : parentIndex + 1, 0, category)
  return result
}
