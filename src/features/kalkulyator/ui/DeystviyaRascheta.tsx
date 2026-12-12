import { useState, type ReactNode } from 'react'
import { toast } from 'react-toastify'
import { Button } from '@/shared/ui/Button'
import { RequestFormModal } from '@/shared/ui/RequestFormModal'

/**
 * Две кнопки под расчётом на каждой вкладке: запросить цену (расчёт уходит
 * в комментарий заявки) и скопировать расчёт себе.
 */
export function DeystviyaRascheta({ tekst, chtoKopiruem = 'Расчёт', children }: {
  children?: ReactNode
  tekst: string | null
  /** «Расчёт» или «Ведомость» — попадает в подписи кнопки и сообщения */
  chtoKopiruem?: string
}) {
  const [zayavka, setZayavka] = useState(false)
  const [manual, setManual] = useState(false)
  const quote = chtoKopiruem === 'Ведомость'
  if (!tekst) return null

  const kopirovat = async () => {
    try {
      await navigator.clipboard.writeText(tekst)
      toast.success(`${chtoKopiruem} скопирован${chtoKopiruem === 'Ведомость' ? 'а' : ''}`)
    } catch {
      setManual(true)
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setZayavka(true)}>{quote ? 'Запросить КП' : 'Запросить цену по расчёту'}</Button>
        {children}
        <Button variant="secondary" onClick={kopirovat}>
          Скопировать {chtoKopiruem.toLowerCase()}
        </Button>
      </div>
      {manual && <textarea aria-label="Скопируйте текст вручную" className="w-full rounded-lg border p-3 text-sm" readOnly rows={5} value={tekst} onFocus={e => e.currentTarget.select()} />}

      {zayavka && (
        <RequestFormModal
          open
          onOpenChange={setZayavka}
          title={quote ? 'Запрос коммерческого предложения' : 'Запрос цены по расчёту'}
          description={`${chtoKopiruem} уже в комментарии — добавьте адрес доставки и сроки`}
          comment={tekst}
        />
      )}
    </>
  )
}
