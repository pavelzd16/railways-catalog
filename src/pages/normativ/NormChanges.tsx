import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { FiExternalLink, FiSearch } from 'react-icons/fi'
import { normalizeCode } from '@/entities/normativ/lib/norm-code'
import { changeGroups, changesFor, changeTopics } from '@/entities/normativ/lib/norm-changes'
import { normEvents } from '@/entities/normativ/lib/norm-events'
import { formatIntroducedAt } from '@/entities/normativ/lib/norm-labels'

export function NormChanges({ slugs, search }: { slugs: Map<string, string>; search: string }) {
  const params = new URLSearchParams(search)
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [group, setGroup] = useState<string>(() => changeGroups.find((g) => g === params.get('group')) ?? '')
  const [topic, setTopic] = useState(() => changeTopics.find((t) => t === params.get('topic')) ?? '')
  const [limit, setLimit] = useState(12)
  const rows = changesFor(query, group, topic)
  useEffect(() => {
    const url = new URLSearchParams({ changes: '1' })
    if (query.trim()) url.set('q', query)
    if (group) url.set('group', group)
    if (topic) url.set('topic', topic)
    try { window.history.replaceState(window.history.state, '', '/normativ?' + url) } catch { /* Поиск работает и без истории. */ }
  }, [query, group, topic])
  const clear = () => { setGroup(''); setTopic(''); setQuery(''); setLimit(12) }
  const doc = (code: string) => {
    const slug = slugs.get(normalizeCode(code))
    return slug ? <Link to={'/normativ/' + encodeURIComponent(slug)}>{code}</Link> : code
  }

  return (
    <section aria-label="Изменения документов" className="norm-changes">
      <div className="mb-5">
        <h2 className="mb-1 text-xl font-bold">С 12 июня по 12 декабря 2026 года</h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Выборка из реестра Росстандарта. Включены вступившие в силу изменения и решения о будущих переходах.
          Для поиска замены подойдёт и прежнее обозначение.
        </p>
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative min-w-0 flex-[2_1_300px]">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input type="search" className="h-12 w-full rounded-lg border border-border bg-background pl-10 pr-4"
            aria-label="Поиск по изменениям" placeholder="Номер, название или приказ"
            value={query} onChange={(e) => { setQuery(e.target.value); setLimit(12) }} />
        </label>
        <select aria-label="Тематика" className="h-12 min-w-0 flex-[1_1_215px] rounded-lg border border-border bg-background px-3"
          value={topic} onChange={(e) => { setTopic(e.target.value); setLimit(12) }}>
          <option value="">Все темы</option>
          {changeTopics.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Вид изменения">
        {['', ...changeGroups].map((g) =>
          <button key={g} type="button" className="normativ-filter" aria-pressed={group === g}
            onClick={() => { setGroup(g); setLimit(12) }}>{g || 'Все события'}</button>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border py-3 text-sm">
        <span aria-live="polite">Найдено {rows.length} из {normEvents.length}</span>
        {(query || group || topic) && <button className="font-bold underline" onClick={clear}>Сбросить фильтры</button>}
      </div>
      {!rows.length && <p className="py-8 text-center">В этой подборке нет совпадений. Попробуйте указать только номер документа.</p>}
      <ol className="grid gap-3">
        {rows.slice(0, limit).map((event) => {
          const pending = event.effective > event.recorded
          const type = event.previous ? 'replaced' : event.kind.startsWith('Отмена') || event.kind.startsWith('Утрата') ? 'cancelled' : 'active'
          return (
            <li className="norm-change" key={event.path}>
              <div>
                <span className={'normativ-chip normativ-chip--' + type}>{event.kind}</span>
                <p className="mt-2 text-sm text-muted-foreground">{pending ? 'Решение' : 'Дата действия'}</p>
                <time dateTime={event.recorded} className="text-sm font-bold">{formatIntroducedAt(event.recorded)}</time>
              </div>
              <div className="min-w-0">
                <h3 className="flex flex-wrap items-center gap-x-2 text-lg font-bold">
                  {event.previous && <><span>{doc(event.previous)}</span><span aria-label="заменяется на">→</span></>}
                  <span>{doc(event.code)}</span>
                </h3>
                <p className="mt-1 leading-relaxed">{event.name}</p>
                {pending && <p className="mt-2 font-semibold">{event.previous ? 'Замена' : event.kind === 'Утрата силы в РФ' ? 'Утрата силы в РФ' : 'Введение'} с {formatIntroducedAt(event.effective)}</p>}
                {event.note && <p className="mt-2 text-sm">{event.note}</p>}
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span>{event.topic}</span>
                  <span>{event.reference.startsWith('№') ? 'Приказ ' : ''}{event.reference}</span>
                  <a className="inline-flex items-center gap-1" href={'https://protect.gost.ru' + event.path} target="_blank" rel="noopener noreferrer">
                    Росстандарт <FiExternalLink aria-hidden="true" />
                  </a>
                </p>
              </div>
            </li>
          )
        })}
      </ol>
      {limit < rows.length && <button type="button" className="normativ-filter mt-5" onClick={() => setLimit(limit + 12)}>
        Показать ещё {Math.min(12, rows.length - limit)}
      </button>}
    </section>
  )
}
