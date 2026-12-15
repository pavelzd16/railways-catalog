import { useEffect, useRef, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { FiArrowDown, FiArrowUp, FiEdit2, FiPlus, FiX } from 'react-icons/fi'
import { toast } from 'react-toastify'
import { articleApi } from '@/entities/article/api/article.api'
import { supplies, type ManagedSupply, type SupplyPhoto } from '@/entities/supply/supplies'
import { getImageUrl } from '@/shared/lib/product-helpers'
import { Button } from '@/shared/ui/Button'
import { UploadImg } from '@/shared/ui/UploadImg'

const field = 'block w-full rounded-lg border border-border bg-background px-3 py-2.5 font-normal'
const icon = 'inline-grid size-11 place-items-center rounded-lg border border-border hover:bg-muted disabled:opacity-30'
type Photo = SupplyPhoto & { file?: File }

export default function AdminSupplies() {
  const [rows, setRows] = useState<ManagedSupply[] | null>()
  const [editor, setEditor] = useState<ManagedSupply | 'new'>()
  const [reload, setReload] = useState(0)
  useEffect(() => {
    const request = new AbortController()
    supplies.admin(request.signal).then(setRows).catch(() => {
      if (!request.signal.aborted) setRows(null)
    })
    return () => request.abort()
  }, [reload])

  function show(value?: ManagedSupply | 'new') {
    setEditor(value)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function saved(row: ManagedSupply) {
    setRows(list => editor === 'new' ? [row, ...(list ?? [])]
      : list?.map(item => item.id === row.id ? row : item))
    toast.success(row.status === 'published' ? 'Поставка опубликована' : 'Черновик сохранён')
    show()
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pt-20 pb-12 lg:px-8 lg:pt-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Наши поставки</h1>
        <a className="font-semibold text-primary hover:underline" href="/postavki" target="_blank" rel="noreferrer">Открыть раздел на сайте ↗</a>
      </div>
      {editor ? (
        <SupplyEditor original={editor === 'new' ? undefined : editor} onSave={saved} onCancel={() => show()} />
      ) : rows === null ? (
        <div role="alert">Не удалось загрузить список. <Button variant="link" onClick={() => { setRows(undefined); setReload(n => n + 1) }}>Повторить</Button></div>
      ) : !rows ? <p role="status">Загружаем поставки…</p> : (
        <>
          <Button className="mb-5" onClick={() => show('new')}><FiPlus aria-hidden />Добавить поставку</Button>
          {!rows.length && <p>Поставок пока нет.</p>}
          {rows.map(row => (
            <article key={row.id} className="mb-4 flex flex-wrap items-center gap-4 rounded-xl border border-border p-4">
              {row.photos[0] && <UploadImg src={getImageUrl(row.photos[0].src)} sizes="88px" loading="lazy"
                alt="" className="h-20 w-22 rounded-lg object-cover" />}
              <div className="min-w-0 flex-[1_1_16rem] wrap-anywhere">
                <p className="mb-1 text-sm text-muted-foreground">
                  <strong className={row.status === 'published' ? 'text-green-800' : ''}>
                    {row.status === 'published' ? 'На сайте' : 'Черновик'}
                  </strong> · {new Date(row.updatedAt).toLocaleDateString('ru-RU')} · Фото {row.photos.length}
                </p>
                <h2 className="font-bold">{row.status === 'published'
                  ? <a href={'/postavki#' + row.id} className="hover:underline" target="_blank" rel="noreferrer">{row.title}</a>
                  : row.title}</h2>
              </div>
              <Button variant="outline" size="sm" onClick={() => show(row)}><FiEdit2 aria-hidden />Редактировать</Button>
            </article>
          ))}
        </>
      )}
    </div>
  )
}

function SupplyEditor({ original, onSave, onCancel }: {
  original?: ManagedSupply
  onSave: (row: ManagedSupply) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(original?.title ?? '')
  const [description, setDescription] = useState(original?.description ?? '')
  const [photos, setPhotos] = useState<Photo[]>(original?.photos ?? [])
  const [error, setError] = useState('')
  const [fileError, setFileError] = useState('')
  const [progress, setProgress] = useState('')
  const urls = useRef(new Set<string>())
  const uploaded = useRef(new WeakMap<File, string>())
  const published = original?.status === 'published'

  useEffect(() => {
    const previews = urls.current
    return () => previews.forEach(src => URL.revokeObjectURL(src))
  }, [])

  function add(files: File[]) {
    if (!files.length) return
    if (files.length + photos.length > 12) return setFileError('В одну поставку можно добавить до 12 фотографий.')
    const invalid = files.find(file => !/^image\/(jpeg|png|webp|gif)$/.test(file.type)
      || !/\.(jpe?g|png|webp|gif)$/i.test(file.name) || !file.size || file.size > 5 * 1024 * 1024)
    if (invalid) return setFileError(`Проверьте файл «${invalid.name}». Нужен JPG, PNG, WebP или GIF до 5 МБ.`)
    setFileError('')
    setError('')
    setPhotos([...photos, ...files.map(file => {
      const src = URL.createObjectURL(file)
      urls.current.add(src)
      return { file, src, alt: '' }
    })])
  }

  function remove(photo: Photo) {
    setFileError('')
    if (urls.current.delete(photo.src)) URL.revokeObjectURL(photo.src)
    setPhotos(photos.filter(item => item !== photo))
  }

  function move(i: number, shift: number) {
    const next = photos.slice()
    next.splice(i + shift, 0, ...next.splice(i, 1))
    setPhotos(next)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (progress) return
    if (!title.trim() || !description.trim()) return setError('Заполните заголовок и описание.')
    const status = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value')
    if (status !== 'published' && status !== 'draft') return
    if (published && status === 'draft' && !window.confirm('Снять поставку с публикации и сохранить изменения в черновике?')) return
    setError('')
    try {
      const images: SupplyPhoto[] = []
      for (const photo of photos) {
        let src = photo.src
        if (photo.file) {
          setProgress(`Загружаем фото ${images.length + 1} из ${photos.length}…`)
          const image = new Image()
          image.src = photo.src
          await image.decode()
          src = uploaded.current.get(photo.file) ?? (await articleApi.uploadImage(photo.file)).path
          uploaded.current.set(photo.file, src)
        }
        images.push({ src, alt: photo.alt })
      }
      setProgress('Сохраняем…')
      onSave(await supplies.save({ title, description, status, photos: images }, original))
    } catch (e) {
      setError(isAxiosError(e) && e.response?.status === 409
        ? 'Поставка уже изменена в другой вкладке. Скопируйте свои правки и обновите страницу.'
        : 'Не удалось сохранить поставку. Проверьте фотографии и подключение к интернету, затем повторите попытку.')
      setProgress('')
    }
  }

  return (
    <form onSubmit={submit} onKeyDown={event => {
      if (event.key === 'Enter' && event.target instanceof HTMLInputElement && event.target.type === 'text') {
        event.preventDefault()
      }
    }}>
      <fieldset disabled={!!progress} className="min-w-0 space-y-5">
        <legend className="mb-4 text-xl font-bold">{original ? 'Редактирование поставки' : 'Новая поставка'}</legend>
        <label className="block space-y-1 font-semibold">
          <span>Заголовок</span>
          <input required maxLength={200} className={field} value={title} onChange={e => setTitle(e.target.value)} />
        </label>
        <div className="space-y-1">
          <label htmlFor="supply-text" className="font-semibold">Описание</label>
          <textarea id="supply-text" required rows={10} maxLength={10000} className={field} value={description}
            onChange={e => setDescription(e.target.value)} aria-describedby="supply-text-help" />
          <p id="supply-text-help" className="text-sm text-muted-foreground">Отделяйте абзацы пустой строкой.</p>
        </div>
        <div>
          <label className="block font-semibold">
            Фотографии
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" disabled={photos.length === 12}
              className="my-2 block w-full min-w-0 text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:bg-muted file:px-4 file:py-3 file:font-semibold"
              onChange={e => { add(Array.from(e.target.files ?? [])); e.target.value = '' }} />
          </label>
          <p className="text-sm text-muted-foreground">До 12 фото в формате JPG, PNG, WebP или GIF. До 5 МБ каждое.</p>
          {fileError && <p role="alert" className="mt-2 wrap-anywhere text-destructive">{fileError}</p>}
        </div>
        <ol className="space-y-3">
          {photos.map((photo, i) => (
            <li key={photo.src} className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3">
              <UploadImg src={photo.file ? photo.src : getImageUrl(photo.src)} alt={photo.alt} sizes="88px" className="size-22 rounded-lg object-cover" />
              <label className="min-w-0 flex-[1_1_16rem] text-sm">
                Описание фото {i + 1}
                <input className={field + ' mt-1 text-base'} maxLength={250} placeholder="Необязательно" value={photo.alt}
                  onChange={e => setPhotos(photos.map(item => item === photo ? { ...item, alt: e.target.value } : item))} />
              </label>
              <div className="flex items-center gap-2">
                <button type="button" className={icon} aria-label={`Переместить фото ${i + 1} выше`} disabled={i === 0} onClick={() => move(i, -1)}><FiArrowUp /></button>
                <button type="button" className={icon} aria-label={`Переместить фото ${i + 1} ниже`} disabled={i === photos.length - 1} onClick={() => move(i, 1)}><FiArrowDown /></button>
                <button type="button" className={icon + ' text-destructive'} aria-label={`Убрать фото ${i + 1}`} onClick={() => remove(photo)}><FiX /></button>
              </div>
            </li>
          ))}
        </ol>
        {error && <p role="alert" className="wrap-anywhere text-destructive">{error}</p>}
        {progress && <p role="status">{progress}</p>}
        <div className="flex flex-wrap gap-3 border-t border-border pt-5">
          <Button type="submit" value="published">{published ? 'Сохранить изменения' : 'Опубликовать'}</Button>
          <Button type="submit" value="draft" variant="outline">{published ? 'Снять с публикации' : 'Сохранить черновик'}</Button>
          <Button type="button" variant="ghost" onClick={onCancel}>Отмена</Button>
        </div>
      </fieldset>
    </form>
  )
}
