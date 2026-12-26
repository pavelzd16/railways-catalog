// src/shared/ui/RequestFormModal.tsx
import { useId, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { FiSend, FiUpload, FiX } from 'react-icons/fi'
import { toast } from 'react-toastify'
import { Dialog } from './Dialog'
import { Input } from './Input'
import { Textarea } from './Textarea'
import { Button } from './Button'
import { FormField } from './FormField'
import { Checkbox } from './Checkbox'
import { PhoneInput } from './PhoneInput'
import type { CreateRequestDto } from '@/entities/request/model/types'
import { requestApi } from '@/entities/request/api/request.api'
import { validateRequestContact } from '@/shared/lib/request-validation'

interface UploadedFile {
  name: string
  file: File
}

interface RequestFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  description?: string
  serviceId?: string
  productId?: string
  /** Короткая форма обратного звонка: без email и вложений */
  callback?: boolean
  /** Начальный текст комментария (форма берёт его при монтировании) */
  comment?: string
  productName?: string
  submitLabel?: string
  attachments?: boolean
  fastenerRequest?: { marking: string; profile?: never } | { profile: string; marking?: never }
  /** Заявка из карточки. Текст и его черновики принадлежат расчёту на странице товара. */
  order?: {
    message: string
    editor: (disabled: boolean) => ReactNode
    onSuccess: () => void
  }
}

