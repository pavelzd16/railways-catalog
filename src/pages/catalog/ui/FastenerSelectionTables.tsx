import { useEffect, useId, useRef, useState, type Ref } from 'react'
import russianDocumentUrls from '../model/fastener-ru-docs.json'
import { additionalReferences, fastenerItems, fitDocuments, searchKey, type FastenerItem, type FitTable } from '../model/crane-fastener-markings'
import { RailProfileMatches } from './RailProfileMatches'

const compare = new Intl.Collator('ru', { numeric: true }).compare
const russianDocuments: Record<string, string> = russianDocumentUrls

type DocumentSource = {
  title: string
  href: string
}

function documentPdfUrl({ href }: DocumentSource) {
  const url = russianDocuments[href]
  return url?.startsWith('/') && !url.startsWith('//') ? url : ''
}

function FastenerDocument({ title, href, defaultOpen = false, frameRef }: DocumentSource & {
  defaultOpen?: boolean
  frameRef?: Ref<HTMLIFrameElement>
}) {
  const pdfUrl = documentPdfUrl({ title, href })
  const [expanded, setExpanded] = useState(defaultOpen)
  const previewId = useId()
  if (!pdfUrl) {
    return <p className="text-sm font-semibold text-muted-foreground">{title}</p>
  }
  return <div className="min-w-0 text-sm">
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <button
        type="button"
        className="text-left font-semibold text-primary underline"
        aria-expanded={expanded}
        aria-controls={previewId}
        onClick={() => setExpanded(value => !value)}
      >
        {title} · {expanded ? 'Свернуть' : 'Раскрыть'}
      </button>
      <a className="shrink-0 text-primary underline" href={pdfUrl} target="_blank" rel="noreferrer" aria-label={`PDF открыть: ${title}`}>PDF открыть ↗</a>
    </div>
    <div id={previewId} hidden={!expanded}>
      {expanded && <iframe
        ref={frameRef}
        src={pdfUrl + (pdfUrl.includes('#') ? '&' : '#') + 'toolbar=0&navpanes=0&view=FitH'}
        title={title}
        loading="lazy"
        className="mt-2 block h-[65vh] min-h-72 w-full rounded border border-border"
      />}
    </div>
  </div>
}

type TableEntry = { item: FastenerItem; table: FitTable }

const entriesByDocument = fitDocuments.map((): TableEntry[] => [])
for (const item of fastenerItems) {
  for (const table of item.tables) entriesByDocument[table.doc].push({ item, table })
}
const documents = fitDocuments.map((source, id) => ({ ...source, id }))
const brands = [...new Set(documents.map(source => source.brand))].sort(compare)
const defaultDocument = documents.find(source => source.href === '/fasteners-docs/sinchold-9220-20-45-ru.pdf') ?? documents[0]

const passportsByBrand = new Map<string, Map<string, DocumentSource>>()
for (const source of [...fitDocuments, ...additionalReferences].sort((a, b) => compare(a.title, b.title))) {
  const pdfUrl = documentPdfUrl(source)
  if (!pdfUrl) continue
  const passports = passportsByBrand.get(source.brand) ?? new Map<string, DocumentSource>()
  passportsByBrand.set(source.brand, passports)
  passports.set(pdfUrl, source)
}

function FastenerPassports({ brand }: { brand: string }) {
  const [open, setOpen] = useState(false)
  const [selectedUrl, setSelectedUrl] = useState('')
  const passports = passportsByBrand.get(brand)
  if (!passports?.size) return null

  const options = [...passports]
  const [pdfUrl, source] = options.find(([url]) => url === selectedUrl) ?? options[0]
  return <details className="rounded border border-border px-3 py-2" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer font-semibold">Техпаспорта {brand}</summary>
    {open && <div className="mt-3 grid gap-3">
      <label className="grid gap-1">
        Техпаспорт {brand}
        <select className="min-h-10 w-full min-w-0 rounded border border-border bg-white px-2" value={pdfUrl} onChange={event => setSelectedUrl(event.target.value)}>
          {options.map(([url, document]) => <option key={url} value={url}>{document.title}</option>)}
        </select>
      </label>
      <FastenerDocument key={pdfUrl} {...source} defaultOpen />
    </div>}
  </details>
}

type SourceTableProps = {
  doc: number
  entries: TableEntry[]
  query?: string
  showMarking?: boolean
}

