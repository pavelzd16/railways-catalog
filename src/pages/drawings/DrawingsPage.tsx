import { useState, useSyncExternalStore } from 'react'
import { Link, useSearchParams, useParams } from 'react-router'
import { FiArrowRight, FiArrowUpRight, FiBookOpen, FiBox, FiFileText, FiColumns, FiSearch, FiX } from 'react-icons/fi'
import { Layout } from '@/widgets/Layout'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { seriesNames } from '@/entities/drawings/international'
import { RailProfileMatches } from '../catalog/ui/RailProfileMatches'
import { drawings } from '@/entities/drawings/data'
import { RelatedDrawings } from '@/entities/drawings/Related'
import { Viewer, SheetTabs } from '@/entities/drawings/Viewer'
import { Model } from '@/entities/drawings/Model'
import { hasModel, modelPath, filePath, catalogLink, comparePath, comparisonLink, drawingPath, preview, relatedDrawings, searchDrawings, trail } from '@/entities/drawings/library'
import type { Drawing, Dimension } from '@/entities/drawings/types'
import { NotFoundPage } from '../not-found/NotFoundPage'

const sections = ['', ...new Set(drawings.map(d => d.group))]

const profilesCount = drawings.filter(d => d.family).length
const collections = [
  { id: 'Профили', title: 'Российские профили рельсов' },
  ...Object.entries(seriesNames).map(([id, name]) => ({ id, title: name + ' · ' + id })),
  { id: 'ASCE', title: 'Лёгкие рельсы ASCE' },
  { id: 'Special', title: 'Крановые рельсы MRS125 и CR100' },
  ...sections.slice(2).map(id => ({ id, title: id === 'Отверстия' ? 'Болтовые отверстия' : id })),
]
const filters = [['', 'Все профили'], ['gost', 'Российские'], ['world', 'Зарубежные'], ['A', 'A · Европа'], ['CR', 'CR · США'], ['QU', 'QU · Китай'], ['ASCE', 'ASCE'], ['Special', 'MRS125 и CR100']]

// Пока HTML с сервера не подключён к React, фильтры не должны принимать ввод.
const subscribe = () => () => {}

