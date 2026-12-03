import { useId, useRef, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { FaTelegramPlane, FaWhatsapp } from 'react-icons/fa'
import { FiCheckCircle, FiMail, FiMessageCircle, FiPaperclip, FiPhone, FiSend, FiX } from 'react-icons/fi'
import { Button } from '@/shared/ui/Button'
import { CopyButton } from '@/shared/ui/CopyButton'
import { Input } from '@/shared/ui/Input'
import { FormField } from '@/shared/ui/FormField'
import { Checkbox } from '@/shared/ui/Checkbox'
import { PhoneInput } from '@/shared/ui/PhoneInput'
import { requestApi } from '@/entities/request/api/request.api'
import { FORM_GOAL, metrikaReachGoal } from '@/shared/analytics/metrika'
import { cn } from '@/shared/lib/cn'

const EMAIL = 'zakaz@prorelsa.ru'
// Форматы и размер ограничены в POST /api/request.
const MAX_FILE_MB = 10
const FILE_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx']
const ACCEPT = FILE_EXTENSIONS.map((ext) => `.${ext}`).join(',')
const CONTACT_METHODS = [
  { label: 'Звонок', Icon: FiPhone, color: 'bg-foreground' },
  { label: 'WhatsApp', Icon: FaWhatsapp, color: 'bg-[#12834b]' },
  { label: 'Telegram', Icon: FaTelegramPlane, color: 'bg-[#087dab]' },
  { label: 'MAX', Icon: FiMessageCircle, color: 'bg-linear-to-br from-indigo-600 to-violet-600' },
]
const SUCCESS_MESSAGE = 'Заявка отправлена. Свяжемся с вами в течение рабочего дня.'
const NEWSLETTER_CONSENT = 'Хочу получать новости и предложения #ПроРельс по электронной почте'
const leadFieldHeight = 'h-12! sm:h-[58px]!'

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

export function LeadForm({ source, card = false }: { source: string; card?: boolean }) {
  const titleId = useId()

  return (
    <section id="lead-form" className="border-t border-border bg-white py-12 md:py-16" aria-labelledby={titleId}>
      <div className="container mx-auto px-6 xl:px-8">
        {card ? (
          <div className="max-w-[46.125rem] rounded-xl border border-border border-t-4 border-t-accent bg-card p-4 shadow-sm sm:p-8 lg:p-10">
            <h2 id={titleId} className="section-title mb-3">Запросите расчёт поставки</h2>
            <p className="mb-6 max-w-lg text-muted-foreground sm:mb-8">
              Подберём материалы ВСП и уточним стоимость и сроки отгрузки. Пришлите спецификацию, если она уже готова.
            </p>
            <LeadFormFields source={source} />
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
            <LeadFormFields source={source} stacked />
          </div>
        )}
      </div>
    </section>
  )
}

export function LeadFormFields({ source, stacked = false }: { source: string; stacked?: boolean }) {
  const uid = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [method, setMethod] = useState(CONTACT_METHODS[0].label)
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [policyAccepted, setPolicyAccepted] = useState(false)
  const [newsletterAccepted, setNewsletterAccepted] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [sent, setSent] = useState(false)
  const textInputClass = stacked ? undefined : `${leadFieldHeight} px-4! text-base`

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
    setSent(false)

    const form = event.currentTarget
    const cleanEmail = email.trim()
    const next: Errors = {}
    if (phone.replace(/\D/g, '').length !== 11) next.phone = 'Введите номер телефона полностью'
    if (newsletterAccepted && !cleanEmail) next.email = 'Укажите почту для рассылки'
    else if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) next.email = 'Проверьте адрес почты'
    if (!policyAccepted) next.policy = 'Подтвердите согласие на обработку данных'
    setErrors(next)
    const firstInvalid = next.phone ? 'phone' : next.email ? 'email' : fileError ? 'file' : next.policy ? 'policy' : null
    if (firstInvalid) {
      form.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    setIsSubmitting(true)
    try {
      await requestApi.create({
        name: name.trim() || 'Не указано',
        phone: phone.trim(),
        email: cleanEmail || undefined,
        policyAccepted,
        comment: [
          `Заявка с сайта (${source})`,
          `Удобный способ связи: ${method}`,
          newsletterAccepted && `Согласие на рассылку: ${NEWSLETTER_CONSENT}`,
          `Страница: ${window.location.href}`,
        ].filter(Boolean).join('\n'),
      }, { requestFile: file })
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
    setNewsletterAccepted(false)
    clearFile()
    setSent(true)
    metrikaReachGoal(FORM_GOAL)
  }

  return (
    <form className="min-w-0 space-y-4 sm:space-y-5" onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
      <div className={cn('grid gap-x-4 gap-y-3 sm:grid-cols-2 sm:gap-y-4', !stacked && 'max-w-[41rem]')}>
        <FormField label="Имя" htmlFor={`${uid}-name`}>
          <Input id={`${uid}-name`} name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={textInputClass} disabled={isSubmitting} />
        </FormField>
        <FormField label="Телефон *" htmlFor={`${uid}-phone`} error={errors.phone} messageId={`${uid}-phone-error`}>
          <PhoneInput
            id={`${uid}-phone`}
            name="phone"
            value={phone}
            onChange={setPhone}
            autoComplete="tel"
            className={cn('bg-muted/50', stacked ? 'h-11 px-4' : `${textInputClass} py-0!`)}
            required
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? `${uid}-phone-error` : undefined}
            disabled={isSubmitting}
          />
        </FormField>
        <FormField label={newsletterAccepted ? 'Электронная почта *' : 'Электронная почта'} htmlFor={`${uid}-email`} error={errors.email} messageId={`${uid}-email-error`} className={stacked ? 'sm:col-span-2' : undefined}>
          <Input
            id={`${uid}-email`}
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className={textInputClass}
            required={newsletterAccepted}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${uid}-email-error` : undefined}
            disabled={isSubmitting}
          />
        </FormField>
        <div className={stacked ? 'min-w-0 space-y-2 sm:col-span-2' : 'min-w-0 space-y-2'}>
          <span className="text-sm font-bold leading-none">{stacked ? 'ТЗ, смета или спецификация' : 'Файл заявки'}</span>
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
              className={cn(
                'inline-flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-current/40 text-sm font-bold text-primary hover:bg-muted peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:cursor-default peer-disabled:opacity-50',
                stacked ? 'min-h-11 px-3' : `${leadFieldHeight} px-4`,
              )}
            >
              <FiPaperclip className="shrink-0" aria-hidden="true" />
              <span className="truncate">{file?.name ?? 'Прикрепить файл'}</span>
            </label>
            {(file || fileError) && (
              <button type="button" onClick={clearFile} aria-label="Убрать файл" className={cn('flex aspect-square shrink-0 items-center justify-center rounded-lg hover:bg-muted', stacked ? 'h-11' : leadFieldHeight)} disabled={isSubmitting}>
                <FiX aria-hidden="true" />
              </button>
            )}
          </div>
          <p id={`${uid}-file-hint`} className="mt-1.5 text-xs text-muted-foreground">
            {FILE_EXTENSIONS.join(', ').toUpperCase()} · до {MAX_FILE_MB} МБ
          </p>
          {fileError && <p id={`${uid}-file-error`} className="mt-1 text-xs text-destructive" role="alert">{fileError}</p>}
        </div>
      </div>

      <fieldset aria-labelledby={`${uid}-contact-title`} disabled={isSubmitting} className="min-w-0">
        <div className={cn(!stacked && 'grid grid-cols-[6.75rem_minmax(0,1fr)] items-start gap-x-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-[22px]')}>
          <p id={`${uid}-contact-title`} className={cn(stacked ? 'mb-2 text-sm font-bold' : 'pt-1 text-[13px] leading-snug sm:text-base')}>
            Удобный способ{stacked ? ' ' : <br />}связи
          </p>
          <div className={stacked ? 'flex flex-wrap gap-2' : 'grid w-fit grid-cols-[repeat(2,3.5rem)] gap-x-1.5 gap-y-3 min-[450px]:grid-cols-[repeat(4,3.5rem)] sm:gap-x-3'}>
            {CONTACT_METHODS.map(({ label, Icon, color }) => (
              <label
                key={label}
                title={label}
                className={cn(
                  'group inline-flex cursor-pointer items-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                  stacked ? 'min-h-11 gap-2 rounded-lg border px-3 text-sm font-bold' : 'flex-col gap-1.5 rounded-lg text-xs font-medium',
                  stacked && (method === label ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-muted/50 hover:border-primary'),
                )}
              >
                <input type="radio" name={`${uid}-method`} value={label} checked={method === label} onChange={() => setMethod(label)} className="sr-only" />
                <span className={cn(
                  'inline-flex shrink-0 items-center justify-center',
                  !stacked && 'size-11 rounded-full text-lg text-white group-hover:brightness-90',
                  !stacked && color,
                  !stacked && method === label && 'ring-2 ring-foreground ring-offset-2 ring-offset-card',
                )}>
                  <Icon aria-hidden="true" />
                </span>
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      <div className="space-y-2">
        {!stacked && (
          <div className="flex items-start gap-2">
            <Checkbox
              id={`${uid}-newsletter`}
              name="newsletter"
              checked={newsletterAccepted}
              onChange={(e) => setNewsletterAccepted(e.target.checked)}
              className="mt-0.5 accent-primary"
              disabled={isSubmitting}
            />
            <label htmlFor={`${uid}-newsletter`} className="cursor-pointer text-sm leading-snug">
              {NEWSLETTER_CONSENT}
            </label>
          </div>
        )}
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
            <FiSend aria-hidden="true" />
            {isSubmitting ? 'Отправляем…' : 'Отправить заявку'}
          </Button>
          {!stacked && <LeadEmail showCopy />}
        </div>
        {submitError && <p className="mt-4 text-sm text-destructive" role="alert">{submitError}</p>}
        <div role="status">
          {sent && (
            <p className="mt-4 flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm font-bold">
              <FiCheckCircle className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
              {SUCCESS_MESSAGE}
            </p>
          )}
        </div>
      </div>
    </form>
  )
}
