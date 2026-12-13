import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { isAxiosError } from 'axios'
import { FiMessageSquare, FiSend } from 'react-icons/fi'
import { comments, commentDate, type CommentKind, type NewComment } from '@/entities/comment/comments'
import { CommentRating, RatingInput } from '@/entities/comment/CommentRating'
import { useCommentPage } from '@/entities/comment/use-comment-page'
import './comments.css'

const maxLength = 2000

type Props = { kind: CommentKind; id: string }

export function Comments(props: Props) {
  return <Discussion key={props.kind + '/' + props.id} {...props} />
}

function Discussion({ kind, id }: Props) {
  const [name, setName] = useState('')
  const [body, setBody] = useState('')
  const [rating, setRating] = useState<number>()
  const fetchPage = useCallback((signal: AbortSignal, before?: number) =>
    comments.list(kind, id, signal, before), [kind, id])
  const { page, setPage, load, loading, loadError } = useCommentPage(fetchPage)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const last = useRef<NewComment | null>(null)
  const section = useRef<HTMLElement>(null)
  const { hash } = useLocation()
  const navigation = useNavigationType()

  useEffect(() => {
    if (hash === '#comments' && navigation !== 'POP') {
      section.current?.scrollIntoView({ block: 'start' })
      section.current?.focus({ preventScroll: true })
    }
  }, [hash, navigation])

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
      if (!last.current || last.current.name !== author || last.current.body !== text || last.current.rating !== rating) {
        last.current = { name: author, body: text, rating, submissionId: crypto.randomUUID() }
      }
      const saved = await comments.create(kind, id, last.current)
      last.current = null
      setBody('')
      setRating(undefined)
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
        status === 400 ? 'Проверьте имя, текст комментария и выбранную оценку.' :
        status === 409 ? 'Этот комментарий уже обработан. Обновите страницу.' :
        'Не удалось подтвердить публикацию. Текст сохранён в форме, попробуйте ещё раз.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="prn-discussion" data-kind={kind} id="comments" aria-labelledby="discussion-title" ref={section} tabIndex={-1}>
      <h2 id="discussion-title"><FiMessageSquare aria-hidden />{kind === 'product' ? 'Комментарии к товару' : 'Комментарии'}
        {page && <span>{page.total}</span>}
      </h2>
      <p>Регистрация не нужна. Ваше имя и комментарий сразу увидят другие читатели.</p>
      <form onSubmit={send} onChange={() => { setMessage(''); setError('') }}>
        <div className="prn-author">
          <label>Ваше имя
            <input required autoComplete="given-name" maxLength={60} value={name} disabled={sending}
              onChange={event => setName(event.target.value)} />
          </label>
          <RatingInput kind={kind} value={rating} onChange={setRating} disabled={sending} />
        </div>
        <label>Комментарий
          <textarea required rows={4} maxLength={maxLength} value={body} disabled={sending}
            placeholder={kind === 'product' ? 'Расскажите о товаре или задайте вопрос' : 'Поделитесь мнением или задайте вопрос'}
            onChange={event => setBody(event.target.value)} />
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
            <span className="prn-avatar" aria-hidden>{Array.from(row.name)[0].toUpperCase()}</span>
            <strong><bdi>{row.name}</bdi></strong>
            <CommentRating kind={kind} rating={row.rating} />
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
