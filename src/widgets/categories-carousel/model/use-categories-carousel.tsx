import { useCategories } from '@/entities/category/model/hooks/useCategories'

export function useCategoriesCarousel() {
  const { categories, isLoading } = useCategories()
  return { categories, loading: isLoading }
}
