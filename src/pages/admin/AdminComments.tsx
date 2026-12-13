import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import { comments, commentDate, type ManagedComment } from '@/entities/comment/comments'
import { CommentRating } from '@/entities/comment/CommentRating'
import { useCommentPage } from '@/entities/comment/use-comment-page'

const filters = [['all', 'Все'], ['visible', 'Опубликованные'], ['hidden', 'Скрытые']]
const button = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-bold hover:border-primary disabled:opacity-50'

export default function AdminComments() {
  const [params] = useSearchParams()
  const id = params.get('id') || undefined
  const filter = filters.find(([value]) => value === params.get('status'))?.[0] ?? 'all'
  return <CommentsList key={params.toString()} id={id} filter={filter} />
}

function CommentsList({ id, filter }: { id?: string; filter: string }) {
  const [, setParams] = useSearchParams()
  const fetchPage = useCallback((signal: AbortSignal, before?: number) =>
    comments.admin(signal, filter, id, before), [filter, id])
  const { page, setPage, load, loading, loadError } = useCommentPage(fetchPage)
  const [changing, setChanging] = useState<number>()
  const [error, setError] = useState('')

  async function change(row: ManagedComment) {
    setChanging(row.id)
    setError('')
    try {
      await comments.hide(row.id, !row.hidden)
      setPage(prev => prev && ({
        ...prev, total: filter === 'all' ? prev.total : prev.total - 1,
        items: filter === 'all'
          ? prev.items.map(item => item.id === row.id ? { ...item, hidden: !row.hidden } : item)
          : prev.items.filter(item => item.id !== row.id),
      }))
    } catch {
      setError('Не удалось изменить видимость. Обновите список и попробуйте ещё раз.')
    } finally { setChanging(undefined) }
  }
  const busy = loading || !!changing
  return (
    <div className="mx-auto max-w-5xl px-4 pt-20 pb-12 lg:px-8 lg:pt-8">
      <h1 className="mb-5 text-2xl font-bold">Комментарии к товарам и новостям</h1>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {filters.map(([value, name]) => <button key={value} type="button" disabled={busy}
          className={button + ' aria-pressed:bg-foreground aria-pressed:text-background'}
          aria-pressed={!id && value === filter} onClick={() => {
            if (value !== filter || id) {
              setParams(value === 'all' ? {} : { status: value })
            }
          }}>{name}</button>)}
        <button type="button" disabled={busy} className={button} onClick={() => { setError(''); load() }}>Обновить</button>
      </div>
      {error && <p role="alert" className="py-3 text-destructive">{error}</p>}
      {loadError && <p role="alert" className="py-3 text-destructive">Не удалось получить комментарии. Обновите список.</p>}
      {page?.items.map(row => (
        <article className="mb-4 rounded-xl border border-border p-4 wrap-anywhere sm:p-6" key={row.id}>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span>№ {row.id}</span>
            <span>{row.productPath ? 'Товар · ' + row.productSku : 'Новость'}</span>
            <time dateTime={row.createdAt}>{commentDate(row.createdAt)}</time>
            <strong className={row.hidden ? 'text-muted-foreground' : 'text-green-800'}>{row.hidden ? 'Скрыт' : 'Опубликован'}</strong>
            <span>{row.mailSentAt ? 'Письмо отправлено' : 'Письмо в очереди'}</span>
          </div>
          <Link className="mt-3 block font-bold text-primary hover:underline" to={(row.productPath ?? '/novosti/' + row.slug) + '#comments'}>{row.title}</Link>
          <p className="mt-4 flex flex-wrap items-center gap-3 font-bold">
            <bdi>{row.name}</bdi>
            <CommentRating kind={row.productPath ? 'product' : 'news'} rating={row.rating} />
          </p>
          <p className="mt-1 mb-4 whitespace-pre-wrap" dir="auto">{row.body}</p>
          <button type="button" disabled={busy} className={button} onClick={() => change(row)}>
            {row.hidden ? <FiEye aria-hidden /> : <FiEyeOff aria-hidden />}
            {changing === row.id ? 'Сохраняем…' : row.hidden ? 'Вернуть на сайт' : 'Скрыть с сайта'}
          </button>
        </article>
      ))}
      {loading && <p role="status">Загружаем комментарии…</p>}
      {!loading && !error && !loadError && !page?.items.length && !page?.next && <p>{id ? 'Комментарий не найден.' : 'Здесь пока нет комментариев.'}</p>}
      {page?.next && <button className={button} type="button" disabled={busy} onClick={() => load(page.next ?? undefined)}>Показать ещё</button>}
    </div>
  )
}
