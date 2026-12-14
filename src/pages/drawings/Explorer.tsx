import { useState, useSyncExternalStore } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FiArrowRight, FiBookmark, FiBox, FiColumns, FiDownload, FiFileText, FiGrid, FiList, FiSearch, FiSliders, FiX } from 'react-icons/fi'
import { Layout } from '@/widgets/Layout'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { craneResult } from '@/features/connections/crane-options'
import { craneShortcuts } from '@/entities/drawings/crane-mounts'
import { guidePath } from '@/features/connections/guide'
import { seriesNames } from '@/entities/drawings/international'
import { drawings } from '@/entities/drawings/data'
import { useBookmarks } from '@/entities/drawings/saved'
import { Bookmark } from '@/entities/drawings/Bookmarks'
import { comparePath, drawingPath, filePath, modelPath, profiles, searchDrawings, trail } from '@/entities/drawings/library'
import { displayMass, dimensionsSet, fields, matchesSize, modelCount, thumbnail } from '@/entities/drawings/explore'
import type { Drawing } from '@/entities/drawings/types'
import './library.css'

const sections = ['', 'Профили', 'Подкладки', 'Узлы', 'Накладки', 'Болты', 'Гайки', 'Отверстия']
const collections = [
  { id: 'Профили', title: 'Российские профили рельсов' },
  ...Object.entries(seriesNames).map(([id, name]) => ({ id, title: name + ' · ' + id })),
  { id: 'S', title: 'Европейские рельсы S и UIC' },
  { id: 'ASCE', title: 'Лёгкие рельсы ASCE' },
  { id: 'Special', title: 'Крановые рельсы MRS125 и CR100' },
  ...sections.slice(2).map(id => ({ id, title: id === 'Отверстия' ? 'Болтовые отверстия' : id === 'Узлы' ? 'Узлы скреплений' : id })),
]
const filters = [['', 'Все профили'], ['gost', 'Российские'], ['world', 'Зарубежные'], ['A', 'A · Европа'], ['CR', 'CR · США'], ['QU', 'QU · Китай'], ['S', 'S и UIC · Европа'], ['ASCE', 'ASCE'], ['Special', 'MRS125 и CR100']]
const collection = (d: Drawing) => d.series === 'UIC' ? 'S' : d.series ?? d.group
const subscribe = () => () => {}
const clearSizes = { h: '', b: '', k: '', tol: '' }

function Cover() {
  return <div className="draw-cover">
    <div>
      <h1>Чертежи и 3D-модели</h1>
      <p>{profiles.length} профилей рельсов <i/> {modelCount(drawings)} моделей <i/> Подбор по размерам</p>
      <div className="cover-links">
        <Link to="/chertezhi/uzel-kb65?vid=3d"><FiBox aria-hidden />Разобрать КБ-65</Link>
        <Link to={comparePath}><FiColumns aria-hidden />Сравнить профили</Link>
        <Link to={guidePath}>Крепления и расчёт <FiArrowRight aria-hidden /></Link>
      </div>
    </div>
    <Link className="cover-image" tabIndex={-1} aria-hidden="true" to="/chertezhi/uzel-kb65?vid=3d">
      <img width="1240" height="860" alt="Разборная модель узла КБ-65" src="/drawings/views/hero.webp" fetchPriority="high" />
    </Link>
  </div>
}

