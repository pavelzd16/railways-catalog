import { useState, useSyncExternalStore } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiCheck, FiLink, FiMessageSquare, FiSearch, FiX } from 'react-icons/fi'
import { Layout } from '@/widgets/Layout'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { archive, archiveMonth, findNews, months, newsDate, newsImage, newsPath, newsUrl, selectNews, topics } from '@/entities/news/archive'
import type { NewsItem } from '@/entities/news/news'
import { NotFoundPage } from '../not-found/NotFoundPage'
import { Comments } from '@/features/comments/Comments'
import './news.css'

const subscribe = () => () => {}
const home = { label: 'Главная', href: '/' }
const newsCrumb = { label: 'Новости #ПроРельсы', href: newsPath }

function Cover({ item, large, first }: { item: NewsItem; large?: boolean; first?: boolean }) {
  return <img className="prn-art" src={newsImage(item)}
    srcSet={newsImage(item, true) + ' 600w, ' + newsImage(item) + ' 1200w'}
    sizes={large ? '(min-width: 760px) 750px, 100vw' : '(min-width: 1030px) 430px, (min-width: 640px) 48vw, 100vw'}
    alt={'Иллюстрация. ' + item.alt} width={1200} height={800}
    fetchPriority={first ? 'high' : 'auto'} loading={first ? 'eager' : 'lazy'} decoding="async" />
}

function Dateline({ item }: {item: NewsItem}) {
  return <div className="prn-byline">
    <time dateTime={item.date}>{newsDate(item.date)}</time>
    <span>{item.topic}</span>
  </div>
}

function Brief({ item }: { item: NewsItem }) {
  return <p className="prn-brief"><strong>Главное</strong>{item.lead}</p>
}

function NewsCard({ item, lead = false, back }: { item: NewsItem; lead?: boolean; back?: string }) {
  return (
    <article className={lead ? 'prn-card prn-lead' : 'prn-card'}>
      <Cover item={item} large={lead} first={lead} />
      <div className="prn-copy">
        <Dateline item={item} />
        <h2><Link to={newsUrl(item)} state={{ newsBack: back }} aria-description={item.lead}>{item.title}</Link></h2>
        <Brief item={item} />
        <div className="prn-actions">
          {lead && <span className="prn-go" aria-hidden>Читать новость <FiArrowRight /></span>}
          <Link className="prn-respond" to={newsUrl(item) + '#comments'} state={{ newsBack: back }}
            aria-label={'Оставить комментарий к новости «' + item.title + '»'}>
            <FiMessageSquare aria-hidden /> Оставить комментарий
          </Link>
        </div>
      </div>
    </article>
  )
}

export function NewsArchive() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false)
  const [params, setParams] = useSearchParams()
  const topic = topics.find(t => t === params.get('topic')) ?? ''
  const month = months.find(m => m === params.get('month')) ?? ''
  const q = params.get('q') ?? ''
  const results = selectNews(q, month, topic)
  const active = Boolean(topic || month || q)
  const { search } = useLocation()
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true, preventScrollReset: true })
  }
  const reset = <button className="prn-clear" type="button" onClick={() => setParams({}, { replace: true })}>Сбросить фильтры</button>

  return (
    <Layout>
      <div className="container mx-auto px-4 prn">
        <Breadcrumbs items={[home, newsCrumb]} />
        <div className="prn-header">
          <h1>НОВОСТИ <span>#ПроРельсы</span></h1>
          <div className="prn-search">
            <FiSearch aria-hidden />
            <input type="search" aria-label="Поиск по новостям" placeholder="Тема, город или ГОСТ" disabled={!ready}
              value={q} onChange={e => filter('q', e.target.value)} />
            {q && <button aria-label="Очистить поиск" onClick={() => filter('q', '')}><FiX /></button>}
          </div>
        </div>
        <div className="prn-tools">
          <div className="prn-tabs" role="group" aria-label="Темы новостей">
            {['', ...topics].map(t => <button key={t} type="button" disabled={!ready} aria-pressed={t === topic}
              onClick={() => filter('topic', t)}>{t || 'Все новости'}</button>)}
          </div>
          <select aria-label="Месяц публикации" value={month} disabled={!ready} onChange={e => filter('month', e.target.value)}>
            <option value="">Все месяцы</option>
            {months.map(m => <option value={m} key={m}>{archiveMonth(m)}</option>)}
          </select>
        </div>
        <div className="prn-count">
          <span aria-live="polite">{active ? 'Найдено ' + results.length + ' из ' + archive.length : 'Даты указаны по публикациям источников'}</span>
          {active && reset}
        </div>
        {results.length === 0 ? <div className="prn-empty"><h2>Ничего не найдено</h2><p>Попробуйте другой запрос или выберите все месяцы.</p></div> : <>
          {!active && <NewsCard item={results[0]} lead back={search} />}
          <div className="prn-grid">
            {results.slice(active ? 0 : 1).map(item => <NewsCard key={item.slug} item={item} back={search} />)}
          </div>
        </>}
      </div>
    </Layout>
  )
}

function CopyLink() {
  const [state, setState] = useState<'idle' | 'copied' | 'select'>('idle')
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.origin + window.location.pathname)
      setState('copied')
    } catch { setState('select') }
  }
  return <div className="prn-share">
    <button type="button" onClick={copy} aria-live="polite">
      {state === 'copied' ? <><FiCheck aria-hidden /> Ссылка скопирована</> : <><FiLink aria-hidden /> Скопировать ссылку</>}
    </button>
    {state === 'select' && <input aria-label="Ссылка на новость" autoFocus readOnly value={window.location.origin + window.location.pathname} onFocus={e => e.currentTarget.select()} />}
  </div>
}

export function NewsPage() {
  const { pathname, state } = useLocation()
  const item = findNews(pathname)
  if (!item) return <NotFoundPage />
  const back = typeof state?.newsBack === 'string' && state.newsBack.startsWith('?') ? state.newsBack : ''
  const other = archive.filter(n => n !== item).sort((a, b) => Number(b.topic === item.topic) - Number(a.topic === item.topic)).slice(0, 3)
  return (
    <Layout>
      <div className="container mx-auto px-4 prn">
        <Breadcrumbs items={[home, { ...newsCrumb, href: newsPath + back }, { label: item.title }]} />
        <article className="prn-article">
          <Dateline item={item} />
          <h1>{item.title}</h1>
          <Brief item={item} />
          <figure>
            <Cover item={item} large first />
            <figcaption>Иллюстрация #ПроРельс</figcaption>
          </figure>
          {item.body.map(p => <p key={p}>{p}</p>)}
          {item.related && <Link className="prn-more" to={item.related[1]}>{item.related[0]} <FiArrowRight aria-hidden /></Link>}
          <aside className="prn-source">
            <strong>Публикация от {newsDate(item.date)}</strong>
            <a href={item.source} rel="noopener noreferrer" target="_blank">{item.media} <FiArrowUpRight aria-hidden /></a>
            {item.reference && <a href={item.reference[1]} rel="noopener noreferrer" target="_blank">{item.reference[0]} <FiArrowUpRight aria-hidden /></a>}
          </aside>
          <div className="prn-bottom">
            <Link to={newsPath + back}><FiArrowLeft aria-hidden /> К новостям</Link>
            <CopyLink key={item.slug} />
          </div>
        </article>
        <Comments kind="news" id={item.slug} />
        <h2 className="prn-others">Другие новости</h2>
        <div className="prn-grid">{other.map(n => <NewsCard key={n.slug} item={n} back={back} />)}</div>
      </div>
    </Layout>
  )
}
