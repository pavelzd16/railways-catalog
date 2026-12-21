import { Link, useSearchParams, useParams } from 'react-router'
import { FiArrowRight, FiArrowUpRight, FiBookOpen, FiBox, FiFileText, FiColumns, FiLayers } from 'react-icons/fi'
import { Layout } from '@/widgets/Layout'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { useBookmarks } from '@/entities/drawings/saved'
import { Bookmark, ShareLink } from '@/entities/drawings/Bookmarks'
import { displayMass, thumbnail, modelSizes, mainSizes } from '@/entities/drawings/explore'
import { atlasPath, fastenings } from '@/features/fastenings/registry'
import { clipSlug, craneShortcuts } from '@/entities/drawings/crane-mounts'
import { craneFastenerNativePath, craneFastenerNativeSlug } from '@/shared/seo/crane-fastener-draft'
import { hasDomesticReference } from '../catalog/model/rail-drawing-checks'
import { productPath } from '@/shared/seo/route-data'
import { fastenerTypes } from '../catalog/model/crane-fastener-series'
import { connectionsFor } from '@/features/connections/options'
import { ConnectionView } from '@/features/connections/ConnectionView'
import { ConnectionResources, DrawingImages, RelatedKits, SimilarProfiles } from './EngineeringLinks'
import './library.css'
import { RailProfileMatches } from '../catalog/ui/RailProfileMatches'
import { drawings } from '@/entities/drawings/data'
import { RelatedDrawings } from '@/entities/drawings/Related'
import { Viewer, SheetTabs } from '@/entities/drawings/Viewer'
import { Model } from '@/entities/drawings/Model'
import { hasModel, modelPath, filePath, catalogLink, comparisonLink, drawingPath, relatedDrawings, trail, weldedSheet } from '@/entities/drawings/library'
import type { Drawing, Dimension } from '@/entities/drawings/types'
import { NotFoundPage } from '../not-found/NotFoundPage'

export { DrawingsPage } from './Explorer'

