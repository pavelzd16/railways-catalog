import { useEffect, useState } from 'react'
import { baseApi, type PaginatedResponse } from '@/shared/api'
import type { Product } from '@/entities/product/model/types'
import { priceRow, skuFor } from '../model/smeta.ts'
import type { Stroka, VvodPuti } from '../model/raschet.ts'

// Одна выборка на артикул за время работы с ведомостью. При изменении метража меняются только суммы.
export function usePrices(v: VvodPuti, rows: Stroka[]) {
  const [cache, setCache] = useState(() => new Map<string, Product | null>())
  const [failed, setFailed] = useState('')
  const keys = rows.map(row => skuFor(v, row)).filter(Boolean).join(',')
  useEffect(() => {
    if (failed === keys) return
    const queue = keys.split(',').filter(sku => sku && !cache.has(sku))
    if (!queue.length) return
    let cancelled = false
    const controller = new AbortController()
    const next = new Map(cache)
    let error = false
    const worker = async () => {
      while (queue.length && !controller.signal.aborted) {
        const sku = queue.shift()!
        try {
          const result = await baseApi.get<PaginatedResponse<Product>>('/product', {
            params: { search: sku, limit: 5 }, signal: controller.signal, timeout: 5000,
          })
          next.set(sku, result.data.items.find(item => item.sku === sku) ?? null)
        } catch {
          error = true
        }
      }
    }
    const timer = setTimeout(async () => {
      const deadline = setTimeout(() => controller.abort(), 8000)
      await Promise.all([worker(), worker(), worker()])
      clearTimeout(deadline)
      if (!cancelled) {
        setCache(next)
        setFailed(error || queue.length ? keys : '')
      }
    }, 120)
    return () => { cancelled = true; controller.abort(); clearTimeout(timer) }
  }, [keys, failed, cache])

  const available = !keys || keys.split(',').every(sku => cache.has(sku))
  return {
    items: rows.map(row => priceRow(v, row, cache.get(skuFor(v, row) ?? '') ?? undefined)),
    loading: !available && failed !== keys,
    error: !available && failed === keys,
    refresh: () => setFailed(''),
  }
}
