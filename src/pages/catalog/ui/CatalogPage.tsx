import { useState } from 'react'
import { categoryComparison } from '@/entities/drawings/library'
import { R65_OFFERS, R65_PATH } from '@/shared/lib/r65-offers'
import { FiColumns, FiList } from 'react-icons/fi'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { useCatalog } from '../model/use-catalog'
import { catalogPath } from '@/shared/seo/route-data'
import {
  ProductFilter,
  type FilterState,
} from '@/features/product-filter/ProductFilter'
import type { SortOption } from '@/entities/product/model/types'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { Comparison } from '@/widgets/catalog-list/Compare'
import { CatalogList } from '@/widgets/catalog-list/CatalogList'
import { CatalogCategories } from '@/widgets/catalog-categories/CatalogCategories'
import { Layout } from '@/widgets/Layout'
import { Pagination } from '@/shared/ui/Pagination'
import { Kr70Details } from './Kr70Details'
import { UsedRailCalculator } from './UsedRailCalculator'
import { kr70Path } from '../model/kr70'
import { CatalogToolbar } from './CatalogToolbar'
import { FastenerSelectionTables } from './FastenerSelectionTables'
import { ContentSearchResults } from './ContentSearchResults'
import { categoryTexts } from '@/shared/seo/category-texts'
import { craneFastenerCategorySlug, craneFastenerNativePath, craneFastenerNativeSlug, craneFastenerTitle } from '@/shared/seo/crane-fastener-draft'
import {
  CategoryArticle,
  CategoryIntro,
} from '@/widgets/category-text/CategoryText'

