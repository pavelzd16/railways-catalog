import type { PageContextServer } from 'vike/types'
import { redirect, render } from 'vike/abort'
import { apiOrigins, siteUrl } from '@/renderer/server-config'
import { fetchFromApi } from '@/renderer/api-fetch'
import { getPriceList } from '@/renderer/price-list'
import { previewPrices } from '@/pages/price-list/model'
import { articlesPage, articleSlugRedirect, catalogSelection, detailRoute, isKnownPath, isUnknownCatalogSelection, legacyCatalogRedirect, normativRedirect, productPath, rendersOnServer, type PageData } from '@/shared/seo/route-data'
import { movedProductSlug } from '@/shared/seo/product-slug-moves'
import { catalogQuery, productQueryString } from '@/shared/lib/catalog-query'
import { loadCatalogResults } from '@/shared/lib/catalog-results'
import { catalogCategoryOrder } from '@/shared/lib/category-groups'
import { normalizeR65Offer, R65_PATH } from '@/shared/lib/r65-offers'
import { loadR65Offers } from '@/pages/catalog/model/r65-selection'
import { resolveMassConflict } from '@/shared/lib/catalog-mass'
import { craneFastenerNativePath } from '@/shared/seo/crane-fastener-draft'
import { withCraneReferenceCategory } from '@/shared/lib/crane-reference-category'
import { publicCatalogProducts } from '@/shared/lib/public-catalog-products'
import { kr70Path, relatedSupplies } from '@/pages/catalog/model/kr70'
import { localService } from '@/entities/service/model/guide'

// Only two fixed public queries. Never retain failed responses or user-specific filters.
function cachedList<T>(path: string, ttl: number) {
  let pending: Promise<T[] | undefined> | undefined
  let expires = 0
  return () => {
    if (!pending || Date.now() >= expires) {
      expires = Infinity
      pending = fetchFromApi(apiOrigins, path, 3000)
        .then(async response => {
          const value = response.ok ? await response.json() : null
          return Array.isArray(value?.items) && value.items.length ? value.items as T[] : undefined
        })
        .catch(() => undefined)
        .then(items => {
          expires = items ? Date.now() + ttl : 0
          return items
        })
    }
    return pending
  }
}

const menu = cachedList<NonNullable<PageData['categories']>[number]>('/api/product-category?limit=100', 60_000)
const popularRails = cachedList<NonNullable<PageData['popular']>[number]>(
  '/api/product?' + productQueryString({ category: 'zheleznodorozhnye-relsy', limit: 8, sort: 'popular' }), 30_000,
)

