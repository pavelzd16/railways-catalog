import { useState, type FormEvent } from 'react'
import { FiCheck, FiDownload, FiFile, FiMail, FiPaperclip, FiPlus, FiSend, FiX } from 'react-icons/fi'
import { requestApi } from '@/entities/request/api/request.api'
import { FORM_GOAL, metrikaReachGoal } from '@/shared/analytics/metrika'
import { validateRequestContact } from '@/shared/lib/request-validation'
import { PhoneInput } from '@/shared/ui/PhoneInput'
import { ServiceDialog } from './ServiceDetails'
import { extensions, fileIssue, needsMail, saveOrder } from './order-files'

type Choice = { key: string; title: string; ask: string[] }

type OrderProps<T extends Choice> = {
  open: boolean
  close: () => void
  options: T[]
  selected: T[]
  toggle: (item: T) => void
  production?: boolean
  note: string
  changeNote: (value: string) => void
  hint: string
  reset: () => void
  serviceId?: string
}

const emptyContact = { phone: '', name: '', email: '', address: '', policyAccepted: false }
const mail = 'zakaz@prorelsa.ru'

export function ServiceOrder<T extends Choice>({ open, close, options, selected, toggle, note, changeNote, hint, reset, serviceId, production }: OrderProps<T>) {
  const [quantities, setQuantities] = useState<Record<string, string>>({})
  const [files, setFiles] = useState<File[]>([])
  const [fileError, setFileError] = useState('')
  const [contact, setContact] = useState(emptyContact)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [downloaded, setDownloaded] = useState(false)
  const [drag, setDrag] = useState(false)
  if (!open) return null

  const { name, phone, email, address, policyAccepted } = contact
  const byMail = needsMail(files)
  const comment = [
    production ? 'Наше производство · ПроРельс' : 'Услуги ПроРельс',
    ...selected.map((item, index) => {
      const quantity = quantities[item.key]?.trim()
      return (index + 1) + '. ' + item.title + (quantity ? ' — ' + quantity : '')
    }),
    note.trim(),
    address.trim() && 'Адрес доставки — ' + address.trim(),
  ].filter(Boolean).join('\n')

  function dismiss() {
    if (busy) return
    setSent(false)
    setDownloaded(false)
    setError('')
    close()
  }
  function attach(list: FileList | null) {
    if (!list?.length) return
    const next = [...files]
    const issues: string[] = []
    for (const file of Array.from(list)) {
      const problem = fileIssue(next, file)
      if (problem) issues.push(problem + ' — ' + file.name)
      else next.push(file)
    }
    setFiles(next)
    setFileError(issues.join('. '))
    setError('')
    setDownloaded(false)
  }
  async function processOrder(download: boolean) {
    if (busy || fileError || (!download && byMail)) return
    if (!selected.length && !note.trim() && !files.length) {
      setError(production ? 'Выберите направление, опишите изделие или приложите файл.' : 'Выберите услугу, опишите задачу или приложите файл.')
      return
    }
    if (!download) {
      const errors = validateRequestContact(contact, { nameRequired: false })
      const message = errors.phone || errors.email || errors.policyAccepted
      if (message) {
        setError(message)
        return
      }
    }
    setError('')
    setBusy(true)
    try {
      if (download) {
        await saveOrder([comment, name.trim(), phone.trim(), email.trim(), ...files.map(f => f.name)].filter(Boolean).join('\n'), files)
        setDownloaded(true)
        return
      }
      const result = await requestApi.create({
        name: name.trim() || 'Не указано',
        phone: phone.trim(),
        email: email.trim() || undefined,
        comment,
        serviceId,
        policyAccepted,
      }, { requestFile: files[0] })
      if (result?.preview) {
        setError('Проверка пройдена. Заявка не отправлена.')
        return
      }
      setSent(true)
      setQuantities({})
      reset()
      setContact(emptyContact)
      setFiles([])
      setDownloaded(false)
      metrikaReachGoal(FORM_GOAL)
    } catch {
      setError(download ? 'Не удалось подготовить файл. Повторите попытку.' :
        'Не удалось отправить заявку. Проверьте вложение или напишите на ' + mail + '.')
    } finally { setBusy(false) }
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    void processOrder(byMail)
  }
  return <ServiceDialog id="order" title="Моя заявка" close={dismiss}>
    <div className="sheet">
      <div className="sheet-head"><div className="tag">Расчёт стоимости</div><h2>Моя заявка</h2></div>
      {sent ? <div className="sent" role="status">
        <FiCheck /><h3>Заявка отправлена</h3><p>Свяжемся с вами для уточнения деталей.</p>
        <button className="plain" onClick={dismiss}>{production ? 'Вернуться к производству' : 'Вернуться к услугам'}</button>
      </div> : <form id="entry" onSubmit={submit} noValidate onChange={() => { setError(''); setDownloaded(false) }}>
        <fieldset className="formbody" disabled={busy}>
          <label htmlFor={selected.length < options.length ? 'pick' : undefined}>{production ? 'Что нужно изготовить?' : 'Какие услуги нужны?'}</label>
          <div id="chosen">{selected.map(item => <div key={item.key}>
            {production ? <label className="work-quantity">{item.title}
              <input aria-label={'Количество · ' + item.title} maxLength={50} placeholder="Количество, например 20 шт."
                value={quantities[item.key] ?? ''} onChange={event => setQuantities({ ...quantities, [item.key]: event.target.value })} />
            </label> : item.title}
            <button type="button" className="remove" aria-label={'Убрать из заявки. ' + item.title} onClick={() => toggle(item)}><FiX /></button>
          </div>)}</div>
          {selected.length < options.length && <select value="" id="pick" onChange={event => {
            const item = options.find(x => x.key === event.target.value)
            if (item) toggle(item)
          }}>
            <option value="">{production ? (selected.length ? 'Добавить направление' : 'Выберите направление')
              : (selected.length ? 'Добавить ещё услугу' : 'Выберите услугу или опишите задачу')}</option>
            {options.filter(x => !selected.includes(x)).map(item => <option value={item.key} key={item.key}>{item.title}</option>)}
          </select>}
          {selected.length > 0 && <div id="instructions"><details open={selected.length === 1 && !hint}>
            <summary>Что указать для расчёта <FiPlus /></summary>
            {selected.map(item => <div key={item.key}>
              {selected.length > 1 && <strong>{item.title}</strong>}
              <ul>{item.ask.map(need => <li key={need}>{need}</li>)}</ul>
            </div>)}
          </details></div>}
          <label htmlFor="note">Задача и объём работ</label>
          {hint && <p className="hint">{hint}</p>}
          <textarea id="note" rows={4} maxLength={4000} value={note} onChange={event => changeNote(event.target.value)}
            placeholder={production ? 'Например, изготовить партию прижимов для КР70 по эскизу' : 'Например, нарезать рельсы Р65 по ведомости и подготовить отверстия под накладки'} />
          <label htmlFor="upload">Фото, чертежи и спецификация</label>
          <button type="button" id="drop" className={drag ? 'hover' : ''} onClick={() => document.getElementById('upload')?.click()}
            onDragOver={event => { event.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
            onDrop={event => { event.preventDefault(); setDrag(false); attach(event.dataTransfer.files) }}>
            <FiPaperclip /><strong>Выберите или перетащите файлы</strong>
            <small>Через сайт — один PDF, DOC, DOCX, XLS или XLSX до 10 МБ.<br />
              В архив для почты можно добавить и JPG, PNG, DWG, DXF.<br />До пяти файлов общим объёмом до 25 МБ.</small>
          </button>
          <input type="file" id="upload" multiple hidden accept={extensions} onChange={event => { attach(event.target.files); event.target.value = '' }} />
          {fileError && <p className="err" role="alert">{fileError} <button type="button" onClick={() => setFileError('')}>Продолжить без этих файлов</button></p>}
          <div id="attached">{files.map((file, i) => <div key={i}>
            <FiFile />{file.name}
            <button type="button" className="remove" aria-label={'Удалить файл ' + file.name} onClick={() => {
              setFiles(files.filter(f => f !== file)); setFileError(''); setDownloaded(false)
            }}><FiX /></button>
          </div>)}</div>
          <label htmlFor="service-phone">Телефон{byMail ? ' для связи' : ' *'}</label>
          <PhoneInput id="service-phone" autoComplete="tel" required={!byMail} value={phone} onChange={value => setContact({ ...contact, phone: value })} />
          <details className="other-contacts">
            <summary>Имя, почта и адрес доставки <FiPlus /></summary>
            <label htmlFor="service-name">Имя или организация</label>
            <input id="service-name" autoComplete="name" maxLength={120} value={name} onChange={event => setContact({ ...contact, name: event.target.value })} />
            <label htmlFor="service-email">Электронная почта</label>
            <input type="email" autoComplete="email" id="service-email" maxLength={140} value={email} onChange={event => setContact({ ...contact, email: event.target.value })} />
            <label htmlFor="service-address">Куда доставить</label>
            <input id="service-address" maxLength={240} value={address} onChange={event => setContact({ ...contact, address: event.target.value })} />
          </details>
          {!byMail && <label className="consent"><input type="checkbox" required checked={policyAccepted}
            onChange={event => setContact({ ...contact, policyAccepted: event.target.checked })} />
            <span>Я согласен на обработку данных в соответствии с <a href="/privacy" target="_blank" rel="noopener noreferrer">политикой конфиденциальности</a></span>
          </label>}
        </fieldset>
        <div className="savearea">
          {error && <p className="err" role="alert">{error}</p>}
          {fileError && <p className="err">Проверьте список файлов выше.</p>}
          {byMail && <p>Эти вложения можно отправить по почте. Скачайте архив и прикрепите его к письму на <a href={'mailto:' + mail}>{mail}</a>.</p>}
          {downloaded && <p role="status">Скачивание началось. Заявка не отправлена.</p>}
          <button className="primary" type="submit" disabled={busy || !!fileError}>
            {busy ? 'Подождите…' : byMail ? <><FiDownload /> Скачать заявку и файлы · ZIP</> : <><FiSend /> Отправить заявку</>}
          </button>
          {byMail ? <a className="mail" href={'mailto:' + mail + '?subject=' + encodeURIComponent(production ? 'Заявка на изготовление' : 'Заявка на расчёт услуг')}>
            <FiMail /> Открыть почту и приложить архив
          </a> : <button className="save" type="button" disabled={busy || !!fileError} onClick={() => void processOrder(true)}>
            <FiDownload /> Скачать заявку {files.length ? 'и файл · ZIP' : '· TXT'}
          </button>}
        </div>
      </form>}
    </div>
  </ServiceDialog>
}
