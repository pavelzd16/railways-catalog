import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { FaTelegramPlane, FaWhatsapp } from 'react-icons/fa'
import { FiCheckCircle, FiChevronDown, FiFileText, FiMail, FiMessageCircle, FiPaperclip, FiPhone, FiSend, FiX } from 'react-icons/fi'
import { Button } from '@/shared/ui/Button'
import { CopyButton } from '@/shared/ui/CopyButton'
import { Input } from '@/shared/ui/Input'
import { FormField } from '@/shared/ui/FormField'
import { Checkbox } from '@/shared/ui/Checkbox'
import { PhoneInput } from '@/shared/ui/PhoneInput'
import { requestApi } from '@/entities/request/api/request.api'
import { FORM_GOAL, metrikaReachGoal } from '@/shared/analytics/metrika'
import { cn } from '@/shared/lib/cn'
import './quote.css'

export const QUOTE_TITLE = 'Расчёт поставки'
export const QUOTE_DESCRIPTION = 'В течение рабочего дня подберём материалы, рассчитаем стоимость и укажем сроки отгрузки.'

const EMAIL = 'zakaz@prorelsa.ru'
// Форматы и размер ограничены в POST /api/request.
const MAX_FILE_MB = 10
const FILE_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx']
const ACCEPT = FILE_EXTENSIONS.map((ext) => `.${ext}`).join(',')
const CONTACT_METHODS = [
  { label: 'Звонок', Icon: FiPhone },
  { label: 'WhatsApp', Icon: FaWhatsapp },
  { label: 'Telegram', Icon: FaTelegramPlane },
  { label: 'MAX', Icon: FiMessageCircle },
]
const SUCCESS_MESSAGE = 'Заявка отправлена. Свяжемся с вами в течение рабочего дня.'

type Errors = Partial<Record<'phone' | 'email' | 'policy', string>>

function LeadEmail({ showCopy = false }: { showCopy?: boolean }) {
  return (
    <div className="text-sm">
      <p className="text-muted-foreground">Можно отправить ТЗ письмом</p>
      <div className="flex items-center gap-2">
        <a href={`mailto:${EMAIL}`} className="inline-flex items-center gap-2 font-bold text-primary hover:underline">
          <FiMail aria-hidden="true" />
          {EMAIL}
        </a>
        {showCopy && (
          <CopyButton
            compact
            value={EMAIL}
            label="Скопировать адрес почты"
            className="shrink-0 [&>button]:size-7 [&>button]:bg-emerald-700 [&>button]:text-white [&>button:hover]:bg-emerald-800 [&>button:hover]:text-white [&>.copy-hint]:bottom-full [&>.copy-hint]:top-auto [&>.copy-hint]:mt-0 [&>.copy-hint]:mb-1.5"
          />
        )}
      </div>
    </div>
  )
}

export function LeadForm({ source, quote = false }: { source: string; quote?: boolean }) {
  const titleId = useId()

  return (
    <section id="lead-form" className="border-t border-border bg-white py-12 md:py-16" aria-labelledby={titleId}>
      <div className="container mx-auto px-6 xl:px-8">
        {quote ? (
          <div className="quote-card">
            <div className="quote-intro">
              <h2 id={titleId} className="section-title">{QUOTE_TITLE}</h2>
              <p>{QUOTE_DESCRIPTION}</p>
            </div>
            <div className="min-w-0 p-4 sm:p-7 lg:p-10">
              <LeadFormFields source={source} quote />
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-14">
            <div>
              <h2 id={titleId} className="section-title mb-5">Оставьте заявку, и мы с вами свяжемся</h2>
              <p className="mb-6 max-w-md text-muted-foreground">
                Приложите техническое задание, смету или спецификацию. Пришлём расчёт в течение рабочего дня.
              </p>
              <LeadEmail />
            </div>
            <LeadFormFields source={source} />
          </div>
        )}
      </div>
    </section>
  )
}

