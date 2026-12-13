import { useId, useRef, useState } from 'react'
import { FiCopy, FiDownload } from 'react-icons/fi'
import type { ProductDetailed } from '@/entities/product/api/product.api'
import { RequestFormModal } from '@/shared/ui/RequestFormModal'
import { productRequest } from '../model/product-request'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: ProductDetailed
  reference: boolean
  kind: 'price' | 'specification'
  lines: string[]
  extras: string[]
}

interface EditorProps {
  sku: string
  value: string
  onChange: (value: string) => void
  disabled: boolean
}

function RequestEditor({ sku, value, onChange, disabled }: EditorProps) {
  const id = useId()
  const field = useRef<HTMLTextAreaElement>(null)
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('Текст скопирован.')
    } catch {
      field.current?.select()
      setStatus('Текст выделен. Выберите «Копировать» или нажмите Ctrl+C.')
    }
  }
  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob(['\ufeff', value], { type: 'text/plain;charset=utf-8' }))
    link.download = `Заявка-${sku.replace(/[^\p{L}\d.-]+/gu, '-')}.txt`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 3000)
  }
  const action = 'flex size-11 items-center justify-center gap-1.5 rounded-lg bg-muted text-sm font-medium text-muted-foreground hover:text-primary sm:w-auto sm:bg-transparent'
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2 sm:gap-4">
        <label htmlFor={id} className="mr-auto text-sm font-semibold">Текст заявки</label>
        <button type="button" aria-label="Скопировать" title="Скопировать" className={action} onClick={copy}>
          <FiCopy aria-hidden /> <span className="hidden sm:inline">Скопировать</span>
        </button>
        <button type="button" aria-label="Сохранить текст" title="Сохранить текст" className={action} onClick={download}>
          <FiDownload aria-hidden /> <span className="hidden sm:inline">Сохранить текст</span>
        </button>
      </div>
      <textarea id={id} name="comment" ref={field} disabled={disabled}
        className="block h-56 min-h-28 w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-base leading-snug focus:ring-2 focus:ring-primary/50 sm:h-46"
        value={value} onChange={event => { onChange(event.target.value); setStatus('') }} />
      <p role="status" className="text-sm text-muted-foreground">{status}</p>
    </div>
  )
}

export function ProductRequestModal({ open, onOpenChange, product, reference, kind, lines, extras }: Props) {
  const request = productRequest(product, reference, lines, extras)
  const [drafts, setDrafts] = useState(() => new Map<string, string>())
  const value = drafts.get(request.comment) ?? request.comment
  const profile = product.categorySlug === 'kranovye-relsy' && product.title.match(/КР-?\d+/i)?.[0]
  const title = kind === 'price' ? 'Узнать цену партии' + (profile ? ' ' + profile : '')
    : 'Заявка на ' + (profile || (reference ? 'крепление' : 'товар'))
  return (
    <RequestFormModal
      key={request.comment}
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description=""
      productId={request.productId}
      attachments={!reference}
      order={{
        message: request.message(value),
        editor: disabled => (
          <RequestEditor sku={product.sku} value={value} disabled={disabled}
            onChange={edited => setDrafts(previous => new Map(previous).set(request.comment, edited))} />
        ),
        onSuccess: () => setDrafts(new Map()),
      }}
    />
  )
}
