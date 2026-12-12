import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { FiArrowRight, FiArrowUpRight, FiCheck, FiMaximize, FiPlus, FiX } from 'react-icons/fi'
import { guides, groups, type ServiceGuide } from '@/entities/service/model/guide'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { UploadImg } from '@/shared/ui/UploadImg'
import type { PageData } from '@/shared/seo/route-data'

interface Actions {
  item: ServiceGuide
  order: (item: ServiceGuide, example?: boolean) => void
  enlarge: (item: ServiceGuide) => void
}

export function Photo({ item, sizes, id, alt, lazy, className }: {
  item: ServiceGuide; sizes: string; id?: string; alt?: string; lazy?: boolean; className?: string
}) {
  return <UploadImg src={getImageUrl(item.image)} sizes={sizes} alt={alt ?? item.title}
    id={id} className={className} loading={lazy ? 'lazy' : 'eager'} />
}

export function ServiceDialog({ id, title, children, close, shape }: {
  id: string; title: string; children: ReactNode; close: () => void; shape?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dlg = ref.current!
    dlg.showModal()
    return () => dlg.close()
  }, [])
  return <dialog id={id} ref={ref} data-shape={shape} aria-label={title} onCancel={event => { event.preventDefault(); close() }}
    onClick={event => {
      if (event.target !== event.currentTarget) return
      const r = event.currentTarget.getBoundingClientRect()
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close()
    }}>
    <button className="close" type="button" aria-label="Закрыть" onClick={close}><FiX /></button>
    {children}
  </dialog>
}

export function Zoom({ item, close }: { item: ServiceGuide; close: () => void }) {
  return <ServiceDialog id="zoom" title={item.title} close={close}>
    <button className="zoom-out" type="button" aria-label="Уменьшить фотографию" onClick={close}>
      <Photo item={item} sizes="100vw" />
    </button>
  </ServiceDialog>
}

function useShape(slug: string, id: string) {
  const [shape, setShape] = useState('landscape')
  useEffect(() => {
    const img = document.getElementById(id) as HTMLImageElement
    function measure() {
      const ratio = img.naturalWidth / img.naturalHeight
      setShape(ratio < .58 ? 'narrow' : ratio < .95 ? 'portrait' : ratio < 1.23 ? 'square' : 'landscape')
    }
    if (img.complete) measure()
    img.addEventListener('load', measure)
    return () => img.removeEventListener('load', measure)
  }, [slug, id])
  return shape
}

export function QuickView({ item, order, enlarge, remember, close }: Actions & {
  remember: (item: ServiceGuide) => void; close: () => void
}) {
  const route = '/services/' + item.slug
  const shape = useShape(item.slug, 'info-photo')
  return <ServiceDialog id="info" title={item.title} close={close} shape={shape}>
    <div className="info-panel">
      <div className="info-heading"><div className="tag">{groups[item.group]}</div><h2>{item.title}</h2></div>
      <div className="info-main">
        <div className="pan-photo">
          <Link id="photo-target" to={route} onClick={() => remember(item)} aria-label={'Страница услуги «' + item.title + '»'}>
            <Photo id="info-photo" item={item} sizes="(max-width:860px) 95vw, 700px" />
          </Link>
          <button id="enlarge" onClick={() => enlarge(item)}><FiMaximize />Увеличить</button>
        </div>
        <div className="pad">
          <p id="info-desc">{item.detail}</p><h3>Что прислать для расчёта</h3>
          <ul id="needs">{item.ask.map(text => <li key={text}>{text}</li>)}</ul>
          <div className="outcome"><strong>Что получите</strong><p>{item.result}</p></div>
        </div>
      </div>
      <div className="panel-foot">
        <Link id="reference" to={route} onClick={() => remember(item)}>Страница услуги <FiArrowRight /></Link>
        <button className="plain" onClick={close}>Все услуги</button>
        <button className="primary" onClick={() => order(item)}>Добавить в заявку</button>
      </div>
    </div>
  </ServiceDialog>
}

export function ServiceDetails({ item, order, enlarge, chosen, source }: Actions & {
  chosen: boolean; source: PageData['service'] | null
}) {
  const shape = useShape(item.slug, 'service-photo')
  return <article id="service-view" className="wrap" data-shape={shape}>
    <div className="service-lead">
      <div className="service-picture">
        <button id="service-link" type="button" aria-label="Увеличить фотографию услуги" aria-haspopup="dialog" onClick={() => enlarge(item)}>
          <Photo item={item} id="service-photo" sizes="(max-width:880px) 94vw, (max-width:1400px) 50vw, 690px" />
          <span id="enlarge-page"><FiMaximize />Увеличить</span>
        </button>
      </div>
      <div className="service-intro">
        <h1 id="service-title">{item.title}</h1>
        <p id="service-description">{item.detail}</p>
        <div className="service-actions">
          <button className="primary" id="service-order" onClick={() => order(item)}>
            {chosen ? <><FiCheck />Открыть заявку</> : <><FiPlus />Добавить в заявку</>}
          </button>
          {item.reference && <Link id="service-reference" to={item.reference.href}>{item.reference.label}<FiArrowUpRight /></Link>}
        </div>
        <div className="service-result"><strong><FiCheck /> Что получите</strong><p>{item.result}</p></div>
      </div>
    </div>
    <div className="service-details">
      <section>
        <h2>Что входит в услугу</h2>
        <ol id="service-steps">{item.steps.map(([title, body]) =>
          <li key={title}><h3>{title}</h3><p>{body}</p></li>)}</ol>
        {!item.reference && source && (source.fullDescription || source.features?.length > 0) &&
          <details className="full" key={item.slug}>
            <summary>Подробное описание услуги <FiPlus /></summary>
            {source.fullDescription && <p>{source.fullDescription}</p>}
            {source.features?.length > 0 && <ul>{source.features.map(feature => <li key={feature}>{feature}</li>)}</ul>}
          </details>}
      </section>
      <aside className="brief">
        <h2>Что прислать для расчёта</h2>
        <ul id="service-needs">{item.ask.map(text => <li key={text}>{text}</li>)}</ul>
        <div className="sample">
          <strong>Пример заявки</strong><p>{item.sample}</p>
          <button id="use-sample" onClick={() => order(item, true)}>Взять за основу <FiArrowRight /></button>
        </div>
      </aside>
    </div>
    <section className="related"><h2>С этой услугой можно заказать</h2>
      <div id="related-items">{item.related.map(key => {
        const other = guides.find(x => x.key === key)!
        return <Link key={key} to={'/services/' + other.slug}>
          <Photo item={other} sizes="88px" lazy /><span>{other.title}</span><FiArrowRight />
        </Link>
      })}</div>
    </section>
  </article>
}