function Entry({ d, saved, query }: { d: Drawing; saved: boolean; query: string }) {
  const found = craneResult(d.slug, query)
  const rows = d.sheets[0].rows
  const label = d.family ? d.family + ' рельсы' : d.kind
  const spec = d.family ? 'Высота ' + rows[0][1] + ' · Подошва ' + rows[2][1] + ' мм'
    : d.group === 'Подкладки' ? rows[0][1] + ' × ' + d.sheets.map(s => s.rows[1][1]).join(' / ') + ' мм'
    : d.group === 'Отверстия' ? rows[0][1] + ' отв. Ø' + rows[1][1] + ' мм'
    : d.group === 'Гайки' ? 'Под ключ ' + rows[2][1] + ' мм'
    : d.group === 'Болты' ? 'Длина резьбы ' + rows[2][1] + ' мм'
    : d.parts ? 'Разборная модель' : d.subtitle
  return <article className="drawing-entry">
    <Link className="drawing-model-link" to={modelPath(d)} aria-label={'3D-модель ' + d.code}>
      <img src={thumbnail(d.slug)} width="544" height="336" loading="lazy" decoding="async" alt={d.kind + ' ' + d.code + ' в 3D'} />
      <span><FiBox aria-hidden />3D</span>
    </Link>
    <Bookmark drawing={d} saved={saved} />
    <Link to={drawingPath(d)} className="drawing-card" aria-label={'Чертёж · ' + d.kind + ' ' + d.code}>
      <span>{label}</span>
      <h3>{d.code} {d.aliases?.[0] && <small>{d.aliases[0]}</small>}
        {d.family && displayMass(d) !== '—' && <b>{displayMass(d)} кг/м</b>}
      </h3>
      <p>{spec}</p>
      <span>{d.standard}</span>
    </Link>
    {found && <Link className="flex items-center justify-center gap-1 px-2 py-2 text-center text-xs font-bold text-primary hover:underline"
      to={modelPath(d, d.slug, 'kreplenie') + '&uzel=' + found.scene.id + '&detal=' + found.part}>
      <FiBox aria-hidden />{found.scene.kind === 'clip' ? found.scene.clip.code : found.scene.label} в 3D
    </Link>}
    <div className="entry-footer">
      <Link to={drawingPath(d)}><FiFileText aria-hidden />Чертёж</Link>
      <a href={filePath(d.slug, 'pdf')} aria-label={'Скачать PDF · ' + d.kind + ' ' + d.code} download={d.slug + '.pdf'}><FiDownload aria-hidden />PDF</a>
    </div>
  </article>
}

