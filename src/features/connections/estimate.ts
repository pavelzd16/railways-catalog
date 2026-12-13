import type { Connection } from './options.ts'
import { variantName } from './guide.ts'

export type Inputs = { length:string; pitch:string; lines:string; count:string }
export const initialInputs: Inputs = { length:'', pitch:'', lines:'2', count:'1' }

function whole(text:string) {
  return /^\d{1,7}$/.test(text.trim()) ? Number(text) : 0
}

export function estimate(c: Connection, inputs: Inputs, byLength: boolean) {
  let total = whole(inputs.count)
  let basis = c.kind === 'joint' ? 'По числу стыков' : 'По числу узлов'
  let metres = 0
  if (byLength && c.kind !== 'joint') {
    const length = inputs.length.trim().replace(',','.')
    const mm = /^\d{1,6}(\.\d{1,3})?$/.test(length) ? Math.round(Number(length)*1000) : 0
    const pitch = whole(inputs.pitch)
    const lines = whole(inputs.lines)
    if (!mm || !pitch || !lines || lines > 100) return
    const perLine = Math.ceil(mm / pitch) + 1
    total = lines * perLine
    metres = mm * lines / 1000
    basis = length.replace('.', ',') + ' м на нить · шаг до ' + pitch + ' мм · ' + perLine + ' узл. × ' + lines + ' нит.'
  }
  if (!total || total > 9999999) return
  const pad = c.parts.some(p => p.id === 'pad')
  const rows = c.parts.filter(p => !['rail','beam','sleeper','pad'].includes(p.id)).map(p => ({
    ...p, total:p.count * total,
  }))
  const name = c.kind === 'joint' ? 'Стык ' + variantName(c) : c.rail + ' · ' + variantName(c)
  const standard = c.kind === 'plates' ? 'ГОСТ 24741-2016' : c.kind === 'joint' ? 'ГОСТ 33184-2014 (накладки)' :
    c.kind === 'support' ? c.fastening.reference : 'Технический лист ' + c.clip.brand + ' ' + c.clip.code
  const notes = [
    ...(pad ? [metres ? 'Подрельсовая прокладка по длине нитей — ' + metres.toLocaleString('ru-RU') + ' м без запаса.' :
      'Длину сплошной подрельсовой прокладки указывают отдельно.'] : []),
    ...(c.kind === 'clip' ? ['Вставки входят в прижимы. Состав поставки уточняют по паспорту.'] : []),
    'Только детали крепления без рельсов, опор и запаса. Сверьте исполнение, количество и расположение узлов с проектом.',
  ]
  return { name, standard, total, rows, basis, notes }
}
export type Estimate = NonNullable<ReturnType<typeof estimate>>
export function requestText(e: Estimate) {
  return ['Прошу рассчитать стоимость комплекта. ' + e.name, e.basis + ' · всего ' + e.total,
    ...e.rows.map(r => r.name + ' — ' + r.total + ' шт.'), ...e.notes.filter(n=>n.includes('прокладк'))].join('\n')
}
