import { useCategories } from '@/entities/category/model/hooks/useCategories'

export function useCatalogMegaMenu() {
  const { categories, isLoading, error } = useCategories()
  return { categories, loading: isLoading, error }
}
