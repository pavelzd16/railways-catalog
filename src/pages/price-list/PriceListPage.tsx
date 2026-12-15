import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation } from 'react-router'
import { FiArrowUpRight, FiDownload, FiFileText, FiPrinter, FiSearch, FiX } from 'react-icons/fi'
import { Layout } from '@/widgets/Layout'
import { usePageData } from '@/shared/seo/page-context'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { RequestFormModal } from '@/shared/ui/RequestFormModal'
import { formatPrice } from '@/shared/lib/catalog-helpers'
import { PHONE_FREE } from '@/shared/lib/phones'
import { catalogPath } from '@/shared/seo/route-data'
import { priceFilters, sectionCount, selectPrices, type PriceRow, type PriceSection } from './model'
import './price-list.css'

/**
 * Сервер отдаёт первые разделы целиком, остальные — только с числом позиций (previewPrices).
 * Полный прайс браузер забирает с /prays/positions, когда освободится, или сразу — по запросу.
 */
function usePrices() {
  const { priceList, status } = usePageData()
  const [sections, setSections] = useState(priceList)
  const [failed, setFailed] = useState(status >= 400)
  const [wanted, setWanted] = useState(false)
  const complete = !!sections && sections.every(section => section.count == null)
  useEffect(() => {
    if (complete || failed) return
    const controller = new AbortController()
    const load = () => fetch('/prays/positions', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw Error()
      const data = await response.json()
      if (!Array.isArray(data)) throw Error()
      setSections(data)
    }).catch(() => { if (!controller.signal.aborted) setFailed(true) })
    // Без первых разделов ждать нечего; с ними — догружаем, не мешая первой отрисовке.
    if (!sections || wanted) { load(); return () => controller.abort() }
    const idle = window.requestIdleCallback ? window.requestIdleCallback(load, { timeout: 2000 }) : window.setTimeout(load, 300)
    return () => {
      controller.abort()
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
    }
  }, [complete, failed, wanted, sections])
  return { sections, failed, complete, need: () => setWanted(true) }
}

function SectionBand({ section }: { section: PriceSection }) {
  return (
    <div className="pl-band">
      <h2>{section.name} <span>{sectionCount(section)}</span></h2>
      <Link to={catalogPath(section.slug)} aria-label={'В каталог — ' + section.name}>
        <span>В каталог</span><FiArrowUpRight aria-hidden />
      </Link>
    </div>
  )
}

/**
 * Таблица раздела появляется, когда раздел подходит к экрану: сотни строк сразу браузеру не нужны.
 * Родитель держит рубеж (reach): раздел у экрана открывает и все разделы над ним, так что при быстрой
 * прокрутке выше экрана не остаётся заглушек, а после сброса фильтров число строк не зависит от прокрутки.
 */
function LazySection({ section, index, open, failed, onNear, children }: {
  section: PriceSection; index: number; open: boolean; failed: boolean; onNear: (index: number) => void; children: ReactNode
}) {
  const box = useRef<HTMLElement>(null)
  const pending = section.count != null
  useEffect(() => {
    if (open || !box.current) return
    if (typeof IntersectionObserver === 'undefined') { onNear(index); return }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting || entry.boundingClientRect.bottom < 0)) onNear(index)
    }, { rootMargin: '800px 0px' })
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [open, index, onNear])
  if (open && !pending) return <>{children}</>
  return (
    <section className="pl-section" ref={box}>
      <SectionBand section={section} />
      <div className="pl-pending" style={{ minHeight: Math.min(sectionCount(section), 40) * 56 }}>
        {pending && <p role="status">{failed ? `${sectionCount(section)} позиций раздела не загрузились.` : `${sectionCount(section)} позиций раздела загружаются…`} Их также можно <Link to={catalogPath(section.slug)}>посмотреть в каталоге</Link>.</p>}
      </div>
    </section>
  )
}