export function RequestFormModal({
  open,
  onOpenChange,
  title = 'Отправить заявку',
  description = 'Получите консультацию или коммерческое предложение',
  serviceId,
  productId,
  callback = false,
  comment,
  productName,
  submitLabel,
  attachments = true,
  fastenerRequest,
  order,
}: RequestFormModalProps) {
  const id = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [errors, setErrors] = useState<ReturnType<typeof validateRequestContact>>({})
  const [submitError, setSubmitError] = useState('')
  const [detailsOpen, setDetailsOpen] = useState(Boolean(comment))
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    comment: comment ?? '',
    policyAccepted: false,
  })

  const [requestFile, setRequestFile] = useState<UploadedFile | null>(null)
  const [partnerMapFile, setPartnerMapFile] = useState<UploadedFile | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const pending = useRef(false)
  const [byEmail, setByEmail] = useState(false)
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState('шт.')

  const handleFileChange = (
    e: ChangeEvent<HTMLInputElement>,
    type: 'request' | 'partner',
  ) => {
    const file = e.target.files?.[0]
    if (!file) return

    const uploadedFile: UploadedFile = {
      name: file.name,
      file,
    }

    if (type === 'request') {
      setRequestFile(uploadedFile)
    } else {
      setPartnerMapFile(uploadedFile)
    }

    e.target.value = ''
  }

  const removeFile = (type: 'request' | 'partner') => {
    if (type === 'request') {
      setRequestFile(null)
    } else {
      setPartnerMapFile(null)
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      comment: '',
      policyAccepted: false,
    })
    setByEmail(false)
    setQuantity('')
    setUnit('шт.')
    setRequestFile(null)
    setPartnerMapFile(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (pending.current) return

    const validation = validateRequestContact({ ...formData, email: byEmail ? formData.email : '' }, { nameRequired: false, byEmail })
    setErrors(validation)
    if (Object.keys(validation).length) {
      setSubmitError('')
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }

    const raw = quantity.trim().replace(',', '.')
    if (raw && (!/^\d+(\.\d{1,3})?$/.test(raw) || +raw <= 0 || +raw > 10000000 || (unit === 'шт.' && !Number.isInteger(+raw)))) {
      setSubmitError('Укажите положительное количество до 10 000 000. Штуки указывайте целым числом.')
      return
    }
    pending.current = true
    setIsSubmitting(true)
    setSubmitError('')

    try {
      const dto: CreateRequestDto = {
        name: formData.name.trim(),
        phone: byEmail ? undefined : formData.phone.trim(),
        preferredContact: byEmail ? 'Email' : 'Звонок',
        sourceForm: title,
        ...(raw ? { quantity: +raw, quantityUnit: unit } : {}),
        policyAccepted: formData.policyAccepted,
      }

      if (byEmail && formData.email.trim()) {
        dto.email = formData.email.trim()
      }

      const requestContext = fastenerRequest && [
        'Запрос по креплению',
        productName && `Товар — ${productName}`,
        fastenerRequest.marking && `Маркировка — ${fastenerRequest.marking}`,
        fastenerRequest.profile && `Профиль рельса — ${fastenerRequest.profile}`,
      ].filter(Boolean).join('\n')
      const message = order?.message ?? [requestContext, formData.comment.trim()].filter(Boolean).join('\n\n')
      if (message) {
        dto.comment = message
      }

      if (serviceId) {
        dto.serviceId = serviceId
      }

      if (productId) {
        dto.productId = productId
      }

      const result = await requestApi.create(dto, {
        requestFile: requestFile?.file,
        partnerMapFile: partnerMapFile?.file,
      })

      if (result?.preview) {
        toast.success('Запрос сохранён в локальном черновике')
      } else {
        toast.success('Заявка успешно отправлена! Мы свяжемся с вами в ближайшее время')
      }
      resetForm()
      setErrors({})
      order?.onSuccess()
      onOpenChange(false)
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Ошибка при отправке заявки. Попробуйте позже'

      const errors = Array.isArray(message) ? message : [message]
      setSubmitError(errors.join('. '))
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[role="alert"]')?.focus())
      errors.forEach((error: string) => {
        toast.error(error)
      })
    } finally {
      pending.current = false
      setIsSubmitting(false)
    }
  }

  const nameField = <FormField
    label="Имя или организация (необязательно)"
    htmlFor={`${id}-name`}
    error={errors.name}
    messageId={`${id}-name-error`}
  >
    <Input
      id={`${id}-name`}
      name="name"
      autoComplete="name"
      maxLength={120}
      aria-invalid={Boolean(errors.name)}
      aria-describedby={errors.name ? `${id}-name-error` : undefined}
      placeholder={order ? 'Ваше имя' : 'Как к вам обращаться'}
      value={formData.name}
      onChange={event => setFormData({ ...formData, name: event.target.value })}
      disabled={isSubmitting}
    />
  </FormField>

  const emailField = <FormField label="Электронная почта *" htmlFor={`${id}-email`} error={errors.email} messageId={`${id}-email-error`}>
    <Input
      id={`${id}-email`}
      name="email" required
      autoComplete="email"
      aria-invalid={Boolean(errors.email)}
      aria-describedby={errors.email ? `${id}-email-error` : undefined}
      type="email"
      placeholder={order ? 'mail@example.ru' : 'Email'}
      value={formData.email}
      onChange={event => setFormData({ ...formData, email: event.target.value })}
      disabled={isSubmitting}
    />
  </FormField>

  const phoneField = <FormField label={fastenerRequest ? 'Телефон (обязательно)' : 'Телефон *'} htmlFor={`${id}-phone`} error={errors.phone} messageId={`${id}-phone-error`}>
    <PhoneInput
      id={`${id}-phone`}
      name="phone"
      autoComplete="tel"
      aria-invalid={Boolean(errors.phone)}
      aria-describedby={errors.phone ? `${id}-phone-error` : undefined}
      value={formData.phone}
      onChange={(value) => setFormData({ ...formData, phone: value })}
      required
      disabled={isSubmitting}
    />
  </FormField>

  return (
    <Dialog
      open={open}
      onOpenChange={isSubmitting ? () => {} : onOpenChange}
      title={title}
      description={description}
      className={order ? 'max-w-[646px]! [overflow-wrap:anywhere] [&_h2]:text-2xl! [&_h2]:font-bold!' : 'max-w-lg'}
    >
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4 max-sm:[&_input]:text-base max-sm:[&_textarea]:text-base">
        {productName && <p className="rounded-lg bg-muted p-3 text-sm font-semibold">{productName}</p>}
        {order?.editor(isSubmitting)}
        {!callback && <fieldset disabled={isSubmitting}>
          <legend className="mb-2 text-sm font-bold">Как с вами связаться?</legend>
          <div className="flex gap-2">
            {['Телефон', 'Email'].map(method => (
              <label key={method} className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border text-sm font-semibold has-checked:border-primary has-checked:bg-primary/5">
                <input type="radio" name="contact" className="accent-primary" checked={byEmail === (method === 'Email')}
                  onChange={() => { setByEmail(method === 'Email'); setErrors({}) }} />
                {method}
              </label>
            ))}
          </div>
        </fieldset>}
        {byEmail ? emailField : phoneField}
        {productId && !order && !comment && <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <FormField label="Количество (необязательно)" htmlFor={id + '-qty'}>
              <Input id={id + '-qty'} inputMode="decimal" value={quantity} maxLength={12}
                onChange={event => setQuantity(event.target.value)} disabled={isSubmitting} />
            </FormField>
          </div>
          <select aria-label="Единица измерения" className="min-h-11 rounded-lg border border-border px-3" value={unit}
            onChange={event => setUnit(event.target.value)} disabled={isSubmitting}>
            {['шт.', 'м', 'т'].map(label => <option key={label}>{label}</option>)}
          </select>
        </div>}
        {fastenerRequest && nameField}

        {!fastenerRequest && (!order || attachments) && <details open={detailsOpen} onToggle={event => setDetailsOpen(event.currentTarget.open)} className={order ? '' : 'rounded-lg border border-border p-3'}>
          <summary className="cursor-pointer text-sm font-semibold text-primary">{order ? 'Прикрепить документы' : attachments && !callback ? 'Добавить комментарий или смету' : 'Добавить комментарий'} <span className="font-normal text-muted-foreground">(необязательно)</span></summary>
          <div className="mt-4 space-y-4">
            {nameField}

            {!order && <FormField label="Комментарий" htmlFor={`${id}-comment`}>
              <Textarea
                id={`${id}-comment`}
                name="comment"
                placeholder={
                  callback
                    ? 'Комментарий (удобное время для звонка)'
                    : 'Комментарий (адрес доставки)'
                }
                rows={3}
                value={formData.comment}
                onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                disabled={isSubmitting}
              />
            </FormField>}

            {!callback && attachments && (
            <div className="space-y-3">
              <label className="flex-1 block">
                <input
                  type="file"
                  className="peer sr-only"
                  onChange={(e) => handleFileChange(e, 'request')}
                  accept=".pdf,.doc,.docx,.xls,.xlsx"
                  disabled={isSubmitting}
                />
                <div className="flex items-center justify-between px-4 py-2 rounded-lg border border-border bg-muted cursor-pointer hover:bg-muted/80 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
                  <span className="text-sm font-medium">Прикрепить заявку</span>
                  <FiUpload className="w-4 h-4" />
                </div>
              </label>

              {requestFile && (
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-primary/10 text-sm">
                  <span className="truncate">{requestFile.name}</span>
                  <button
                    type="button"
                    onClick={() => removeFile('request')}
                    className="p-1 hover:bg-primary/20 rounded"
                    aria-label="Удалить файл"
                    disabled={isSubmitting}
                  >
                    <FiX className="w-4 h-4" />
                  </button>
                </div>
              )}

              <label className="flex-1 block">
                <input
                  type="file"
                  className="peer sr-only"
                  onChange={(e) => handleFileChange(e, 'partner')}
                  accept=".pdf,.doc,.docx,.xls,.xlsx"
                  disabled={isSubmitting}
                />
                <div className="flex items-center justify-between px-4 py-2 rounded-lg border border-border bg-muted cursor-pointer hover:bg-muted/80 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
                  <span className="text-sm font-medium">Прикрепить карту партнёра</span>
                  <FiUpload className="w-4 h-4" />
                </div>
              </label>

              {partnerMapFile && (
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-primary/10 text-sm">
                  <span className="truncate">{partnerMapFile.name}</span>
                  <button
                    type="button"
                    onClick={() => removeFile('partner')}
                    className="p-1 hover:bg-primary/20 rounded"
                    aria-label="Удалить файл"
                    disabled={isSubmitting}
                  >
                    <FiX className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
            )}
          </div>
        </details>}

        <div className="flex items-start gap-2">
          <Checkbox
            checked={formData.policyAccepted}
            onChange={(e) => setFormData({ ...formData, policyAccepted: e.target.checked })}
            id={`${id}-policy`}
            aria-invalid={Boolean(errors.policyAccepted)}
            aria-describedby={errors.policyAccepted ? `${id}-policy-error` : undefined}
            required
            disabled={isSubmitting}
          />
          <label
            htmlFor={`${id}-policy`}
            className="text-xs text-muted-foreground leading-tight cursor-pointer"
          >
            Я согласен с{' '}
            <a
              href="/privacy"
              className="text-primary hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              политикой конфиденциальности
            </a>
          </label>
        </div>
        {errors.policyAccepted && <p id={`${id}-policy-error`} className="text-xs text-primary">{errors.policyAccepted}</p>}
        {Object.keys(errors).length > 0 && <p role="alert" className="text-sm text-primary">Проверьте отмеченные поля.</p>}
        {submitError && <p role="alert" tabIndex={-1} className="text-sm text-primary">{submitError}</p>}

        <Button
          type="submit"
          variant="primary"
          size="md"
          className={order ? 'flex! w-full sm:ml-auto sm:w-auto' : 'w-full'}
          disabled={isSubmitting}
        >
          {isSubmitting
            ? 'Отправка...'
            : submitLabel ?? (callback
              ? 'Заказать звонок'
              : 'Отправить заявку')}
          {order && <FiSend aria-hidden />}
        </Button>
      </form>
    </Dialog>
  )
}
