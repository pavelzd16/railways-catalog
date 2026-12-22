import type { Dimension, Drawing, Sheet } from './types.ts'
import { RELSY } from '../../features/kalkulyator/model/dannye.ts'
import { measurement, profiles } from './library.ts'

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

export type Rulers = { top: boolean; horizontal: string; vertical: string; names: [string, string] }
export function modelSizes(d: Drawing, s: Sheet): Rulers | undefined {
  if (d.family) return { top: false, names: ['Подошва', 'Высота'], horizontal: measurement(d,'Ширина подошвы'), vertical: measurement(d,'Высота рельса') }
  if (d.group === 'Профили') return { top: false, names: ['Ширина', 'Высота'], horizontal: s.rows[0][1], vertical: s.rows[1][1] }
  if (d.group === 'Накладки' || d.group === 'Подкладки') {
    const top = d.group === 'Подкладки'
    return { top, names: ['Длина', top ? 'Ширина' : 'Высота'], horizontal: s.rows[0][1], vertical: s.rows[1][1] }
  }
}

export type MainSizes = { rows: Dimension[]; rail?: string }

// Сохраняем точность и обозначения из таблицы, включая разные толщины у КР70.
export function mainSizes(d: Drawing, sheet: Sheet): MainSizes | undefined {
  if (d.parts) {
    // У сборок в таблице номера позиций. Подписываем только известный профиль.
    const rail = d.parts.find(([key]) => key === 'rail')?.[1]
    const profile = profiles.find(p => 'Рельс ' + p.code === rail)
    if (!profile) return
    return { rail, rows: profileSizes(profile) }
  }
  if (d.family) return { rows: profileSizes(d) }
  if (d.group === 'Профили') return { rows: sheet.rows }
  const rows = sheet.rows
  switch (d.group) {
    case 'Подкладки':
      return { rows: rows.slice(0, 3) }
    case 'Накладки':
      return { rows: rows.slice(0, 2) }
    case 'Болты':
      if (rows.length < 4) return { rows }
      return { rows: [['Резьба', rows[0][1]], rows[1], rows[2], ['Шаг', rows[3][1]]] }
    case 'Гайки':
      return { rows: [rows[0], ['Под ключ', rows[2][1]], ['Высота', rows[3][1]], ['Шаг', rows[1][1]]] }
    case 'Отверстия':
      return { rows: [rows[1], rows[2], ['От торца до 1-й оси', rows[3][1]]] }
  }
}

function profileSizes(d: Drawing): Dimension[] {
  const rows = d.sheets[0].rows
  const head = rows.find(([key]) => key.startsWith('Ширина головки'))!
  const web = rows.filter(([key]) => key.startsWith('Толщина шейки'))
  return [
    ['Высота', measurement(d, 'Высота рельса')],
    ['Подошва', measurement(d, 'Ширина подошвы')],
    [head[0].replace('Ширина головки', 'Головка'), head[1]],
    [web.length > 1 ? 'Шейка S₁ / S₂' : 'Шейка', web.map(([, value]) => value).join(' / ')],
  ]
}
