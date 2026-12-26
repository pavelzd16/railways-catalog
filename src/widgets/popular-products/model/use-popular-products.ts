import { useState, useEffect } from 'react'
import { productApi, type Product } from '@/entities/product'
import { usePageData } from '@/shared/seo/page-context'

export function usePopularProducts(category: string) {
  const { popular } = usePageData()
  const initial = category === 'zheleznodorozhnye-relsy' ? popular : undefined
  const [result, setResult] = useState<{
    category: string
    products: Product[]
    error: boolean
  } | null>(null)
  useEffect(() => {
    if (initial) return
    let cancelled = false
    productApi
      .getAll({ category, limit: 8, sort: 'popular' })
      .then((response) => {
        if (!cancelled)
          setResult({ category, products: response.items, error: false })
      })
      .catch(() => {
        if (!cancelled) setResult({ category, products: [], error: true })
      })
    return () => {
      cancelled = true
    }
  }, [category, initial])
  const currentResult = initial ? { products: initial, error: false } : result?.category === category ? result : null
  return {
    products: currentResult?.products ?? [],
    loading: !currentResult,
    error: currentResult?.error ?? false,
  }
}