export function DrawingsPage() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false)
  const [query, setQuery] = useState('')
  const [params, setParams] = useSearchParams()
  const series = filters.find(([id]) => id === params.get('series'))?.[0] ?? ''
  const section = series ? 'Профили' : sections.find(name => name === params.get('group')) ?? ''
  const select = (name: string) => setParams(name ? { group: name } : {}, { replace: true, preventScrollReset: true })
  const matches = searchDrawings(query, section).filter(d => !series || (series === 'gost' ? !d.series
    : series === 'world' ? Boolean(d.series) : d.series === series))
  return (
    <Layout>
      <div className="container mx-auto px-4 pt-7 pb-16 lg:px-8">
        <Breadcrumbs items={trail} />
        <div className="sheet-heading">
          <div>
            <h1 className="page-title">Чертежи и размеры</h1>
            <p className="mt-2 text-muted-foreground">{profilesCount} профилей рельсов, подкладки, детали стыка и узлы скреплений. Размеры в миллиметрах.</p>
          </div>
          <Link className="sheet-compare" to={comparePath}><FiColumns aria-hidden />Сравнить профили</Link>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <Link className="model-demo" to="/chertezhi/uzel-kb65?vid=3d"><FiBox aria-hidden />Разобрать КБ-65 в 3D<FiArrowRight aria-hidden /></Link>
          <Link className="model-demo subtle" to="/chertezhi/rels-r65?vid=3d">Р65 в 3D</Link>
          <Link className="model-demo subtle" to="/chertezhi/rels-rt62?vid=3d">Трамвайный РТ62</Link>
        </div>
        <div className="sheet-search">
          <label>
            <FiSearch aria-hidden />
            <input type="search" disabled={!ready} value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Р65, A100, MRS51, QU70…" aria-label="Поиск по чертежам" />
          </label>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Раздел чертежей">
            {sections.map(name => <button key={name} type="button" disabled={!ready} aria-pressed={section === name}
              onClick={() => select(name)}>{name || 'Все'} <small>{searchDrawings(query, name).length}</small></button>)}
          </div>
          {(!section || section === 'Профили') && <div className="flex w-full flex-wrap gap-1 border-t border-border pt-3" role="group" aria-label="Серии профилей">
            {filters.map(([id, title]) => <button key={id} type="button" disabled={!ready} aria-pressed={section === 'Профили' && id === series}
              onClick={() => id ? setParams({ series: id }, { replace: true, preventScrollReset: true }) : select('Профили')}>{title}</button>)}
          </div>}
        </div>
        <div aria-live="polite">
          {matches.length === 0 && <div className="py-12 text-center">
            <h2 className="text-xl font-bold">По этим условиям чертежей нет</h2>
            <button type="button" className="mt-4 inline-flex items-center gap-1 font-bold text-primary"
              onClick={() => { select(''); setQuery('') }}><FiX /> Сбросить фильтры</button>
          </div>}
          {collections.map(({ id: group, title }) => {
            const items = matches.filter(d => (d.series ?? d.group) === group)
            if (!items.length) return null
            return <section key={group} className="mt-8">
              <h2 className="mb-4 text-2xl font-bold">{title}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map(d => <div className="relative grid" key={d.slug}>
                  <Link to={drawingPath(d)} className="drawing-card">
                  <div className={d.family ? 'sheet-grid' : 'bg-white'}>
                    <img width="220" height="140" loading="lazy" src={preview(d)} alt={d.subtitle + ' · ' + d.code} />
                    <FiArrowUpRight aria-hidden />
                  </div>
                  <div className="p-4">
                    <span className="text-xs text-muted-foreground">{d.standard}</span>
                    <h3 className="mt-1 text-lg font-bold">{d.kind} {d.code}{d.aliases?.[0] && <span className="text-sm font-normal text-muted-foreground"> · {d.aliases[0]}</span>}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{d.family
                      ? 'Высота ' + d.sheets[0].rows[0][1] + ' · Подошва ' + d.sheets[0].rows[2][1]
                      : d.subtitle}</p>
                    {d.mass && <p className="mt-1 text-sm font-bold">{d.estimatedMass && '≈'}{d.mass.toFixed(2).replace('.', ',')} кг/м</p>}
                  </div>
                  </Link>
                  {hasModel(d) && <Link className="drawing-model-link" to={modelPath(d)} aria-label={'3D-модель ' + d.code}><FiBox aria-hidden />3D</Link>}
                </div>)}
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
  const three = hasModel(d) && params.get('vid') === '3d'
  const variant = three ? (d.group === 'Подкладки' ? params.get('list') : null) : params.get('vid')
  const index = Math.max(0, d.sheets.findIndex(s => s.id === d.slug + '-' + variant))
  const sheet = d.sheets[index]
  const plain = drawingPath(d) + (index ? '?vid=' + sheet.id.slice(d.slug.length + 1) : '')
  const note = d.parts ? 'Нажмите на деталь или её название, чтобы выделить цветом. Ползунок раздвигает детали. Форма и расстояния условные.'
    : d.family ? 'Фрагмент без сверления. Длина выбрана для показа сечения. Скругления и переходы упрощены.'
    : d.group === 'Отверстия' ? 'Модель одного конца рельса. Расстояния измеряют от левого торца на виде спереди. Фаски опущены.'
    : d.group === 'Накладки' ? 'Круглые и овальные отверстия выполнены по схеме выбранного исполнения. Переходы между шейкой и головками упрощены.'
    : d.group === 'Подкладки' ? 'Показано расположение отверстий. Высоты, уклоны, фаски и форма рёбер условные.'
    : 'Резьба, фаски и скругления в модели показаны условно.'
  return (
    <Layout>
      <div className="container mx-auto px-4 pt-7 pb-16 lg:px-8">
        <Breadcrumbs items={[...trail, { label: d.kind + ' ' + d.code }]} />
        <div className="sheet-heading">
          <div>
            <h1 className="page-title">{d.heading}</h1>
            <p className="mt-2 text-muted-foreground">{d.subtitle} · {d.standard}</p>
            {d.mass && <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <strong>{d.estimatedMass && '≈'}{d.mass.toFixed(2).replace('.', ',')} кг/м</strong>
              {!!d.aliases?.length && <span>Другие обозначения — {d.aliases.join(', ')}</span>}
              {d.series && <a className="font-bold text-primary hover:underline" href="#rail-fittings">Крепления ↓</a>}
            </div>}
          </div>
          {d.family && <Link className="sheet-compare" to={comparisonLink(d)}><FiColumns aria-hidden />Сравнить профили</Link>}
        </div>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.9fr)_minmax(340px,1fr)]">
          <div className="min-w-0">
            {hasModel(d) && <nav className="drawing-mode" aria-label="Режим просмотра">
              <Link preventScrollReset replace to={plain} aria-current={three ? undefined : 'page'}><FiFileText aria-hidden />Чертёж</Link>
              <Link preventScrollReset replace to={modelPath(d, sheet.id)} aria-current={three ? 'page' : undefined}><FiBox aria-hidden />3D-модель</Link>
            </nav>}
            {d.sheets.length > 1 && (!three || d.group === 'Подкладки') && <SheetTabs labels={d.sheets.map(s => s.label)} index={index} select={next => {
              const nextParams = new URLSearchParams(params)
              const key = three ? 'list' : 'vid'
              if (next) nextParams.set(key, d.sheets[next].id.slice(d.slug.length + 1))
              else nextParams.delete(key)
              setParams(nextParams, { replace: true, preventScrollReset: true })
            }} />}
            {three ? <Model key={sheet.id} file={sheet.id} src={filePath(sheet.id, 'glb')} pdf={filePath(sheet.id, 'pdf')}
              code={d.code} note={note} parts={d.parts} /> : <Viewer key={sheet.id} drawing={d} sheet={sheet} />}
            <p className="mt-3 text-xs leading-5 text-muted-foreground">{d.parts ? 'Схема для знакомства с узлом. Шпала и скрытые части крепежа опущены. Для монтажа используйте документацию изделия.' : 'Справочная схема без допусков. Для изготовления и приёмки используйте техническую документацию.'}</p>
          </div>
          <aside className="sheet-info">
            <h2 className="flex items-center justify-between text-xl font-bold">
              {d.parts ? 'Состав узла' : sheet.label === 'Шаблоны' ? 'Размеры для шаблонов' : 'Размеры'}
              <span className="text-sm font-normal text-muted-foreground">{d.parts ? '№ на схеме' : 'мм'}</span>
            </h2>
            <Dimensions rows={sheet.rows} />
            {sheet.more && <details className="mt-4"><summary className="cursor-pointer text-sm font-bold text-primary">Дополнительные размеры</summary>
              <Dimensions rows={sheet.more} /></details>}
            {!d.norm ? <p className="mt-5 flex items-center gap-2 font-semibold"><FiBookOpen aria-hidden />{d.standard}</p> :
              <Link to={'/normativ/' + d.norm} className="mt-5 flex items-center gap-2 font-bold text-primary hover:underline">
                <FiBookOpen aria-hidden />{d.standard}<FiArrowUpRight aria-hidden />
              </Link>}
            <p className="mt-1 text-xs text-muted-foreground">{sheet.point}</p>
            <p className="mt-3 text-sm leading-6">{sheet.note}</p>
            {d.series ? <a href="#rail-fittings" className="sheet-compare mt-5 w-full">Подобрать крепление <FiArrowRight aria-hidden /></a>
              : <Link to={catalogLink(d)} className="sheet-compare mt-5 w-full">{d.parts ? 'Комплект в каталоге' : 'Перейти в каталог'} <FiArrowRight aria-hidden /></Link>}
          </aside>
        </div>
        {d.series && <section id="rail-fittings" className="mt-9 min-w-0 scroll-mt-24 rounded-xl border border-border p-4 sm:p-6">
          <h2 className="text-2xl font-bold">Крепления для {d.code}</h2>
          <RailProfileMatches drawing={d} />
          <Link className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline" to={catalogLink(d)}>
            Все профили в подборе креплений <FiArrowRight aria-hidden />
          </Link>
        </section>}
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