export function CatalogPage() {
  const [expandedSection,expandSection]=useState('')
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const { categorySlug: category = '', subcategorySlug } = useParams()
  const referenceOnly = category === craneFastenerNativeSlug
  const {
    products,
    categories,
    currentCategory,
    currentSubcategory,
    desktop,
    desktopAllMaterials,
    filterValue,
    pagination,
    otherSections,
    loading,
    error,
    handleFilterChange,
    handlePageChange,
  } = useCatalog()
  const kr70 = pathname === kr70Path
  const usedRails = pathname === '/catalog/starogodnye-materialy-vsp/starogodnye-relsy'
  const compact = kr70 && pagination.total <= 2 && !loading && !error &&
    !Array.from(params.keys()).some(key => /^(search|gost|priceMin|priceMax|condition|stock|limit|attribute_)/.test(key))
  const siteSearch = category ? '' : filterValue.search.trim()
  const crumbs = [
    { label: 'Главная', href: '/' },
    { label: 'Каталог', href: currentCategory ? '/catalog' : undefined },
    ...(currentCategory
      ? [
          {
            label: currentCategory.name,
            href: currentSubcategory
              ? catalogPath(currentCategory.slug)
              : undefined,
          },
        ]
      : []),
    ...(currentSubcategory
      ? [{ label: currentSubcategory.name, href: undefined }]
      : []),
  ]
  const scopeName = currentCategory
    ? [currentCategory.name, currentSubcategory?.name]
        .filter(Boolean)
        .join(' → ')
    : ''
  const scope = scopeName
    ? `Поиск в разделе «${scopeName}»`
    : category
      ? undefined
      : 'Поиск по всем материалам'
  const showingOtherSections = otherSections === 'found'
  const emptyInSection = !Object.keys(filterValue.attributes).some(k=>k.startsWith('pick-')) && !!category && !!filterValue.search.trim() &&
    (showingOtherSections || pagination.total === 0)
  const shown =
    !loading && !showingOtherSections && pagination.total > 0
      ? `Показано ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(pagination.page * pagination.limit, pagination.total)} из ${pagination.total}`
      : ''
  const info =
    [scope, shown].filter(Boolean).join(' · ') ||
    'Материалы верхнего строения пути'
  const summary = filterValue.search
    ? `«${filterValue.search}» · ${info}`
    : `Название, артикул… · ${info}`
  // Текст раздела — только на первой странице: на 2-й и дальше он повторял бы первую.
  const sectionPath = catalogPath(category, subcategorySlug)
  const text = categoryTexts[sectionPath]
  const pageText = pagination.page <= 1 ? text : undefined
  const comparison = categoryComparison(category, subcategorySlug)
  const foundCount = showingOtherSections
    ? `Найдено в других разделах: ${pagination.total}`
    : siteSearch
      ? `Найдено товаров: ${pagination.total}`
      : `Найдено позиций: ${pagination.total}`
  return (
    <Layout>
      <div className="container mx-auto px-4 py-4 md:px-6 md:py-10 lg:pl-15 xl:pr-8">
        <Breadcrumbs items={crumbs} />
        <div className="mb-3 md:mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="page-title max-md:text-2xl! min-w-0 wrap-break-word">
              {text?.h1 ??
                currentSubcategory?.name ??
                currentCategory?.name ??
                (siteSearch ? `Результаты поиска «${siteSearch}»` : 'Каталог материалов')}
            </h1>
            {!referenceOnly && (
              <Link className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 font-bold text-primary hover:border-primary"
                to={category ? '/prays?razdel=' + encodeURIComponent(category) : '/prays'}>
                <FiList aria-hidden />Прайс-лист
              </Link>
            )}
          </div>
          {pageText && <>
            <button type="button" className="mt-1 min-h-9 text-sm font-semibold text-primary md:hidden" aria-controls="section-intro"
              aria-expanded={expandedSection===pathname} onClick={()=>expandSection(expandedSection===pathname?'':pathname)}>
              {expandedSection===pathname?'Скрыть описание ↑':'О разделе ↓'}
            </button>
            <div id="section-intro" className={expandedSection===pathname?'':'hidden md:block'}><CategoryIntro text={pageText} /></div>
          </>}
          {(R65_OFFERS.some(item => item.subcategorySlug === subcategorySlug) || /^(?:рельсы?\s+)?[рp]\s*-?\s*65$/i.test(siteSearch)) && (
            <Link to={R65_PATH} className="mt-4 mr-3 inline-flex items-center rounded-lg border border-border px-4 py-2.5 font-bold text-primary hover:border-primary">
              Все варианты Р65 и расчёт партии →
            </Link>
          )}
          {comparison && <Link className="max-md:mt-1 max-md:border-0 max-md:px-0 max-md:text-sm mt-4 inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 font-bold text-primary hover:border-primary"
            to={comparison}><FiColumns aria-hidden />Сравнить размеры профилей</Link>}
          {category === craneFastenerCategorySlug && !subcategorySlug && pagination.page <= 1 && !filterValue.search && (
            <Link to={craneFastenerNativePath} className="mt-4 inline-block rounded-md border border-border px-4 py-3 font-semibold text-primary hover:border-primary">
              {craneFastenerTitle} →
            </Link>
          )}
          {referenceOnly && (
            <div className="mt-3 space-y-3">
              <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
                Справочник ПроРельса. Здесь можно сверить маркировку, найти позиции по профилю рельса и отправить запрос на подбор.
              </p>
              {!subcategorySlug && (
                <a href="#rail-tables" className="inline-flex min-h-10 items-center text-sm font-semibold text-primary underline underline-offset-2">
                  Перейти к подбору по профилю ↓
                </a>
              )}
            </div>
          )}
          <p className="mt-1 text-sm text-muted-foreground md:mt-3 md:text-base" role="status">
            {loading
              ? 'Загрузка товаров…'
              : error
                ? 'Не удалось получить товары'
                : foundCount}
          </p>
        </div>
        <div className="grid items-start gap-2 md:gap-6 lg:grid-cols-[252px_minmax(0,1fr)]">
          <CatalogCategories compact={kr70} categories={categories} expandGroupsByDefault={desktop} />
          <div className="min-w-0">
            {siteSearch && <ContentSearchResults query={siteSearch} />}
            {usedRails && !showingOtherSections && !loading && !error && <UsedRailCalculator products={products} />}
            {!compact && <CatalogToolbar summary={summary}>
              {(afterApply) => {
                const applyFilters = (next: FilterState) => {
                  afterApply()
                  handleFilterChange(next)
                }
                return (
                  <>
                    <ProductFilter
                      key={JSON.stringify([
                        category,
                        currentSubcategory?.slug,
                        filterValue,
                      ])}
                      value={filterValue}
                      onFilterChange={applyFilters}
                      referenceOnly={referenceOnly}
                      filters={
                        currentSubcategory?.filters ?? currentCategory?.filters
                      }
                    />
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <p className="hidden min-w-0 text-[13px] text-muted-foreground md:block">
                        {info}
                      </p>
                      <label className="flex min-w-0 items-center gap-2 text-sm">
                        <span>Сортировка</span>
                        <select
                          aria-label="Сортировка"
                          value={filterValue.sort}
                          onChange={(e) =>
                            applyFilters({
                              ...filterValue,
                              sort: e.target.value as SortOption,
                            })
                          }
                          className="min-h-11 min-w-0 max-w-full rounded-md border border-border bg-white px-2 text-sm md:min-h-8"
                        >
                          {desktopAllMaterials && <option value="category">По порядку разделов</option>}
                          <option value="name">По названию</option>
                        {!referenceOnly && (
                          <>
                            <option value="popular">По популярности</option>
                            <option value="newest">Сначала новые</option>
                            <option value="price-asc">Сначала дешевле</option>
                            <option value="price-desc">Сначала дороже</option>
                          </>
                        )}
                        </select>
                      </label>
                    </div>
                  </>
                )
              }}
            </CatalogToolbar>}
            <Comparison/>
            <div aria-busy={loading}>
              {loading ? (
                <div
                  role="status"
                  className="divide-y divide-border border-y border-border"
                >
                  {Array.from({ length: 6 }, (_, i) => (
                    <div
                      key={i}
                      className="flex h-28 animate-pulse items-center gap-4 px-3"
                    >
                      <div className="h-16 w-16 shrink-0 rounded-md bg-muted" />
                      <div className="h-5 w-1/2 rounded bg-muted" />
                    </div>
                  ))}
                  <span className="sr-only">Загрузка товаров</span>
                </div>
              ) : error ? (
                <p
                  role="alert"
                  className="rounded-lg border border-border p-6 text-destructive"
                >
                  {error}. Обновите страницу или измените фильтры.
                </p>
              ) : (
                <>
                  {emptyInSection && (
                    <div className="rounded-lg border border-border bg-muted px-4 py-8 text-center sm:px-6 sm:py-10">
                      <h2 className="text-2xl font-bold sm:text-3xl">
                        В данном разделе товара не найдено
                      </h2>
                      {showingOtherSections ? (
                        <h3 className="mt-3 text-lg font-semibold sm:text-xl">
                          Похожие товары в других разделах
                        </h3>
                      ) : (
                        <p className="mt-3 text-muted-foreground">
                          {otherSections === 'unavailable'
                            ? 'Не удалось проверить другие разделы. Обновите страницу.'
                            : 'В других разделах тоже ничего не найдено. Измените запрос или сбросьте фильтры.'}
                        </p>
                      )}
                    </div>
                  )}
                  {showingOtherSections && <hr className="my-4 h-2 rounded-full border-0 bg-border" />}
                  {(!emptyInSection || showingOtherSections) && <CatalogList products={products} referenceOnly={referenceOnly && !showingOtherSections} />}
                </>
              )}
            </div>
            {kr70 && !showingOtherSections && !loading && !error && products.length > 0 && <Kr70Details products={products} />}
            {!loading && pagination.totalPages > 1 && (
              <div className="mt-8">
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={handlePageChange}
                  pageHref={(page) => { const next = new URLSearchParams(params); if (page === 1) next.delete('page'); else next.set('page', String(page)); return pathname + (next.size ? `?${next}` : '') }}
                />
              </div>
            )}
            {referenceOnly && !subcategorySlug && <FastenerSelectionTables />}
          </div>
        </div>
        {!text && currentCategory?.description && !currentSubcategory && (
          <section
            className="mt-12 max-w-4xl border-t border-border pt-8"
            aria-label={`О категории ${currentCategory.name}`}
          >
            <h2 className="mb-4 text-2xl font-bold">
              {currentCategory.name}: подбор материалов
            </h2>
            <p className="whitespace-pre-line leading-relaxed text-muted-foreground">
              {currentCategory.description}
            </p>
          </section>
        )}
        {pagination.page <= 1 && <CategoryArticle path={sectionPath} />}
      </div>
    </Layout>
  )
}
