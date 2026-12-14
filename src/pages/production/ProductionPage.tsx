import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { FiArrowDown, FiArrowLeft, FiArrowRight, FiArrowUpRight, FiCheck, FiChevronRight, FiClipboard, FiFileText, FiMaximize2, FiPaperclip, FiPlus } from 'react-icons/fi'
import { cover, directions, findProduction, productionPath, productionUrl, type Direction } from '@/entities/production/directions'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { UploadImg } from '@/shared/ui/UploadImg'
import { Layout } from '@/widgets/Layout'
import { NotFoundPage } from '../not-found/NotFoundPage'
import { ServiceOrder } from '../services/ServiceOrder'
import { ServiceDialog } from '../services/ServiceDetails'
import '../services/services.css'
import './production.css'

const filters = ['Все', 'Детали пути', 'Крепёж', 'Рельсы']
const documents = [
  {
    label: 'Есть чертёж',
    heading: 'Приложите актуальный лист',
    text: 'Проверьте, что видны обозначение детали, размеры, допуски и материал. Для разных исполнений укажите количество по каждому номеру чертежа.',
    button: 'Приложить чертёж',
  },
  {
    label: 'Есть только образец',
    heading: 'Покажите деталь и место установки',
    text: 'Сделайте фото детали сверху и сбоку, положите рядом линейку. Добавьте общий вид узла и подпишите известные размеры. Уточним, какие замеры понадобятся для эскиза.',
    button: 'Описать образец',
  },
  {
    label: 'Есть спецификация',
    heading: 'Соберите позиции одного объекта',
    text: 'Укажите наименование, обозначение, количество и единицу измерения по каждой строке. Отметьте, для каких изделий нужна обработка и куда доставить готовую партию.',
    button: 'Приложить ведомость',
  },
]

function coverStyle(item: Direction) {
  if (item.drawingAlt) return ' pf-drawing'
  return item.photo ? ' pf-photo' : ''
}

function Picture({ image, alt, sizes, lazy }: { image: string; alt: string; sizes: string; lazy?: boolean }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <span className="pf-empty"><FiFileText /> {alt}</span>
  return <UploadImg src={getImageUrl(image)} alt={alt} sizes={sizes} loading={lazy ? 'lazy' : 'eager'} onFailed={() => setFailed(true)} />
}

function HowToOrder({ start }: { start: () => void }) {
  const [mode, setMode] = useState(0)
  const current = documents[mode]
  return <section className="pf-help">
    <div>
      <h2>Что прислать для расчёта</h2>
      <div role="group" aria-label="Что у вас есть">
        {documents.map((doc, i) => <button key={doc.label} aria-pressed={mode === i} onClick={() => setMode(i)}>
          {doc.label}<FiChevronRight />
        </button>)}
      </div>
    </div>
    <div aria-live="polite">
      <h3>{current.heading}</h3>
      <p>{current.text}</p>
      <button className="pf-primary" onClick={start}><FiPaperclip /> {current.button}</button>
    </div>
  </section>
}

type Actions = {
  selected: Direction[]
  toggle: (item: Direction) => void
  order: (item?: Direction, example?: boolean) => void
}

function Overview({ selected, toggle, order }: Actions) {
  const [category, setCategory] = useState(filters[0])
  const matches = (value: string) => directions.filter(item => value === filters[0] || value === item.category)
  return <>
    <section className="pf-hero">
      <Picture image={cover} alt="Резка рельса в размер" sizes="(max-width: 720px) 100vw, 880px" />
      <div className="pf-lead">
        <h1>Наше производство</h1>
        <p>Изготавливаем детали для железнодорожных и крановых путей. Обрабатываем рельсы по размерам заказчика.</p>
        <div className="pf-actions">
          <button className="pf-primary" onClick={() => order()}><FiPaperclip />Прислать чертёж</button>
          <a href="#directions">Выбрать изделие <FiArrowDown /></a>
        </div>
      </div>
    </section>
    <section id="directions" aria-labelledby="pf-heading">
      <div className="pf-bar">
        <h2 id="pf-heading">Что мы изготавливаем</h2>
        <div className="pf-tabs" role="group" aria-label="Направления производства">
          {filters.map(filter => <button key={filter} onClick={() => setCategory(filter)} aria-pressed={filter === category}>
            {filter} <span>{matches(filter).length}</span>
          </button>)}
        </div>
      </div>
      <div className="pf-grid">
        {matches(category).map(item => {
          const chosen = selected.includes(item)
          return <article key={item.key} className={chosen ? 'pf-card pf-selected' : 'pf-card'}>
            <Link to={productionUrl(item)} aria-label={item.title}>
              <div className={'pf-image' + coverStyle(item)}>
                <Picture image={item.image} alt={item.drawingAlt ?? item.title} sizes="(max-width: 590px) 91vw, (max-width: 1120px) 46vw, (max-width: 1530px) 30vw, 455px" />
              </div>
              <h3>{item.title}</h3>
              <p>{item.caption}</p>
            </Link>
            <div className="pf-card-actions">
              <Link to={productionUrl(item)} aria-label={'Подробнее · ' + item.title}>Подробнее <FiArrowRight /></Link>
              <button onClick={() => toggle(item)} aria-pressed={chosen} aria-label={(chosen ? 'Убрать из заявки · ' : 'В заявку · ') + item.title}>
                {chosen ? <><FiCheck />В заявке</> : <><FiPlus />В заявку</>}
              </button>
            </div>
          </article>
        })}
      </div>
    </section>
    <HowToOrder start={() => order()} />
  </>
}

