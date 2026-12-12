import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { FiArrowDown, FiArrowLeft, FiArrowRight, FiBriefcase, FiCheck, FiClipboard, FiCrosshair, FiLayers, FiPackage, FiPaperclip, FiPlus, FiSearch, FiSend, FiTool, FiX } from 'react-icons/fi'
import { Layout } from '@/widgets/Layout'
import { groups, guides, matchesService, type ServiceGuide } from '@/entities/service/model/guide'
import { useServices } from '@/entities/service/model/hooks/useServices'
import { ServiceListItem } from '@/entities/service/ui/ServiceListItem'
import { useService } from '@/entities/service/model/hooks/useService'
import { ServicePage } from '../service/ServicePage'
import { Photo, QuickView, ServiceDetails, Zoom } from './ServiceDetails'
import { ServiceOrder } from './ServiceOrder'
import './services.css'

const groupIcons = [FiLayers, FiLayers, FiCrosshair, FiPackage, FiTool]
const cover = guides.find(x => x.key === 'grind')!

export function ServicesPage() {
  const { slug } = useParams()
  const { services } = useServices()
  const { service, notFound, error } = useService(slug)
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState(0)
  const [quick, setQuick] = useState<ServiceGuide>()
  const [zoom, setZoom] = useState<ServiceGuide>()
  const [selected, setSelected] = useState<ServiceGuide[]>([])
  const [note, setNote] = useState('')
  const [open, setOpen] = useState(false)
  const [hint, setHint] = useState('')
  const lastCard = useRef<{ key: string; top: number } | null>(null)
  const search = useRef<HTMLInputElement>(null)
  const active = guides.find(item => item.slug === slug)
  const list = guides.filter(item => matchesService(item, group, query))
  const additional = services.filter(item => !guides.some(x => item.slug === x.slug))
  const extra = additional.filter(item => !group && item.title.toLowerCase().includes(query.trim().toLowerCase()))
  const [previousSlug, setPreviousSlug] = useState(slug)
  if (slug !== previousSlug) {
    setPreviousSlug(slug)
    setQuick(undefined)
    setZoom(undefined)
    setOpen(false)
  }
  useEffect(() => {
    if (!slug && lastCard.current) {
      const { key, top } = lastCard.current
      lastCard.current = null
      const frame = requestAnimationFrame(() => {
        const card = document.querySelector<HTMLElement>('#card-' + key + ' .visual')
        card?.focus({ preventScroll: true })
        window.scrollTo({ top, behavior: 'instant' })
        if (card && (card.getBoundingClientRect().bottom < 100 || card.getBoundingClientRect().top > innerHeight))
          card.scrollIntoView({ block: 'center', behavior: 'instant' })
      })
      return () => cancelAnimationFrame(frame)
    }
  }, [slug])

  // Оставляем обычную страницу для будущих услуг, добавленных через админку.
  if (slug && (!active || notFound || error)) return <ServicePage />

  function remember(item: ServiceGuide) {
    lastCard.current = { key: item.key, top: window.scrollY }
  }
  function toggle(item: ServiceGuide) {
    setSelected(prev => prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item])
  }
  function order(item?: ServiceGuide, example = false) {
    setQuick(undefined)
    setHint('')
    if (item && !selected.includes(item)) toggle(item)
    if (item && example) {
      const next = [note.trimEnd(), item.sample].filter(Boolean).join('\n\n')
      if (note.includes(item.sample)) setHint('Пример уже добавлен. Проверьте данные.')
      else if (next.length > 4000) setHint('Пример не поместился. Исходный текст сохранён.')
      else {
        setNote(next)
        setHint('Уточните размеры, количество и адрес в примере.')
      }
    }
    setOpen(true)
  }

  return (
    <Layout>
      <div className="svc">
        <nav className="wrap svc-bar" aria-label="Навигация по услугам">
          {active ? <div className="crumbs">
            <Link to="/services"><FiArrowLeft /> Все услуги</Link>
            <span aria-hidden="true">/</span><span>{groups[active.group]}</span>
          </div> : <div className="crumbs"><Link to="/">Главная</Link><span>/</span><span>Услуги</span></div>}
          <button className="basket" aria-label={'Моя заявка, выбрано ' + selected.length} onClick={() => order()}>
            <FiBriefcase /><span>Моя заявка</span><b className={selected.length ? 'active' : ''}>{selected.length}</b>
          </button>
        </nav>
        {active ? <ServiceDetails item={active} source={service} order={order} enlarge={setZoom} chosen={selected.includes(active)} /> : <>
          <section className="hero wrap">
            <Photo item={cover} className="scene" sizes="(max-width:660px) 100vw, 860px" />
            <div className="shade" /><img className="accent" src="/price-mark.svg" alt="ПроРельс" aria-hidden="true" />
            <div className="lead">
              <h1>Услуги для ЖД<br />и крановых путей</h1>
              <p>Подберём материалы по проекту, изготовим детали по чертежу и подготовим рельсы к монтажу.</p>
              <div className="actions">
                <button className="primary" onClick={() => order()}><FiPaperclip />Собрать заявку</button>
                <a href="#services">Выбрать услугу <FiArrowDown /></a>
                <Link to="/proizvodstvo">Наше производство <FiArrowRight /></Link>
              </div>
            </div>
            <span className="stamp">#ПроРельс</span>
          </section>
          <section className="wrap" id="services" aria-label="Услуги">
            <div className="filters">
              <div className="tabs" role="group" aria-label="Категории услуг">
                {groups.map((label, index) => <button key={label} aria-pressed={group === index} onClick={() => setGroup(index)}>
                  {label}<small>{index ? guides.filter(x => x.group === index).length : guides.length + additional.length}</small>
                </button>)}
              </div>
              <div className="search"><FiSearch />
                <input ref={search} type="search" autoComplete="off" placeholder="Найти услугу" aria-label="Поиск по услугам"
                  value={query} onChange={event => setQuery(event.target.value)} />
                {query && <button aria-label="Очистить поиск" onClick={() => { setQuery(''); search.current?.focus() }}><FiX /></button>}
              </div>
            </div>
            <div className="sr-only" aria-live="polite">Найдено услуг — {list.length + extra.length}</div>
            <div id="grid">
              {list.map((item, index) => {
                const Icon = groupIcons[item.group]
                const added = selected.includes(item)
                return <article className="card" id={'card-' + item.key} key={item.key}>
                  <Link className="visual" to={'/services/' + item.slug} onClick={() => remember(item)} aria-label={'Страница услуги «' + item.title + '»'}>
                    <Photo item={item} lazy={index > 2} sizes="(max-width:660px) 93vw, (max-width:990px) 46vw, (max-width:1400px) 30vw, 412px" />
                    <span className="label"><Icon />{groups[item.group]}</span><span className="view-service"><FiArrowRight /></span>
                  </Link>
                  <div className="cbody">
                    <h3><button aria-haspopup="dialog" onClick={() => setQuick(item)}>{item.title}</button></h3>
                    <p>{item.description}</p>
                    <div className="card-end">
                      <button className="more" aria-haspopup="dialog" onClick={() => setQuick(item)}>Подробнее <FiArrowRight /></button>
                      <button className="add" aria-pressed={added} onClick={() => toggle(item)}>
                        {added ? <><FiCheck />В заявке</> : <><FiPlus />В заявку</>}
                      </button>
                    </div>
                  </div>
                </article>
              })}
            </div>
            {extra.map(s => <ServiceListItem key={s.id} service={s} />)}
            {!list.length && !extra.length && <div className="empty">
              <h2>Такой услуги в списке нет</h2><p>Попробуйте другое название или опишите задачу в заявке.</p>
              <div className="actions">
                <button className="plain" onClick={() => { setGroup(0); setQuery(''); search.current?.focus() }}>Сбросить фильтры</button>
                <button className="primary" onClick={() => order()}>Описать задачу</button>
              </div>
            </div>}
          </section>
        </>}
        <OrderingHelp />
        {quick && <QuickView item={quick} order={order} enlarge={setZoom} remember={remember} close={() => setQuick(undefined)} />}
        {zoom && <Zoom item={zoom} close={() => setZoom(undefined)} />}
        <ServiceOrder options={guides} open={open} close={() => setOpen(false)} selected={selected} toggle={toggle}
          note={note} changeNote={setNote} hint={hint} reset={() => { setSelected([]); setNote(''); setHint('') }}
          serviceId={selected.length === 1 ? services.find(s => s.slug === selected[0].slug)?.id ??
            (service?.slug === selected[0].slug ? service.id : undefined) : undefined} />
      </div>
    </Layout>
  )
}