function SourceTable({ doc, entries, query = '', showMarking = false, pdfFrame }: SourceTableProps & {
  pdfFrame?: HTMLIFrameElement | null
}) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const scrollArea = scrollAreaRef.current
    if (!scrollArea || !pdfFrame) return

    const fitToPdf = () => {
      const height = Math.floor(pdfFrame.getBoundingClientRect().bottom - scrollArea.getBoundingClientRect().top)
      scrollArea.style.setProperty('--fit-table-limit', `${Math.max(height, 160)}px`)
    }

    const observer = new ResizeObserver(fitToPdf)
    const tableSection = scrollArea.closest('[aria-labelledby="fastener-description"]') ?? scrollArea
    const pdfSection = pdfFrame.closest('[aria-labelledby="fastener-specs"]') ?? pdfFrame.parentElement?.parentElement
    observer.observe(tableSection)
    observer.observe(pdfFrame)
    if (pdfSection) observer.observe(pdfSection)
    fitToPdf()
    return () => {
      observer.disconnect()
      scrollArea.style.removeProperty('--fit-table-limit')
    }
  }, [pdfFrame])

  const source = fitDocuments[doc]
  const search = searchKey(query)
  const rows = new Map<string, Map<string, Set<string>>>()
  for (const { item, table } of entries) {
    const matchesMarking = !search || searchKey(item.brand + ' ' + item.code).includes(search)
    for (const [condition, profiles] of Object.entries(table.groups)) {
      const [mount, nose] = condition.split(' ')
      const value = showMarking
        ? item.code + (nose ? ' (упор ' + nose + ')' : '')
        : nose ? 'Упор ' + nose : 'Подходит'
      for (const profile of profiles) {
        if (!matchesMarking && !searchKey(profile).includes(search)) continue
        const row = rows.get(profile) ?? new Map<string, Set<string>>()
        const variants = row.get(mount) ?? new Set<string>()
        variants.add(value)
        row.set(mount, variants)
        rows.set(profile, row)
      }
    }
  }
  const columns: [string, string][] = []
  if (entries.some(({ table }) => 'with6' in table.groups || 'with7' in table.groups)) {
    columns.push(['with6', 'С прокладкой 6 мм'], ['with7', 'С прокладкой 7 мм'], ['without', 'Без прокладки'])
  } else if (entries.some(({ item }) => item.type !== 'pad')) columns.push(['with', 'С прокладкой'], ['without', 'Без прокладки'])
  if (entries.some(({ item }) => item.type === 'pad')) columns.push(['rail', 'Прокладка'])
  const dimensionTables = new Map<string, { note: string; sizes: [string, number][] }>()
  for (const { item, table } of entries) {
    if (!table.sizes) continue
    const { column, note } = table.sizes
    const sizes = Object.entries(table.sizes.rows).filter(([marking, size]) =>
      [`${item.brand} ${item.code}`, `${item.brand} ${marking}`, String(size)].some(label => searchKey(label).includes(search)))
    if (!sizes.length) continue
    const group = dimensionTables.get(column) ?? { note, sizes: [] }
    group.sizes.push(...sizes)
    dimensionTables.set(column, group)
  }
  return (
    <div ref={scrollAreaRef} className={pdfFrame
      ? 'min-w-0 lg:max-h-[var(--fit-table-limit,24rem)] lg:overflow-auto lg:rounded-lg'
      : 'min-w-0'}>
      {[...dimensionTables].map(([column, { note, sizes }]) => <div key={column} className="my-3">
        <p className="mb-2 text-sm">{note}</p>
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Размеры по документу {source.title}</caption>
          <thead className="bg-slate-100"><tr><th scope="col" className="p-3">Маркировка</th><th scope="col" className="p-3">{column}</th></tr></thead>
          <tbody>{sizes.map(([marking, size]) => <tr key={marking} className="border-t border-border"><th scope="row" className="p-3">{marking}</th><td className="p-3">{size}</td></tr>)}</tbody>
        </table>
      </div>)}
      {rows.size ? <div className={`max-h-96 overflow-auto rounded-lg border border-border ${pdfFrame ? 'lg:max-h-none lg:overflow-visible' : ''}`}>
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Совместимость по документу {source.title}</caption>
          <thead className="sticky top-0 bg-slate-100"><tr><th scope="col" className="p-3">Профиль рельса</th>{columns.map(([id,label]) => <th key={id} scope="col" className="p-3">{label}</th>)}</tr></thead>
          <tbody>{[...rows.entries()].sort(([a],[b]) => compare(a,b)).map(([rail, row]) =>
            <tr key={rail} className="border-t border-border align-top"><th scope="row" className="p-3 font-semibold">{rail}</th>
              {columns.map(([id]) => <td key={id} className="p-3">{[...(row.get(id) ?? [])].sort(compare).join(', ') || '—'}</td>)}
            </tr>)}</tbody>
        </table>
      </div> : !dimensionTables.size && <p className="py-2 text-sm text-muted-foreground">В выбранной таблице совпадений нет.</p>}
    </div>
  )
}

function DocumentWithTable({ defaultOpen = true, ...tableProps }: SourceTableProps & { defaultOpen?: boolean }) {
  const [pdfFrame, setPdfFrame] = useState<HTMLIFrameElement | null>(null)
  const source = fitDocuments[tableProps.doc]
  const showTable = defaultOpen || Boolean(pdfFrame) || !documentPdfUrl(source)
  return <div className={showTable ? 'grid items-start gap-4 lg:grid-cols-2' : undefined}>
    {showTable && <div className="min-w-0 lg:order-2">
      <SourceTable {...tableProps} pdfFrame={pdfFrame} />
    </div>}
    <FastenerDocument {...source} defaultOpen={defaultOpen} frameRef={setPdfFrame} />
  </div>
}

