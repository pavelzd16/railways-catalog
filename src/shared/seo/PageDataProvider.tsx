import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router'
import { categoryApi } from '@/entities/category/api/category.api'
import { productApi } from '@/entities/product/api/product.api'
import { serviceApi } from '@/entities/service/api/service.api'
import { localService } from '@/entities/service/model/guide'
import { articleApi } from '@/entities/article/api/article.api'
import { normativApi } from '@/entities/normativ/api/normativ.api'
import { detailRoute, productPath, type PageData } from './route-data'
import { movedProductSlug } from './product-slug-moves'
import { getMetadata } from './metadata'
import { applyMetadata } from './apply-metadata'
import type { MetaPair } from './meta-traer'
import { PageDataContext, CategoriesContext } from './page-context'
import { normalizeR65Offer } from '@/shared/lib/r65-offers'
import { resolveMassConflict } from '@/shared/lib/catalog-mass'
import { craneFastenerNativePath } from './crane-fastener-draft'

export function PageDataProvider({ initial, children }: { initial: PageData; children: ReactNode }) {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const navigationType = useNavigationType()
  const previousPath = useRef(pathname)
  useEffect(() => {
    if (previousPath.current !== pathname && navigationType !== 'POP' && !window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    previousPath.current = pathname
  }, [pathname, navigationType])
  const url = pathname + search
  const [loaded, setLoaded] = useState(initial)
  const [categories, setCategories] = useState(initial.categories ?? [])
  const [categoriesLoading, setCategoriesLoading] = useState(!initial.categories)
  const [categoriesError, setCategoriesError] = useState<string | null>(null)
  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true)
    try { setCategories(await categoryApi.getCatalog()); setCategoriesError(null) }
    catch { setCategoriesError('Не удалось загрузить категории') }
    finally { setCategoriesLoading(false) }
  }, [])
  useEffect(() => {
    if (initial.categories) return
    let cancelled = false
    categoryApi.getCatalog().then(items => { if (!cancelled) setCategories(items) }).catch(() => { if (!cancelled) setCategoriesError('Не удалось загрузить категории') }).finally(() => { if (!cancelled) setCategoriesLoading(false) })
    return () => { cancelled = true }
  }, [initial.categories])
  const data = useMemo<PageData>(() => ({ ...(loaded.url === url ? loaded : { url, siteUrl: initial.siteUrl, status: detailRoute(pathname) ? 0 : 200, ssr: false }), categories }), [loaded, url, pathname, initial.siteUrl, categories])

  useEffect(() => {
    if (loaded.url === url) return
    const route = detailRoute(pathname)
    if (!route) return
    let cancelled = false
    const moved = route.kind === 'product' ? movedProductSlug(route.slug) : undefined
    const request = route.kind === 'product' && pathname.startsWith(craneFastenerNativePath + '/')
      ? import('@/pages/catalog/model/crane-reference-products').then(({ findCraneReferenceProduct }) => {
          const product = findCraneReferenceProduct(route.slug)
          if (!product) throw Object.assign(new Error('Товар не найден'), { response: { status: 404 } })
          return product
        })
      : route.kind === 'product'
      ? productApi.getBySlug(route.slug).catch((error) => { if (moved && error?.response?.status === 404) return productApi.getBySlug(moved); throw error })
      : route.kind === 'service' ? Promise.resolve(localService(route.slug) ?? serviceApi.getBySlug(route.slug))
      : route.kind === 'normativ' ? normativApi.getBySlug(route.slug) : articleApi.getBySlug(route.slug)
    request.then((value) => {
      if (cancelled) return
      const detailValue = route.kind === 'product' ? resolveMassConflict(normalizeR65Offer(value as NonNullable<PageData['product']>)) : value
      const next = { url, siteUrl: initial.siteUrl, ssr: false, status: 200, [route.kind]: detailValue }
      setLoaded(next)
      const canonical = route.kind === 'product' ? productPath(value as NonNullable<PageData['product']>) : `/${route.kind === 'service' ? 'services' : route.kind === 'normativ' ? 'normativ' : 'stati'}/${encodeURIComponent(value.slug)}`
      if (pathname !== canonical) navigate(canonical + search, { replace: true })
    }).catch((error) => {
      if (!cancelled) setLoaded({ url, siteUrl: initial.siteUrl, ssr: false, status: error?.response?.status === 404 ? 404 : 503 })
    })
    return () => { cancelled = true }
  }, [url, pathname, search, loaded.url, initial.siteUrl, navigate])

  // Мета товаров — 250 КБ текста: в общий бандл не кладём, догружаем при первом заходе на карточку товара.
  const [productMeta, setProductMeta] = useState<Record<string, MetaPair> | null>(null)
  const onProduct = detailRoute(pathname)?.kind === 'product'
  useEffect(() => {
    if (!onProduct || productMeta) return
    let cancelled = false
    import('./meta-tovary').then((module) => { if (!cancelled) setProductMeta(module.productMeta) }).catch(() => { if (!cancelled) setProductMeta({}) })
    return () => { cancelled = true }
  }, [onProduct, productMeta])
  // Пока она не пришла, <head> не трогаем (там уже теги от сервера): иначе мелькнёт запасной шаблон.
  useEffect(() => { if (!onProduct || productMeta) applyMetadata(getMetadata(url, data, productMeta ?? undefined)) }, [url, data, onProduct, productMeta])
  return <PageDataContext.Provider value={data}><CategoriesContext.Provider value={{ categories, isLoading: categoriesLoading, error: categoriesError, loadCategories }}>{children}</CategoriesContext.Provider></PageDataContext.Provider>
}
