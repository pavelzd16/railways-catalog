import { useState } from 'react'
import { FiArrowUpRight, FiChevronRight } from 'react-icons/fi'
import { Dialog } from '@/shared/ui/Dialog'
import { fitDocuments } from '../../model/crane-fastener-markings'
import { clipConditions, clipSelection, craneClips } from '../../model/crane-accessories'
import { SelectionButton } from './SelectionButton'

const control = 'mt-1 min-h-11 w-full min-w-0 rounded-lg border border-border bg-white px-2 text-sm font-medium text-foreground'

export function ElasticPicker({ code, selected, onChange }: {
  code: string
  selected: string[]
  onChange: (next: string[]) => void
}) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState('')
  const [mount, setMount] = useState('')
  const clips = craneClips(code)
  const filtered = !!type || !!mount
  const rows = filtered ? craneClips(code, type, mount) : clips
  const selection = clipSelection(code, selected)
  function reset() {
    setType('')
    setMount('')
  }

  return <>
    <button
      type="button"
      aria-haspopup="dialog"
      className="min-h-11 flex-1 text-left hover:underline @min-[430px]:flex-auto"
      onClick={() => { reset(); setOpen(true) }}
    >
      <span className="flex items-center gap-1 text-sm font-semibold">Эластичный <FiChevronRight className="text-primary" aria-hidden /></span>
      <span className="mt-0.5 block text-xs text-muted-foreground">
        {selection.count ? 'Выбрано для ' + code + ' · ' + selection.count : code + ' · ' + clips.length + ' вариантов'}
      </span>
    </button>
    <SelectionButton compact
      label={selection.active ? 'Убрать эластичные прижимы из заявки' : 'Добавить запрос на подбор эластичного прижима для ' + code}
      active={selection.active} count={selection.count} onClick={() => onChange(selection.toggle())}
    />
    <Dialog
      title={'Эластичные прижимы для ' + code}
      open={open}
      onOpenChange={setOpen}
      className="max-w-[760px] rounded-[16px] sm:[&_h2]:text-2xl"
      footer={<div className="flex items-center justify-between gap-3">
        <div className="text-sm">
          <strong aria-live="polite">
            {selection.count ? 'В заявке · ' + selection.count : selection.active ? 'В заявке подбор для ' + code : 'Можно выбрать несколько моделей'}
          </strong>
          <p className="mt-1 text-xs text-muted-foreground">Исполнение сверим с проектом при расчёте.</p>
        </div>
        <button type="button" className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-accent-foreground hover:bg-orange-400 sm:px-6" onClick={() => setOpen(false)}>
          Готово
        </button>
      </div>}
    >
      <div className="grid gap-3 text-[13px] font-semibold text-muted-foreground sm:grid-cols-2">
        <label className="min-w-0">Тип крепления
          <select className={control} value={type} onChange={event => setType(event.target.value)}>
            <option value="">Все типы</option>
            <option value="bolted">Болтовой</option>
            <option value="welded">С приварным основанием</option>
          </select>
        </label>
        <label className="min-w-0">Условия монтажа
          <select className={control} value={mount} onChange={event => setMount(event.target.value)}>
            <option value="">Все варианты</option>
            <option value="with">С прокладкой</option>
            <option value="without">Без прокладки</option>
          </select>
        </label>
      </div>
      <div className="mt-3 flex min-h-9 flex-wrap items-center justify-between gap-x-3 border-b border-border text-sm font-semibold">
        <span role="status">{code} · Показано {rows.length} из {clips.length}</span>
        {filtered && <button className="min-h-9 text-primary hover:underline" type="button" onClick={reset}>Сбросить фильтры</button>}
      </div>
      {rows.length ? (
        <ul aria-label="Прижимы по профилю рельса" className="divide-y divide-border">
          {rows.map(clip => (
            <li key={clip.href} className="grid items-center gap-2 py-3.5 text-sm sm:grid-cols-[1.15fr_1fr_auto]">
              <div>
                <a className="inline-flex items-center gap-1 text-[15px] font-bold hover:underline" href={clip.href} target="_blank" rel="noopener">
                  {clip.name}<FiArrowUpRight aria-hidden className="text-primary" />
                </a>
                <p className="mt-1 text-[13px] text-muted-foreground">{clip.type === 'bolted' ? 'Болтовой' : 'С приварным основанием'}</p>
              </div>
              <span title={clip.sources.map(s => fitDocuments[s.doc].title).join(', ')}>
                {selection.chosenCondition(clip) ?? clipConditions(clip)}
              </span>
              <SelectionButton label={clip.name + ' в заявке'} active={selection.includes(clip)} onClick={() => onChange(selection.toggle(clip))} />
            </li>
          ))}
        </ul>
      ) : <p className="py-4 text-sm">Для выбранных условий прижимов в справочнике нет.</p>}
    </Dialog>
  </>
}