function OrderingHelp() {
  return <>
    <section className="wrap" id="how">
      <h2>Как заказать</h2>
      <div className="steps">
        <div><FiClipboard /><h3>Выберите услуги</h3><p>Соберите несколько работ в одну заявку. Например, резку и сверление под накладки.</p></div>
        <div><FiPaperclip /><h3>Приложите материалы</h3><p>Добавьте ведомость или чертёж в PDF. В карточке каждой услуги есть подсказки для расчёта.</p></div>
        <div><FiSend /><h3>Отправьте заявку</h3><p>Укажите телефон и отправьте заявку с сайта. Фотографии и несколько файлов можно прислать на <a href="mailto:zakaz@prorelsa.ru">zakaz@prorelsa.ru</a>.</p></div>
      </div>
    </section>
    <section className="wrap questions" id="faq">
      <div><h2>Частые вопросы</h2><p>О подборе, обработке и поставках</p></div>
      <div>
        <details><summary>Что делать, если неизвестна марка рельса? <FiPlus /></summary><p>Выберите подбор по фото. Пришлите снимок торца, укажите высоту рельса, ширину головки и подошвы. Предварительно сравнить профили можно в <Link to="/chertezhi">справочнике чертежей</Link>.</p></details>
        <details><summary>Можно ли привезти свои рельсы? <FiPlus /></summary><p>Для резки принимаем материал заказчика. Укажите профиль, количество и длину рельсов. Остальные операции и условия передачи партии согласуем отдельно.</p></details>
        <details><summary>Можно ли заказать поставку вместе с обработкой? <FiPlus /></summary><p>Да. Выберите комплектацию, добавьте нужные виды обработки и приложите общую спецификацию. В комментарии укажите, какие операции нужны для каждой позиции.</p></details>
        <details><summary>Как отправить несколько файлов? <FiPlus /></summary><p>В заявке выберите файлы и скачайте архив. Прикрепите его к письму на <a href="mailto:zakaz@prorelsa.ru">zakaz@prorelsa.ru</a>. Через форму на сайте можно отправить один документ до 10 МБ.</p></details>
      </div>
    </section>
  </>
}