function Details({ item, order, selected, toggle }: Actions & { item: Direction }) {
  const [zoom, setZoom] = useState(false)
  const chosen = selected.includes(item)
  return <>
    <section className="pf-detail">
      <button type="button" className={'pf-image pf-zoom' + coverStyle(item)}
        aria-label="Увеличить изображение" onClick={() => setZoom(true)}>
        <Picture image={item.image} alt={item.drawingAlt ?? item.title} sizes="(max-width: 840px) 95vw, 620px" />
        <span><FiMaximize2 /></span>
      </button>
      <div className="pf-intro">
        <Link to={productionPath}><FiArrowLeft />Все направления</Link>
        <h1>{item.title}</h1>
        <p>{item.summary}</p>
        <div className="pf-actions">
          <button className="pf-primary" onClick={() => order(item)}><FiPaperclip />Запросить расчёт</button>
          <button aria-pressed={chosen} onClick={() => toggle(item)}>
            {chosen ? <><FiCheck />В заявке</> : <><FiPlus />В общую заявку</>}
          </button>
        </div>
      </div>
    </section>
    <section className="pf-brief">
      <div>
        <h2>Что учесть при заказе</h2>
        <p>{item.detail}</p>
        <p className="pf-tip">{item.hint}</p>
        <Link to={item.related.url}>{item.related.title}<FiArrowUpRight /></Link>
      </div>
      <div>
        <h2>Что указать для расчёта</h2>
        <ul>{item.ask.map(need => <li key={need}><FiCheck />{need}</li>)}</ul>
        <button onClick={() => order(item, true)}><FiFileText />Заполнить по примеру</button>
      </div>
    </section>
    <section className="pf-examples">
      <h2>{item.examplesTitle ?? 'Примеры из каталога'}</h2>
      <div className="pf-grid">{item.examples.map(example =>
        <Link key={example.url} to={example.url} className="pf-card" aria-label={[example.sku, example.title].filter(Boolean).join(' · ')}>
          <div className={'pf-image' + (!example.sku ? ' pf-photo' : '')}>
            <Picture image={example.image} alt={example.title} sizes="(max-width: 590px) 90vw, 345px" lazy />
          </div>
          {example.sku && <small>{example.sku}</small>}
          <h3>{example.title} <FiArrowUpRight /></h3>
        </Link>)}</div>
    </section>
    {zoom && <div className="svc">
      <ServiceDialog id="zoom" title={item.title} close={() => setZoom(false)}>
        <button className="zoom-out" type="button" aria-label="Свернуть изображение" onClick={() => setZoom(false)}>
          <Picture image={item.image} alt={item.drawingAlt ?? item.title} sizes="100vw" />
        </button>
      </ServiceDialog>
    </div>}
  </>
}

export function ProductionPage() {
  const { pathname } = useLocation()
  const path = pathname.replace(/\/$/, '')
  const active = findProduction(path)
  const [selected, setSelected] = useState<Direction[]>([])
  const [note, setNote] = useState('')
  const [open, setOpen] = useState(false)
  if (!active && path !== productionPath) return <NotFoundPage />

  function toggle(item: Direction) {
    if (selected.includes(item)) {
      // Убираем только неизменённый текст примера, сохраняя ввод заказчика.
      setNote(text => text.split('\n').filter(line => line !== item.sample).join('\n'))
    }
    setSelected(list => list.includes(item) ? list.filter(i => i !== item) : [...list, item])
  }
  function order(item?: Direction, example?: boolean) {
    if (item && !selected.includes(item)) setSelected(list => [...list, item])
    if (item && example && !note.includes(item.sample)) {
      setNote(text => [text.trim(), item.sample].filter(Boolean).join('\n'))
    }
    setOpen(true)
  }
  const actions = { selected, toggle, order }
  return <Layout>
    <div className="pf-page">
      <div className="pf-wrap">
        <div className="pf-top">
          <nav aria-label="Хлебные крошки">
            <Link to="/">Главная</Link><FiChevronRight />
            {active ? <><Link to={productionPath}>Наше производство</Link><FiChevronRight /><span>{active.title}</span></> : <span>Наше производство</span>}
          </nav>
          <button className="pf-order" onClick={() => order()}><FiClipboard />Моя заявка <b>{selected.length}</b></button>
        </div>
        {active ? <Details key={active.key} item={active} {...actions} /> : <Overview {...actions} />}
        {selected.length > 0 && !open && <div className="pf-dock">
          <button className="pf-primary" onClick={() => order()}>К заявке · {selected.length} <FiArrowRight /></button>
        </div>}
      </div>
      <div className="svc">
        <ServiceOrder production options={directions} selected={selected} toggle={toggle}
          open={open} close={() => setOpen(false)} note={note} changeNote={setNote}
          hint={selected.length ? 'Укажите обозначения изделий, размеры и требования из проекта.' : 'Можно приложить ведомость или описать задачу своими словами.'}
          reset={() => { setSelected([]); setNote('') }} />
      </div>
    </div>
  </Layout>
}