const PriceTable = memo(function PriceTable({ section, request }: { section: PriceSection; request: (row: PriceRow) => void }) {
  return (
    <section className="pl-section">
      <SectionBand section={section} />
      <table aria-label={section.name}>
        <thead>
          <tr>
            <th scope="col">Материал</th><th scope="col">ГОСТ / ТУ</th>
            <th scope="col">Масса</th><th scope="col">Цена, ₽</th>
          </tr>
        </thead>
        <tbody>
          {section.rows.map(row => (
            <tr key={row.id}>
              <td className="pl-name">
                <Link to={row.url}>{row.title}</Link>
                <div><span>{row.sku}</span>{row.used && <span>Б/у</span>}
                  <span className={row.stock ? 'pl-available' : ''}>{row.stock ? 'В наличии' : 'Под заказ'}</span>
                </div>
              </td>
              <td className="pl-spec"><span>ГОСТ / ТУ</span>{row.standard || '—'}</td>
              <td className="pl-mass"><span>Масса</span>{row.mass}</td>
              <td className="pl-cost">
                <button type="button" onClick={() => request(row)} aria-haspopup="dialog">
                  {row.price == null ? 'По запросу' : <>
                    {row.from && 'от '}{formatPrice(row.price)} ₽
                    <small>{row.unit}</small>
                  </>}
                  <span className="sr-only"> — запросить предложение на {row.title}</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
})

const choices = [['', 'Все'], ['known', 'С ценой'], ['request', 'По запросу']]
const crumbs = [{ label: 'Главная', href: '/' }, { label: 'Каталог', href: '/catalog' }, { label: 'Прайс-лист' }]

export function PriceListPage() {
  const { key, search } = useLocation()
  return <PriceList key={key} initialSearch={search} />
}

function PriceList({ initialSearch }: { initialSearch: string }) {
  const { sections, failed, complete, need } = usePrices()
  // Разделы, пришедшие с сервера целиком, рисуются сразу — так же, как в HTML.
  const [eager] = useState(() => new Set(sections?.filter(s => s.count == null).map(s => s.slug)))
  const [printing, setPrinting] = useState(false)
  const [reach, setReach] = useState(-1)
  const near = useCallback((index: number) => setReach(current => Math.max(current, index)), [])
  const [filters, setFilters] = useState(() => priceFilters(new URLSearchParams(initialSearch)))
  const { matched, shown, count } = useMemo(() => selectPrices(sections ?? [], filters), [sections, filters])
  const [request, setRequest] = useState<PriceRow | 'all' | null>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const current = request === 'all' ? null : request
  const filtered = Boolean(filters.query || filters.section || filters.prices)
  // Пока прайс неполный, фильтровать нечего: показываем разделы как есть, с числом позиций.
  const waiting = filtered && !complete
  const total = matched.reduce((sum, s) => sum + sectionCount(s), 0)
  const visible = complete ? shown : (sections ?? [])
  const visibleCount = complete ? count : total

  useEffect(() => { if (waiting) need() }, [waiting]) // eslint-disable-line react-hooks/exhaustive-deps
  // Печать из меню браузера тоже должна получить все таблицы, а не только видимые.
  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true))
    const after = () => setPrinting(false)
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after) }
  }, [])
  const unknown = sections && filters.section && !sections.some(s => s.slug === filters.section)

  // Быстрый ввод не должен ждать перехода по маршруту или перезагружать прайс.
  function update(name?: string, value?: string) {
    const url = new URL(window.location.href)
    if (!name) {
      for (const field of ['q', 'razdel', 'cena']) url.searchParams.delete(field)
    } else if (value) url.searchParams.set(name, value)
    else url.searchParams.delete(name)
    setFilters(priceFilters(url.searchParams))
    try { window.history.replaceState(window.history.state, '', url) }
    catch { /* При ограничении частоты обновлений адреса поиск продолжает работать. */ }
  }

  function choose(slug: string) {
    update('razdel', slug)
    if (results.current && results.current.getBoundingClientRect().top < 76) {
      results.current.scrollIntoView({ block: 'start' })
    }
  }

  async function download() {
    setExportError(false)
    setExporting(true)
    try {
      const { savePriceList } = await import('./excel')
      await savePriceList(shown)
    } catch { setExportError(true) }
    finally { setExporting(false) }
  }

  return (
    <Layout>
      <div className="pl-page container mx-auto px-4 sm:px-6 xl:px-8">
        <Breadcrumbs items={crumbs} />
        <div className="pl-hero">
          <h1 className="page-title">Прайс-лист</h1>
          <p>Цена зависит от объёма партии. Для расчёта укажите количество и город доставки.</p>
          <div className="pl-actions">
            <button type="button" onClick={() => setRequest('all')}><FiFileText aria-hidden />Запросить КП</button>
            <button type="button" onClick={download} disabled={!count || exporting || !complete}
              title="Скачать в Excel все строки с учётом фильтров">
              <FiDownload aria-hidden />{exporting || (!complete && !failed) ? 'Готовим…' : 'Скачать Excel'}
            </button>
            <button type="button" disabled={!count || !complete} title="Распечатать прайс" aria-label="Распечатать прайс"
              onClick={() => { flushSync(() => setPrinting(true)); window.print() }}><FiPrinter aria-hidden /></button>
          </div>
          {exportError && <p role="alert">Не удалось скачать файл. Повторите попытку или выберите печать.</p>}
        </div>
        {failed && !sections ? <div className="pl-empty" role="alert">
          <h2>Прайс временно недоступен</h2>
          <a href="/prays">Загрузить ещё раз</a> или <Link to="/catalog">открыть каталог</Link>
        </div> : !sections ? <div className="pl-empty" role="status">Загружаем цены из каталога…</div> :
          <div className="pl-body" ref={results}>
            <aside aria-label="Разделы прайса">
              <h2>Разделы</h2>
              <button type="button" aria-pressed={!filters.section} onClick={() => choose('')}>
                Весь каталог <span>{total}</span>
              </button>
              {matched.map(s => (
                <button type="button" key={s.slug} aria-pressed={filters.section === s.slug} onClick={() => choose(s.slug)}>
                  {s.name} <span>{sectionCount(s)}</span>
                </button>
              ))}
            </aside>
            <div className="pl-results">
              <div className="pl-controls">
                <div className="pl-search">
                  <FiSearch aria-hidden />
                  <input type="text" ref={search} value={filters.query} onChange={e => update('q', e.target.value)}
                    aria-label="Поиск по прайсу" placeholder="Название, артикул или ГОСТ" onFocus={need}
                    onKeyDown={e => { if (e.key === 'Escape') update('q', '') }} />
                  {filters.query && <button type="button" aria-label="Очистить поиск" onClick={() => {
                    update('q', '')
                    search.current?.focus()
                  }}><FiX aria-hidden /></button>}
                </div>
                <select aria-label="Раздел прайса" value={filters.section} onChange={e => choose(e.target.value)}>
                  <option value="">Весь каталог ({total})</option>
                  {unknown && <option value={filters.section}>Раздел не найден</option>}
                  {matched.map(s => <option key={s.slug} value={s.slug}>{s.name} ({sectionCount(s)})</option>)}
                </select>
                <div className="pl-tabs" role="group" aria-label="Показывать позиции">
                  {choices.map(([value, name]) =>
                    <button key={value} type="button" aria-pressed={filters.prices === value}
                      onClick={() => update('cena', value)}>{name}</button>)}
                </div>
              </div>
              {failed && <div className="pl-empty" role="alert">
                <h2>Прайс временно недоступен</h2>
                Показаны первые разделы. <a href="/prays">Загрузить ещё раз</a> или <Link to="/catalog">открыть каталог</Link>
              </div>}
              <div className="pl-summary">
                <span role="status">Позиций в прайсе <b>{visibleCount}</b></span>
                {filtered && <button type="button" onClick={() => update()}>Сбросить фильтры <FiX aria-hidden /></button>}
                <span className="pl-tip">Нажмите на цену, чтобы запросить предложение</span>
                <span className="pl-print">ПроРельс · prorelsa.ru · {PHONE_FREE}</span>
              </div>
              {waiting && !failed && <div className="pl-empty" role="status">Загружаем весь прайс для поиска…</div>}
              {!waiting && visibleCount === 0 && <div className="pl-empty">
                <h2>Ничего не найдено</h2>
                {filters.section && total > 0
                  ? <button type="button" onClick={() => choose('')}>Показать во всех разделах ({total})</button>
                  : <button type="button" onClick={() => update()}>Показать весь прайс</button>}
              </div>}
              {!waiting && visible.map((section, index) => (
                <LazySection key={section.slug} section={section} index={index} failed={failed} onNear={near}
                  open={filtered || printing || index <= reach || eager.has(section.slug)}>
                  <PriceTable section={section} request={setRequest} />
                </LazySection>
              ))}
            </div>
          </div>}
        {request && <RequestFormModal open onOpenChange={open => { if (!open) setRequest(null) }}
          title="Запросить коммерческое предложение" productId={current?.id}
          description={current ? current.title + ' · ' + current.sku : 'Укажите материалы, количество и город доставки. Можно приложить список.'}
          comment={current ? current.title + ' (' + current.sku + '), ' : undefined} />}
      </div>
    </Layout>
  )
}
