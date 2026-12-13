import { FiCheck, FiPlus } from 'react-icons/fi'

export function SelectionButton({ label, active, onClick, compact, count }: {
  label: string
  active: boolean
  onClick: () => void
  compact?: boolean
  count?: number
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={'inline-flex shrink-0 items-center justify-center gap-1 font-semibold print:hidden ' + (compact
        ? 'min-h-11 text-[13px] text-primary hover:underline aria-pressed:text-emerald-800 @min-[430px]:min-h-8'
        : 'min-h-10 rounded-lg border border-border px-2 text-sm hover:border-accent aria-pressed:border-accent aria-pressed:bg-orange-50 aria-pressed:text-primary sm:px-3')}
    >
      {active ? <FiCheck aria-hidden size={16} /> : <FiPlus aria-hidden size={16} />}
      {active ? 'В заявке' : 'В заявку'}
      {!!count && ' · ' + count}
    </button>
  )
}
