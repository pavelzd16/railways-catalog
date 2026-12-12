import { useCallback, useRef, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { FiMessageSquare, FiSend } from 'react-icons/fi'
import { comments, commentDate } from '@/entities/news/comments'
import { useCommentPage } from '@/entities/news/use-comment-page'
import './comments.css'

const maxLength = 2000

export function NewsComments({ slug }: { slug: string }) {
  const [name, setName] = useState('')
  const [body, setBody] = useState('')
  const fetchPage = useCallback((signal: AbortSignal, before?: number) => comments.list(slug, signal, before), [slug])
  const { page, setPage, load, loading, loadError } = useCommentPage(fetchPage)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const last = useRef<{ name: string; body: string; submissionId: string } | null>(null)

  async function send(event: FormEvent) {
    event.preventDefault()
    if (sending || loading) return
    setMessage('')
    const author = name.trim()
    const text = body.trim()
    if (!/\p{L}/u.test(author) || !/^[\p{L}\p{M} .’'‑-]+$/u.test(author)) {
      setError('Укажите имя без цифр и ссылок.')
      return
    }
    if (!text) {
      setError('Напишите комментарий.')
      return
    }
    setError('')
    setSending(true)
    try {
      if (!last.current || last.current.name !== author || last.current.body !== text) {
        last.current = { name: author, body: text, submissionId: crypto.randomUUID() }
      }
      const saved = await comments.create(slug, last.current)
      last.current = null
      setBody('')
      setMessage('Ваш комментарий опубликован.')
      if (!page || loadError) {
        void load()
      } else {
        setPage(prev => !prev || prev.items.some(row => row.id === saved.id) ? prev :
          { ...prev, items: [saved, ...prev.items], total: prev.total + 1 })
      }
    } catch (reason) {
      const status = isAxiosError(reason) ? reason.response?.status : undefined
      setError(status === 429 ? 'Слишком много комментариев. Повторите через минуту.' :
        status === 400 ? 'Проверьте имя и текст комментария.' :
        status === 409 ? 'Этот комментарий уже обработан. Обновите страницу.' :
        'Не удалось подтвердить публикацию. Текст сохранён в форме, попробуйте ещё раз.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="prn-discussion" id="comments" aria-labelledby="discussion-title">
      <h2 id="discussion-title"><FiMessageSquare aria-hidden />Комментарии
        {page && <span>{page.total}</span>}
      </h2>
      <p>Регистрация не нужна. Ваше имя и комментарий сразу увидят другие читатели.</p>
      <form onSubmit={send} onChange={() => { setMessage(''); setError('') }}>
        <label>Ваше имя
          <input required autoComplete="given-name" maxLength={60} value={name} disabled={sending}
            onChange={event => setName(event.target.value)} />
        </label>
        <label>Комментарий
          <textarea required rows={4} maxLength={maxLength} value={body} disabled={sending}
            placeholder="Поделитесь мнением или задайте вопрос" onChange={event => setBody(event.target.value)} />
        </label>
        <div className="prn-send">
          <span>{body.length} / {maxLength}</span>
          <button type="submit" disabled={sending || loading}><FiSend aria-hidden />
            {sending ? 'Публикуем…' : 'Опубликовать'}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
      </form>
      {page?.items.map(row => (
        <article className="prn-comment" key={row.id} id={'comment-' + row.id}>
          <div>
            <span aria-hidden>{Array.from(row.name)[0].toUpperCase()}</span>
            <strong><bdi>{row.name}</bdi></strong>
            <time dateTime={row.createdAt}>{commentDate(row.createdAt)}</time>
          </div>
          <p dir="auto">{row.body}</p>
        </article>
      ))}
      {loading && <p role="status">Загружаем комментарии…</p>}
      {loadError ? <p role="alert">Не удалось загрузить комментарии.{' '}
        <button type="button" className="prn-reload" disabled={sending} onClick={() => load(page?.next ?? undefined)}>Повторить</button>
      </p> : page?.next && !loading ? (
        <button type="button" className="prn-reload" disabled={sending} onClick={() => load(page.next ?? undefined)}>Показать ещё</button>
      ) : null}
    </section>
  )
}
