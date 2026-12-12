import { useState, useEffect } from 'react'
import { productApi, type ProductDetailed } from '@/entities/product/api/product.api'
import { productLinks } from './products'

// Фотография, единица отпуска и цена должны принадлежать выбранному артикулу.
export function useProduct(sku?: string) {
  const [data, setData] = useState<ProductDetailed | null>(null)
  useEffect(() => {
    let live = true
    const slug = sku && productLinks[sku]?.split('/').pop()
    if (slug)
      productApi
        .getBySlug(slug)
        .then((p) => {
          if (live) setData(p?.sku === 'TM-' + sku ? p : null)
        })
        .catch(() => {
          if (live) setData(null)
        })
    return () => {
      live = false
    }
  }, [sku])
  return sku && data?.sku === 'TM-' + sku ? data : null
}
