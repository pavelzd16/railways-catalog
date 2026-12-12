import { useState } from 'react'
import { Link, useSearchParams, useParams } from 'react-router'
import { FiArrowRight, FiArrowUpRight, FiBookOpen, FiColumns, FiSearch, FiX } from 'react-icons/fi'
import { Layout } from '@/widgets/Layout'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { drawings } from '@/entities/drawings/data'
import { RelatedDrawings } from '@/entities/drawings/Related'
import { Viewer, SheetTabs } from '@/entities/drawings/Viewer'
import { catalogLink, comparePath, comparisonLink, drawingPath, preview, relatedDrawings, searchDrawings, trail } from '@/entities/drawings/library'
import type { Drawing, Dimension } from '@/entities/drawings/types'
import { NotFoundPage } from '../not-found/NotFoundPage'

const sections = ['', ...new Set(drawings.map(d => d.group))]

export function DrawingsPage() {
  const [query, setQuery] = useState('')
  const [section, setSection] = useState('')
  const matches = searchDrawings(query, section)
  return (
    <Layout>
      <div className="container mx-auto px-4 pt-7 pb-16 lg:px-8">
        <Breadcrumbs items={trail} />
        <div className="sheet-heading">
          <div>
            <h1 className="page-title">Чертежи и размеры</h1>
            <p className="mt-2 text-muted-foreground">Профили рельсов, отверстия и детали стыка. Размеры в миллиметрах.</p>
          </div>
          <Link className="sheet-compare" to={comparePath}><FiColumns aria-hidden />Сравнить профили</Link>
        </div>
        <div className="sheet-search">
          <label>
            <FiSearch aria-hidden />
            <input type="search" value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Р65, М27×160, ГОСТ…" aria-label="Поиск по чертежам" />
          </label>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Раздел чертежей">
            {sections.map(name => <button key={name} type="button" aria-pressed={section === name}
              onClick={() => setSection(name)}>{name || 'Все'} <small>{searchDrawings(query, name).length}</small></button>)}
          </div>
        </div>
        <div aria-live="polite">
          {matches.length === 0 && <div className="py-12 text-center">
            <h2 className="text-xl font-bold">По этим условиям чертежей нет</h2>
            <button type="button" className="mt-4 inline-flex items-center gap-1 font-bold text-primary"
              onClick={() => { setSection(''); setQuery('') }}><FiX /> Сбросить фильтры</button>
          </div>}
          {sections.slice(1).map(group => {
            const items = matches.filter(d => d.group === group)
            if (!items.length) return null
            return <section key={group} className="mt-8">
              <h2 className="mb-4 text-2xl font-bold">{group === 'Профили' ? 'Профили рельсов' : group === 'Отверстия' ? 'Болтовые отверстия' : group}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map(d => <Link key={d.slug} to={drawingPath(d)} className="drawing-card">
                  <div className={d.family ? 'sheet-grid' : 'bg-white'}>
                    <img width="220" height="140" loading="lazy" src={preview(d)} alt={d.subtitle + ' · ' + d.code} />
                    <FiArrowUpRight aria-hidden />
                  </div>
                  <div className="p-4">
                    <span className="text-xs text-muted-foreground">{d.standard}</span>
                    <h3 className="mt-1 text-lg font-bold">{d.kind} {d.code}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{d.family
                      ? 'Высота ' + d.sheets[0].rows[0][1] + ' · Подошва ' + d.sheets[0].rows[2][1]
                      : d.subtitle}</p>
                  </div>
                </Link>)}
              </div>
            </section>
          })}
        </div>
      </div>
    </Layout>
  )
}

function Dimensions({ rows }: { rows: Dimension[] }) {
  return <dl className="sheet-values">
    {rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
  </dl>
}

function Detail({ drawing: d }: { drawing: Drawing }) {
  const [params, setParams] = useSearchParams()
  const index = Math.max(0, d.sheets.findIndex(s => s.id === d.slug + '-' + params.get('vid')))
  const sheet = d.sheets[index]
  return (
    <Layout>
      <div className="container mx-auto px-4 pt-7 pb-16 lg:px-8">
        <Breadcrumbs items={[...trail, { label: d.kind + ' ' + d.code }]} />
        <div className="sheet-heading">
          <div>
            <h1 className="page-title">{d.heading}</h1>
            <p className="mt-2 text-muted-foreground">{d.subtitle} · {d.standard}</p>
          </div>
          {d.family && <Link className="sheet-compare" to={comparisonLink(d)}><FiColumns aria-hidden />Сравнить профили</Link>}
        </div>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.9fr)_minmax(340px,1fr)]">
          <div className="min-w-0">
            {d.sheets.length > 1 && <SheetTabs labels={d.sheets.map(s => s.label)} index={index} select={next => {
              const nextParams = new URLSearchParams(params)
              if (next) nextParams.set('vid', d.sheets[next].id.slice(d.slug.length + 1))
              else nextParams.delete('vid')
              setParams(nextParams, { replace: true, preventScrollReset: true })
            }} />}
            <Viewer key={sheet.id} drawing={d} sheet={sheet} />
            <p className="mt-3 text-xs leading-5 text-muted-foreground">Справочная схема без допусков. Для изготовления и приёмки используйте техническую документацию.</p>
          </div>
          <aside className="sheet-info">
            <h2 className="flex items-center justify-between text-xl font-bold">
              {sheet.label === 'Шаблоны' ? 'Размеры для шаблонов' : 'Размеры'}
              <span className="text-sm font-normal text-muted-foreground">мм</span>
            </h2>
            <Dimensions rows={sheet.rows} />
            {sheet.more && <details className="mt-4"><summary className="cursor-pointer text-sm font-bold text-primary">Дополнительные размеры</summary>
              <Dimensions rows={sheet.more} /></details>}
            <Link to={'/normativ/' + d.norm} className="mt-5 flex items-center gap-2 font-bold text-primary hover:underline">
              <FiBookOpen aria-hidden />{d.standard}<FiArrowUpRight aria-hidden />
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">{sheet.point}</p>
            <p className="mt-3 text-sm leading-6">{sheet.note}</p>
            <Link to={catalogLink(d)} className="sheet-compare mt-5 w-full">Перейти в каталог <FiArrowRight aria-hidden /></Link>
          </aside>
        </div>
        <RelatedDrawings title="Другие чертежи" items={relatedDrawings(d)} />
      </div>
    </Layout>
  )
}

export function DrawingPage() {
  const { slug } = useParams()
  const drawing = drawings.find(d => d.slug === slug)
  return drawing ? <Detail key={drawing.slug} drawing={drawing} /> : <NotFoundPage />
}
