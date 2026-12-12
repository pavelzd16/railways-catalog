import type { Category } from '@/entities/category/model/types'
import { collectPrices } from '@/pages/price-list/model'
import { fetchFromApi } from './api-fetch'
import { apiOrigins } from './server-config'

async function read(path: string) {
  const response = await fetchFromApi(apiOrigins, '/api/' + path, 8000)
  if (!response.ok) throw Error('Каталог недоступен')
  return response.json()
}

async function load() {
  const categories: Category[] = (await read('product-category?limit=100')).items
  const sections = await collectPrices(categories, page => read('product?limit=100&page=' + page + '&sort=name'))
  return { categories, sections }
}

// Одна загрузка на все одновременные открытия. Ошибки и неполные данные не кешируем.
let pending: ReturnType<typeof load> | undefined
let expires = 0

export function getPriceList() {
  if (!pending || Date.now() >= expires) {
    expires = Infinity
    pending = load().then(result => {
      expires = Date.now() + 60_000
      return result
    }).catch(error => {
      pending = undefined
      throw error
    })
  }
  return pending
}