function Dimensions({ rows }: { rows: Dimension[] }) {
  return <dl className="sheet-values">
    {rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
  </dl>
}

function Detail({ drawing: d }: { drawing: Drawing }) {
  const [params, setParams] = useSearchParams()
  const bookmarks = useBookmarks()
  const hasFittings = d.series || (d.family && hasDomesticReference(d.code))
  const atlas = (d.parts || d.group === 'Подкладки') && fastenings.find(f => f.name === d.code)
  const three = hasModel(d) && params.get('vid') === '3d'
  const connecting = params.get('vid') === 'kreplenie'
  const variant = params.get(three || connecting ? 'list' : 'vid')
  const sheets = d.sheets.filter(s => !s.id.endsWith('-osnovnye'))
  const index = Math.max(0, sheets.findIndex(s => s.id === d.slug + '-' + variant))
  const welded = weldedSheet(d)
  const selected = variant === 'svarka' && welded ? welded : sheets[index]
  const options = connectionsFor(d.slug, selected === welded)
  const example = connecting ? options.find(c => c.id === params.get('uzel')) ?? options[0] : undefined
  const sheet = three && d.family ? sheets[0] : selected
  const plain = drawingPath(d) + (selected.id !== d.slug ? '?vid=' + selected.id.slice(d.slug.length + 1) : '')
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
            {d.family && displayMass(d) !== '—' && <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <strong>{displayMass(d)} кг/м</strong>
              {!!d.aliases?.length && <span>Другие обозначения — {d.aliases.join(', ')}</span>}
              {hasFittings && <a className="font-bold text-primary hover:underline" href="#rail-fittings">Крепления ↓</a>}
            </div>}
          </div>
          <div className="doc-actions">
            <Bookmark drawing={d} saved={bookmarks.has(d.slug)} full />
            <ShareLink key={params.toString()} />
            {d.family && <Link className="sheet-compare" to={comparisonLink(d)}><FiColumns aria-hidden />Сравнить профили</Link>}
          </div>
        </div>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.9fr)_minmax(340px,1fr)]">
          <div className="min-w-0">
            {hasModel(d) && <nav className="drawing-mode" aria-label="Режим просмотра">
              <Link preventScrollReset replace to={plain} aria-current={three || example ? undefined : 'page'}><FiFileText aria-hidden />Чертёж</Link>
              <Link preventScrollReset replace to={modelPath(d, selected.id)} aria-current={three ? 'page' : undefined}><FiBox aria-hidden />3D-модель</Link>
              {options.length > 0 && <Link preventScrollReset replace to={modelPath(d, selected.id, 'kreplenie')}
                aria-current={example ? 'page' : undefined}><FiLayers aria-hidden />Как крепится</Link>}
            </nav>}
            {example ? <ConnectionView slug={d.slug} focus={params.get('detal')} current={example} options={options} select={id => {
              const next = new URLSearchParams(params)
              next.set('uzel', id)
              setParams(next, {replace:true, preventScrollReset:true})
            }} /> : <>
            {sheets.length > 1 && (!three || d.group === 'Подкладки') && <SheetTabs labels={sheets.map(s => s.label)} index={index} select={next => {
              const nextParams = new URLSearchParams(params)
              const key = three ? 'list' : 'vid'
              if (next) nextParams.set(key, sheets[next].id.slice(d.slug.length + 1))
              else nextParams.delete(key)
              setParams(nextParams, { replace: true, preventScrollReset: true })
            }} />}
            {welded && !index && !three && <label className="mb-3 flex w-fit cursor-pointer items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="size-4 accent-orange-600" checked={selected === welded}
                onChange={e => setParams(e.target.checked ? {vid:'svarka'} : {}, {replace:true,preventScrollReset:true})} />
              Исполнение без болтовых отверстий
            </label>}
            {three ? <Model key={sheet.id} file={sheet.id} src={filePath(sheet.id, 'glb')} pdf={filePath(selected.id, 'pdf')}
              pdfId={selected.id}
              code={d.code} note={note} parts={d.parts} poster={thumbnail(sheet.id)}
              sizes={mainSizes(d, sheet)} rulers={modelSizes(d, sheet)} /> : <Viewer key={sheet.id} drawing={d} sheet={sheet} />}
            <p className="mt-3 text-xs leading-5 text-muted-foreground">{d.parts ? 'Схема для знакомства с узлом. Шпала и скрытые части крепежа опущены. Для монтажа используйте документацию изделия.' : 'Справочная схема. Для изготовления и приёмки используйте техническую документацию.'}</p>
            <RelatedKits drawing={d} />
            </>}
          </div>
          <aside className="sheet-info">
            {example ? <>
              <h2 className="text-xl font-bold">{{ joint: 'Стык рельсов', support: 'Крепление к шпале', plates: 'Крепление планками', clip: 'Эластичный прижим' }[example.kind]}</h2>
              <p className="my-3 text-sm leading-6">{example.kind === 'clip' && example.clip.brand + ' '}{example.title}</p>
              <Dimensions rows={example.parts.map(p => [p.name, p.count + ' шт.'])} />
              <p className="mt-4 text-sm leading-6">Показано количество деталей на модели. Нажмите «Разобрать» и остановите движение в нужный момент.</p>
              {example.kind === 'support' ? <Link className="atlas-guide" to={atlasPath(example.fastening)}>Весь узел в атласе <FiArrowRight /></Link>
                : example.kind === 'plates' || example.kind === 'clip' ? <>
                  {example.kind === 'plates' ?
                    <Link className="atlas-guide" to="/normativ/gost-24741-2016">ГОСТ 24741-2016 <FiArrowRight /></Link> :
                    <Link className="atlas-guide" to={productPath({
                      categorySlug: craneFastenerNativeSlug,
                      subcategorySlug: fastenerTypes[example.clip.mount].slug,
                      slug: clipSlug(example.clip),
                    })}>Прижим в каталоге <FiArrowRight /></Link>}
                  <nav className="crane-links" aria-label="Другие крепления">
                    {craneShortcuts.filter(s => s.slug !== d.slug).map(s =>
                      <Link key={s.slug} to={'/chertezhi/' + s.slug + '?vid=kreplenie' + (s.scene ? '&uzel=' + s.scene : '')}>{s.label}</Link>)}
                  </nav>
                </> : <div className="mt-4 grid gap-2">{[example.end, example.plate, example.bolt, example.nut].map(id => {
                  const part = drawings.find(item => item.slug === id)!
                  return <Link key={id} className="flex items-center gap-2 font-semibold text-primary" to={modelPath(part)}>{part.kind} {part.code} <FiArrowRight /></Link>
                })}</div>}
            </> : <>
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
            {hasFittings && <a href="#rail-fittings" className="sheet-compare mt-5 w-full">Подобрать крепление <FiArrowRight aria-hidden /></a>}
            {!d.series && <Link to={catalogLink(d)} className="sheet-compare mt-5 w-full">{d.parts ? 'Комплект в каталоге' : 'Перейти в каталог'} <FiArrowRight aria-hidden /></Link>}
            {atlas && <Link className="atlas-guide" to={atlasPath(atlas)}>Узел {atlas.name} в атласе скреплений <FiArrowRight /></Link>}
            </>}
          </aside>
        </div>
        {example ? <ConnectionResources key={example.kind} example={example} slug={d.slug} /> :
          hasModel(d) && <DrawingImages drawing={d} sheet={selected} />}
        {d.family && <SimilarProfiles drawing={d} />}
        {hasFittings && <section id="rail-fittings" className="mt-9 min-w-0 scroll-mt-24 rounded-xl border border-border p-4 sm:p-6">
          <h2 className="text-2xl font-bold">Крепления для {d.code}</h2>
          <RailProfileMatches drawing={d} />
          <Link className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline" to={craneFastenerNativePath + '#rail-tables'}>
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