export async function data(pageContext: PageContextServer): Promise<PageData> {
  const url = new URL(pageContext.urlOriginal, siteUrl)
  const pathname = url.pathname.replace(/\/$/, '') || '/'
  if (pathname !== url.pathname) throw redirect(pathname + url.search, 301)
  const legacy = legacyCatalogRedirect(pathname, url.searchParams)
  if (legacy) throw redirect(legacy, 301)
  const normativCase = normativRedirect(pathname)
  if (normativCase) throw redirect(normativCase + url.search, 301)
  const catalog = catalogSelection(pathname)
  const route = detailRoute(pathname)
  const articleRedirect = articleSlugRedirect(route)
  if (articleRedirect) throw redirect(articleRedirect + url.search, 301)
  const result: PageData = { url: pathname + url.search, siteUrl, status: isKnownPath(pathname) ? 200 : 404, ssr: rendersOnServer(pathname) }
  const categories = result.ssr && pathname !== '/prays'
    ? menu().then(items => items && withCraneReferenceCategory(items))
    : Promise.resolve(undefined)
  const popular = pathname === '/' ? popularRails() : undefined
  const examples = pathname === kr70Path
    ? fetchFromApi(apiOrigins, '/api/supplies', 2000)
      .then(async response => {
        const list = response.ok ? await response.json() : null
        return Array.isArray(list) ? relatedSupplies(list) : undefined
      }).catch(() => undefined)
    : undefined
  const desktopCatalog = !!catalog &&
    !/Android|iPhone|iPad|iPod|Mobile/i.test(pageContext.headers?.['user-agent'] ?? '')
  if (desktopCatalog) result.desktopCatalog = true
  const catalogProducts = catalog
    ? (async () => {
        const categoryOrder = desktopCatalog && !catalog.categorySlug ? '' : undefined
        const query = catalogQuery(url.searchParams, catalog.categorySlug, catalog.subcategorySlug, categoryOrder)
        if (query.sort === 'category') {
          query.categoryOrder = catalogCategoryOrder((await categories) ?? []) || undefined
        }
        const key = productQueryString(query)
        const results = await loadCatalogResults(query, params => publicCatalogProducts(params, async (params) => {
          const response = await fetchFromApi(apiOrigins, `/api/product?${productQueryString(params)}`, 8000)
          if (!response.ok) throw new Error('Не удалось получить товары')
          const value = await response.json()
          if (!value || !Array.isArray(value.items) || !value.pagination) {
            throw new Error('Некорректный ответ каталога')
          }
          return value
        }))
        return { key, ...results }
      })().catch(() => null)
    : Promise.resolve(null)
  const service = route?.kind === 'service' && localService(route.slug)
  if (service) {
    result.service = service
  } else if (route?.kind === 'product' && pathname.startsWith(craneFastenerNativePath + '/')) {
    const { findCraneReferenceProduct } = await import('@/pages/catalog/model/crane-reference-products')
    result.product = findCraneReferenceProduct(route.slug)
    if (!result.product) result.status = 404
  } else if (route) {
    try {
      let response = await fetchFromApi(apiOrigins, `/api/${route.kind}/${encodeURIComponent(route.slug)}`, 8000)
      const moved = route.kind === 'product' && response.status === 404 ? movedProductSlug(route.slug) : undefined
      if (moved) response = await fetchFromApi(apiOrigins, `/api/product/${encodeURIComponent(moved)}`, 8000)
      if (response.status === 404) result.status = 404
      else if (!response.ok) result.status = 503
      else {
        const value = await response.json()
        if (route.kind === 'product') result.product = resolveMassConflict(normalizeR65Offer(value))
        else if (route.kind === 'service') result.service = value
        else if (route.kind === 'normativ') result.normativ = value
        else result.article = value
      }
    } catch { result.status = 503 }
  }
  if (pathname === '/postavki') {
    try {
      const response = await fetchFromApi(apiOrigins, '/api/supplies', 8000)
      const list = response.ok ? await response.json() : null
      if (Array.isArray(list)) result.supplies = list
      else result.status = 503
    } catch { result.status = 503 }
  }
  // Список статей: нет ответа сервера — 503, страница за концом списка — 404 (мусор в ?page= даёт первую).
  if (pathname === '/stati') {
    const page = articlesPage(url.searchParams)
    try {
      const response = await fetchFromApi(apiOrigins, `/api/article?page=${page}&limit=12`, 8000)
      const value = response.ok ? await response.json() : null
      if (!value || !Array.isArray(value.items) || !value.pagination) result.status = 503
      else if (page > 1 && page > value.pagination.totalPages) result.status = 404
      else result.articles = value
    } catch { result.status = 503 }
  }
  // Справочник документов: нет ответа сервера — 503; пустой справочник — обычная страница с текстом «скоро появятся».
  if (pathname === '/normativ') {
    try {
      const response = await fetchFromApi(apiOrigins, '/api/normativ', 8000)
      const value = response.ok ? await response.json() : null
      if (!value || !Array.isArray(value.items)) result.status = 503
      else result.normativList = value.items
    } catch { result.status = 503 }
  }
  result.categories = await categories
  if (examples) result.supplies = await examples
  if (popular) result.popular = await popular
  if (pathname === R65_PATH) {
    try {
      result.r65Offers = await loadR65Offers(async params => {
        const response = await fetchFromApi(apiOrigins, '/api/product?' + productQueryString(params), 8000)
        if (!response.ok) throw new Error('Не удалось получить исполнения Р65')
        return response.json()
      })
    } catch { result.status = 503 }
  }
  if (pathname === '/prays') {
    try {
      const { categories, sections } = await getPriceList()
      result.categories = withCraneReferenceCategory(categories)
      result.priceList = previewPrices(sections)
    } catch { result.status = 503 }
  }
  if (catalog && !result.categories) result.status = 503
  if (catalog && result.categories && isUnknownCatalogSelection(catalog, result.categories)) result.status = 404
  if (catalog && result.status === 200) {
    const loaded = await catalogProducts
    if (!loaded) result.status = 503
    else if (loaded.response.pagination.page > 1 && loaded.response.pagination.page > loaded.response.pagination.totalPages) result.status = 404
    else result.catalog = loaded
  }
  if (result.product) {
    const canonical = productPath(result.product)
    if (pathname !== canonical) throw redirect(canonical + url.search, 301)
  }
  if (result.service) {
    const canonical = `/services/${encodeURIComponent(result.service.slug)}`
    if (pathname !== canonical) throw redirect(canonical + url.search, 301)
  }
  if (result.article) {
    const canonical = `/stati/${encodeURIComponent(result.article.slug)}`
    if (pathname !== canonical) throw redirect(canonical + url.search, 301)
  }
  if (result.normativ) {
    const canonical = `/normativ/${encodeURIComponent(result.normativ.slug)}`
    if (pathname !== canonical) throw redirect(canonical + url.search, 301)
  }
  if (result.status >= 400) throw render(result.status === 404 ? 404 : 503, result)
  return result
}