export function FastenerSelectionTables() {
  const sectionRef = useRef<HTMLElement>(null)
  const [mode, setMode] = useState<'document' | 'profile'>('document')
  const [doc, setDoc] = useState(defaultDocument.id)
  const [query, setQuery] = useState('')
  const [profileQuery, setProfileQuery] = useState('')
  const [profileSelection, setProfileSelection] = useState('')
  const brand = documents[doc].brand
  const control = 'min-h-10 w-full min-w-0 rounded border border-border bg-white px-2'

  function openSource(doc: number, profile: string) {
    setDoc(doc)
    setQuery(profile)
    setMode('document')
    sectionRef.current?.scrollIntoView({ block: 'start' })
  }

  return <section ref={sectionRef} id="rail-tables" aria-labelledby="rail-tables-title" className="mt-10 min-w-0 scroll-mt-24 rounded-lg border border-border p-4 sm:p-6">
    <h2 id="rail-tables-title" className="text-2xl font-bold">Таблицы подбора по профилю рельса</h2>
    <div role="group" aria-label="Режим подбора" className="mt-4 flex flex-wrap gap-2">
      {([['document', 'По техлисту'], ['profile', 'По профилю рельса']] as const).map(([value, label]) =>
        <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}
          className="min-h-10 rounded-md border border-border px-3 text-sm font-semibold hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary">
          {label}
        </button>)}
    </div>
    {mode === 'profile' ? <>
      <p className="mt-2 text-sm text-muted-foreground">Выберите профиль, чтобы увидеть маркировки и условия монтажа из техлистов всех марок каталога.</p>
      <RailProfileMatches
        query={profileQuery}
        selection={profileSelection}
        onQueryChange={setProfileQuery}
        onSelectionChange={setProfileSelection}
        onOpenSource={openSource}
      />
    </> : <>
    <p className="mt-2 text-sm text-muted-foreground">Выберите марку и технический лист. Прочерк означает, что для этих условий в листе нет подтверждённого исполнения.</p>
    <div className="mt-4 grid gap-3 text-sm md:grid-cols-[1fr_2fr_1fr]">
      <label className="grid min-w-0 gap-1">Марка
        <select className={control} value={brand} onChange={event => setDoc(documents.find(source => source.brand === event.target.value)!.id)}>
          {brands.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      <label className="grid min-w-0 gap-1">Технический лист
        <select className={control} value={doc} onChange={event => setDoc(Number(event.target.value))}>
          {documents.filter(source => source.brand === brand).map(source => <option key={source.id} value={source.id}>{source.title}</option>)}
        </select>
      </label>
      <label className="grid min-w-0 gap-1">Найти в таблице
        <input type="search" className={control} value={query} onChange={event => setQuery(event.target.value)} placeholder="Рельс или маркировка" />
      </label>
    </div>
    <div className="mt-4">
      <DocumentWithTable key={doc} doc={doc} entries={entriesByDocument[doc]} query={query} showMarking />
    </div>
    </>}
    <details open className="mt-4 text-sm">
      <summary className="cursor-pointer font-semibold">Сводные каталоги и дополнительные техлисты</summary>
      <div className="mt-2 grid gap-2">
        {[...passportsByBrand.keys()].sort(compare).map(brand => <FastenerPassports key={brand} brand={brand} />)}
      </div>
    </details>
  </section>
}

export function FastenerPrimaryDocument({ item, frameRef }: { item: FastenerItem; frameRef: Ref<HTMLIFrameElement> }) {
  const source = fitDocuments[item.tables[0]?.doc]
  return source && <FastenerDocument key={source.href} {...source} defaultOpen frameRef={frameRef} />
}

export function FastenerProductTables({ item, showPrimaryDocument = true, pdfFrame }: {
  item: FastenerItem
  showPrimaryDocument?: boolean
  pdfFrame?: HTMLIFrameElement | null
}) {
  const [primary, ...otherTables] = item.tables
  const tablePdfs = new Set(item.tables.map(table => documentPdfUrl(fitDocuments[table.doc])))
  const passports = [...(passportsByBrand.get(item.brand) ?? [])].filter(([url]) => !tablePdfs.has(url))

  return <section className="mt-5">
    <h3 className="text-lg font-bold">{item.tables.some(table => table.sizes) ? 'Подбор по размерам' : 'Совместимые рельсы'}</h3>
    {primary && <div className="mt-3">
      {showPrimaryDocument
        ? <DocumentWithTable key={primary.doc} doc={primary.doc} entries={[{ item, table: primary }]} />
        : <SourceTable doc={primary.doc} entries={[{ item, table: primary }]} pdfFrame={pdfFrame} />}
    </div>}
    {(otherTables.length > 0 || passports.length > 0) && <details open className="mt-4 text-sm">
      <summary className="cursor-pointer font-semibold">Дополнительные документы {item.brand}</summary>
      <ul className="mt-2 grid gap-2">
        {otherTables.map(table => <li key={table.doc}>
          <DocumentWithTable doc={table.doc} entries={[{ item, table }]} defaultOpen={false} />
        </li>)}
        {passports.map(([url, source]) => <li key={url}><FastenerDocument {...source} /></li>)}
      </ul>
    </details>}
  </section>
}
