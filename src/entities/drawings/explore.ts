import type { Drawing, Sheet } from './types.ts'
import { RELSY } from '../../features/kalkulyator/model/dannye.ts'
import { measurement } from './library.ts'

export const fields = [
  { id: 'h', label: 'Высота рельса', hint: '180' },
  { id: 'b', label: 'Ширина подошвы', hint: '150' },
  { id: 'k', label: 'Ширина головки', hint: '74,59' },
]
export function railMass(d: Drawing) {
  return d.mass ?? (d.calculator ? RELSY.find(r => r.id === d.calculator)?.kgNaM : undefined)
}
export function displayMass(d: Drawing) {
  const value = railMass(d)
  return value == null ? '—' : (d.estimatedMass ? '≈' : '') + value.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 3 })
}
export function dimensionsSet(params: URLSearchParams) {
  return fields.some(field => params.get(field.id)?.trim())
}
export function matchesSize(d: Drawing, params: URLSearchParams) {
  if (!dimensionsSet(params)) return true
  if (!d.family) return false
  const tolerance = ['1', '3', '5'].includes(params.get('tol') ?? '') ? Number(params.get('tol')) : 0
  return fields.every(({ id, label }) => {
    const raw = params.get(id)?.trim()
    if (!raw) return true
    if (!/^\d{1,4}([.,]\d{0,3})?$/.test(raw)) return false
    const actual = Number(measurement(d,label).replace(',', '.'))
    return Math.abs(actual - Number(raw.replace(',', '.'))) <= tolerance + 1e-8
  })
}
export const thumbnail = (id: string) => '/drawings/views/' + id + '.webp'
export const modelCount = (items: Drawing[]) => items.reduce((count,d) => count + (d.family ? 1 : d.sheets.length),0)

export type Rulers = { top: boolean; horizontal: string; vertical: string }
export function modelSizes(d: Drawing, s: Sheet): Rulers | undefined {
  if (d.family) return { top: false, horizontal: measurement(d,'Ширина подошвы'), vertical: measurement(d,'Высота рельса') }
  if (d.group === 'Накладки' || d.group === 'Подкладки') {
    return { top: d.group === 'Подкладки', horizontal: s.rows[0][1], vertical: s.rows[1][1] }
  }
}