export function LeadFormFields({ source, quote = false }: { source: string; quote?: boolean }) {
  const uid = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [method, setMethod] = useState(CONTACT_METHODS[0].label)
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [policyAccepted, setPolicyAccepted] = useState(false)
  const [comment, setComment] = useState('')
  const extraContacts = useRef<HTMLDetailsElement>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const feedback = useRef<HTMLDivElement>(null)
  const textInputClass = quote ? 'text-base!' : undefined

  useEffect(() => {
    if (quote && (confirmation || submitError)) {
      feedback.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    }
  }, [confirmation, quote, submitError])

  const clearFile = () => {
    setFile(null)
    setFileError('')
    if (fileInput.current) fileInput.current.value = ''
  }

  const pickFile = (picked?: File) => {
    if (!picked) return
    const extension = /\.([^.]+)$/.exec(picked.name)?.[1].toLowerCase() ?? ''
    let error = ''
    if (!FILE_EXTENSIONS.includes(extension)) error = 'Выберите файл одного из указанных форматов'
    else if (picked.size > MAX_FILE_MB * 1024 * 1024) error = `Размер файла превышает ${MAX_FILE_MB} МБ`

    if (error) {
      clearFile()
      setFileError(error)
      return
    }
    setFileError('')
    setFile(picked)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return
    setSubmitError('')
    setConfirmation('')

    const form = event.currentTarget
    const cleanEmail = email.trim()
    const next: Errors = {}
    if (phone.replace(/\D/g, '').length !== 11) next.phone = 'Введите номер телефона полностью'
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) next.email = 'Проверьте адрес почты'
    if (!policyAccepted) next.policy = 'Подтвердите согласие на обработку данных'
    setErrors(next)
    const firstInvalid = next.phone ? 'phone' : next.email ? 'email' : fileError ? 'file' : next.policy ? 'policy' : null
    if (firstInvalid) {
      if (firstInvalid === 'email' && extraContacts.current) extraContacts.current.open = true
      form.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    setIsSubmitting(true)
    try {
      const result = await requestApi.create({
        name: name.trim() || 'Не указано',
        phone: phone.trim(),
        email: cleanEmail || undefined,
        policyAccepted,
        comment: [
          `Заявка с сайта (${source})`,
          `Удобный способ связи: ${method}`,
          comment.trim() && `Что рассчитать: ${comment.trim()}`,
          `Страница: ${window.location.href}`,
        ].filter(Boolean).join('\n'),
      }, { requestFile: file })
      if (result?.preview) {
        setConfirmation('Черновик. Данные проверены, заявка не отправлена.')
        return
      }
    } catch (error) {
      const message = isAxiosError<{ message?: unknown }>(error) ? error.response?.data?.message : undefined
      setSubmitError(typeof message === 'string'
        ? message
        : 'Не удалось отправить заявку. Попробуйте ещё раз или напишите нам на почту.')
      return
    } finally {
      setIsSubmitting(false)
    }

    setName('')
    setPhone('')
    setEmail('')
    setMethod(CONTACT_METHODS[0].label)
    setPolicyAccepted(false)
    setComment('')
    if (extraContacts.current) extraContacts.current.open = false
    clearFile()
    setConfirmation(SUCCESS_MESSAGE)
    metrikaReachGoal(FORM_GOAL)
  }

  const nameField = (
    <FormField label="Имя" htmlFor={`${uid}-name`}>
      <Input id={`${uid}-name`} name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={textInputClass} disabled={isSubmitting} />
    </FormField>
  )
  const phoneField = (
    <FormField label="Телефон *" htmlFor={`${uid}-phone`} error={errors.phone} messageId={`${uid}-phone-error`}>
      <PhoneInput
        id={`${uid}-phone`}
        name="phone"
        value={phone}
        onChange={setPhone}
        autoComplete="tel"
        className="h-11 bg-muted/50 px-4"
        required
        aria-invalid={Boolean(errors.phone)}
        aria-describedby={errors.phone ? `${uid}-phone-error` : undefined}
        disabled={isSubmitting}
      />
    </FormField>
  )
  const emailField = (
    <FormField label="Электронная почта" htmlFor={`${uid}-email`} error={errors.email} messageId={`${uid}-email-error`} className={!quote ? 'sm:col-span-2' : undefined}>
      <Input
        id={`${uid}-email`}
        name="email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        className={textInputClass}
        aria-invalid={Boolean(errors.email)}
        aria-describedby={errors.email ? `${uid}-email-error` : undefined}
        disabled={isSubmitting}
      />
    </FormField>
  )
  const methods = (
    <fieldset disabled={isSubmitting} className="min-w-0">
      <legend className="mb-2 text-sm font-bold">{quote ? 'Как с вами связаться?' : 'Удобный способ связи'}</legend>
      <div className={quote ? 'quote-methods' : 'flex flex-wrap gap-2'}>
        {CONTACT_METHODS.map(({ label, Icon }) => (
          <label
            key={label}
            className={cn(
              'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
              !quote && 'gap-2 px-3 text-sm',
              method === label ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-muted/50 hover:border-primary',
            )}
          >
            <input type="radio" name={`${uid}-method`} value={label} checked={method === label} onChange={() => setMethod(label)} className="sr-only" />
            <Icon aria-hidden="true" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )

  return (
    <form className={quote ? 'min-w-0 space-y-3' : 'min-w-0 space-y-4 sm:space-y-5'} onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
      <div className={quote ? 'grid min-w-0 gap-3' : 'grid gap-x-4 gap-y-3 sm:grid-cols-2 sm:gap-y-4'}>
        {quote ? (
          <>
            <div className="grid gap-3 sm:grid-cols-[2fr_3fr] sm:gap-4">
              {phoneField}
              {methods}
            </div>
            <FormField label="Что необходимо рассчитать?" htmlFor={`${uid}-comment`}>
              <textarea
                id={`${uid}-comment`}
                name="comment"
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Например, рельсы Р65, 20 тонн, доставка в Самару"
                className="block min-h-19 w-full resize-y rounded-lg border border-border bg-muted/50 px-4 py-2.5 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                disabled={isSubmitting}
              />
            </FormField>
          </>
        ) : (
          <>{nameField}{phoneField}{emailField}</>
        )}
        <div className={quote ? 'min-w-0' : 'min-w-0 space-y-2 sm:col-span-2'}>
          {!quote && <span className="text-sm font-bold leading-none">ТЗ, смета или спецификация</span>}
          <div className="relative flex min-w-0 items-center gap-2">
            <input
              ref={fileInput}
              id={`${uid}-file`}
              name="file"
              type="file"
              accept={ACCEPT}
              className="peer sr-only"
              aria-invalid={Boolean(fileError)}
              aria-describedby={fileError ? `${uid}-file-error` : `${uid}-file-hint`}
              onChange={(e) => pickFile(e.target.files?.[0])}
              disabled={isSubmitting}
            />
            <label
              htmlFor={`${uid}-file`}
              title={file?.name}
              className="inline-flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-current/40 px-3 text-sm font-bold text-primary hover:bg-muted peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:cursor-default peer-disabled:opacity-50"
            >
              <FiPaperclip className="shrink-0" aria-hidden="true" />
              <span className={file ? 'truncate' : 'py-1.5'}>
                {file?.name ?? (quote ? 'Прикрепить ТЗ, смету или спецификацию (необязательно)' : 'Прикрепить файл')}
              </span>
            </label>
            {(file || fileError) && (
              <button type="button" onClick={clearFile} aria-label="Убрать файл" className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted" disabled={isSubmitting}>
                <FiX aria-hidden="true" />
              </button>
            )}
          </div>
          <p id={`${uid}-file-hint`} className="mt-1.5 text-xs text-muted-foreground">
            {FILE_EXTENSIONS.join(', ').toUpperCase()} · до {MAX_FILE_MB} МБ
          </p>
          {fileError && <p id={`${uid}-file-error`} className="mt-1 text-xs text-destructive" role="alert">{fileError}</p>}
        </div>
      </div>

      {quote ? (
        <details ref={extraContacts} className="group">
          <summary className="flex min-h-9 w-fit cursor-pointer list-none items-center gap-2 rounded text-sm font-semibold text-primary [&::-webkit-details-marker]:hidden">
            Имя и почта
            <FiChevronDown className="transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="grid gap-3 pb-2 pt-1 sm:grid-cols-2 sm:gap-4">
            {nameField}
            {emailField}
          </div>
        </details>
      ) : methods}

      <div className="space-y-2">
        <div className="flex items-start gap-2">
          <Checkbox
            id={`${uid}-policy`}
            name="policy"
            checked={policyAccepted}
            onChange={(e) => setPolicyAccepted(e.target.checked)}
            className="mt-0.5 accent-primary"
            required
            aria-invalid={Boolean(errors.policy)}
            aria-describedby={errors.policy ? `${uid}-policy-error` : undefined}
            disabled={isSubmitting}
          />
          <label htmlFor={`${uid}-policy`} className="cursor-pointer text-xs leading-relaxed text-muted-foreground">
            Я согласен на{' '}
            <a href="/privacy#consent" className="text-primary underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer">
              обработку персональных данных
            </a>{' '}
            и с{' '}
            <a href="/privacy" className="text-primary underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer">
              политикой конфиденциальности
            </a>
          </label>
        </div>
        {errors.policy && <p id={`${uid}-policy-error`} className="mt-1 text-xs text-destructive" role="alert">{errors.policy}</p>}
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={isSubmitting}>
            {quote ? <FiFileText size={18} aria-hidden="true" /> : <FiSend aria-hidden="true" />}
            {isSubmitting ? 'Отправляем…' : quote ? 'Получить расчёт' : 'Отправить заявку'}
          </Button>
          {quote && <LeadEmail showCopy />}
        </div>
        <div ref={feedback} className="scroll-mb-20">
          {submitError && <p className="mt-4 text-sm text-destructive" role="alert">{submitError}</p>}
          <div role="status">
            {confirmation && (
              <p className="mt-4 flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm font-bold">
                <FiCheckCircle className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                {confirmation}
              </p>
            )}
          </div>
        </div>
      </div>
    </form>
  )
}