export function DrawingsPage() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false)
  const [url, setUrl] = useSearchParams()
  // Ввод и результаты должны обновиться сразу, даже пока Router меняет адрес.
  const [pending, setPending] = useState<{ from: URLSearchParams; next: URLSearchParams }>()
  const params = pending?.from === url ? pending.next : url
  function apply(next: URLSearchParams) {
    setPending({ from: url, next })
    setUrl(next, { replace: true, preventScrollReset: true })
  }
  const saved = useBookmarks()
  const bookmarks = params.has('saved')
  const compact = params.get('view') === 'list'
  const query = params.get('q') ?? ''
  const sizing = dimensionsSet(params)
  const [open, setOpen] = useState(sizing)
  const series = filters.find(([id]) => id === params.get('series'))?.[0] ?? ''
  const section = series || sizing ? 'Профили' : sections.find(name => name === params.get('group')) ?? ''
  function update(values: Record<string, string>) {
    const next = new URLSearchParams(params)
    for (const [k,v] of Object.entries(values)) {
      if (v) next.set(k,v)
      else next.delete(k)
    }
    apply(next)
  }
  function select(group: string) {
    if (group !== 'Профили') setOpen(false)
    update({ group, series: '', ...(group === 'Профили' ? {} : clearSizes) })
  }
  function clear() {
    setOpen(false)
    apply(new URLSearchParams(compact ? 'view=list' : ''))
  }
  const pool = searchDrawings(query, '').filter(d => !bookmarks || saved.has(d.slug))
  const matches = pool.filter(d => (!section || d.group === section) && matchesSize(d, params) &&
    (!series || (series === 'gost' ? !d.series : series === 'world' ? Boolean(d.series) : collection(d) === series)))
  return <Layout>
    <div className="drawing-library container mx-auto px-4 pt-5 pb-20 lg:px-8">
      <Breadcrumbs items={trail} />
      <Cover />
      {!query && !bookmarks && !section && <nav className="crane-links" aria-label="Крепления крановых рельсов">
        <strong>На балке в 3D</strong>
        {craneShortcuts.map(s => <Link key={s.slug} to={'/chertezhi/' + s.slug + '?vid=kreplenie' + (s.scene ? '&uzel=' + s.scene : '')}>{s.label}</Link>)}
      </nav>}
      <div className="drawing-search">
        <label><FiSearch aria-hidden />
          <input disabled={!ready} value={query} onChange={e => update({ q: e.target.value })} type="search" maxLength={96}
            placeholder="Марка, деталь или ГОСТ" aria-label="Поиск по чертежам" />
        </label>
        <button type="button" aria-expanded={open} aria-controls="rail-sizes" disabled={!ready} onClick={() => {
          if (!open && section && section !== 'Профили') select('Профили')
          setOpen(!open)
        }}><FiSliders aria-hidden />По размерам{sizing && !open && ' •'}</button>
        <button type="button" disabled={!ready} onClick={() => update({saved: bookmarks ? '' : '1'})} aria-pressed={bookmarks}>
          <FiBookmark aria-hidden />Избранное <small>{saved.size}</small>
        </button>
        <div className="drawing-view" role="group" aria-label="Отображение">
          <button type="button" aria-label="Плитка" disabled={!ready} aria-pressed={!compact} onClick={() => update({view:''})}><FiGrid /></button>
          <button type="button" aria-label="Список" disabled={!ready} aria-pressed={compact} onClick={() => update({view:'list'})}><FiList /></button>
        </div>
      </div>
      <div id="rail-sizes" hidden={!open}>
        <div className="size-controls">
          {fields.map(({ id, label, hint }) => <label key={id}>{label}, мм
            <input type="text" inputMode="decimal" maxLength={8} placeholder={hint} value={params.get(id) ?? ''}
              onChange={e => update({[id]:e.target.value,group:'Профили'})} />
          </label>)}
          <label>Расхождение
            <select value={params.get('tol') ?? ''} onChange={e => update({tol:e.target.value})}>
              <option value="">Точное значение</option>
              {['1','3','5'].map(n => <option value={n} key={n}>±{n} мм</option>)}
            </select>
          </label>
          <button type="button" onClick={() => update(clearSizes)}>Сбросить размеры</button>
        </div>
        <p>Можно заполнить одно поле. Расхождение используется только для поиска. Для РК ширина головки указана с выносом.</p>
      </div>
      <div className="draw-filters" role="group" aria-label="Раздел чертежей">
        {sections.map(name => <button key={name} type="button" disabled={!ready} aria-pressed={section === name}
          onClick={() => select(name)}>{name || 'Все'} <small>{pool.filter(d => !name || d.group === name).length}</small></button>)}
      </div>
      {(section === 'Профили' || open) && <div className="draw-filters series-filter" role="group" aria-label="Серии профилей">
        {filters.map(([id,title]) => <button key={id} type="button" disabled={!ready} aria-pressed={id === series}
          onClick={() => update({series:id,group:id ? '' : 'Профили'})}>{title}</button>)}
      </div>}
      {(query || section || bookmarks || sizing) && <div className="drawing-result">
        <span role="status">Найдено <strong>{matches.length}</strong>{sizing && !open && ' · По размерам'}</span>
        <button type="button" onClick={clear}><FiX /> Сбросить фильтры</button>
      </div>}
      {!matches.length && <div className="drawing-empty">
        <h2>{bookmarks && !saved.size ? 'В избранном пока нет чертежей' : 'Подходящих чертежей нет'}</h2>
        <p>{bookmarks && !saved.size ? 'Нажмите на закладку в карточке. Выбор сохраняется в этом браузере.' :
          sizing ? 'Увеличьте допустимое расхождение или оставьте один размер.' : 'Попробуйте другую марку или снимите фильтры.'}</p>
      </div>}
      {collections.map(({id,title}) => {
        const items = matches.filter(d => collection(d) === id)
        if (!items.length) return null
        return <section key={id} className="drawing-block">
          <h2>{title} <small>{items.length}</small></h2>
          {id === 'S' && <a className="atlas-guide" href="/drawings/album-s-uic54.pdf" download>
            <FiDownload aria-hidden /> Скачать альбом всех 8 профилей · PDF, 32 страницы
          </a>}
          {id === 'Узлы' && <Link className="atlas-guide" to="/atlas">Атлас скреплений <FiArrowRight /></Link>}
          <div className={'drawing-entries' + (compact ? ' as-list' : '')}>
            {items.map(d => <Entry key={d.slug} d={d} query={query} saved={saved.has(d.slug)} />)}
          </div>
        </section>
      })}
    </div>
  </Layout>
}
