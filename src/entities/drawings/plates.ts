import type { Drawing, Dimension } from './types.ts'
import { mm } from './international.ts'

export type Opening = [x: number, y: number, w: number, h: number, radius: number]
export interface Plate {
  id: string; code: string; variant?: number; style: 'spike' | 'small' | 'clip'
  length: number; width: number; seat?: number; start: number; pitch: number
  holes: Opening[]; rows: Dimension[]; standard: string; norm: string; point: string; note: string
}

// Вид сверху, начало в левом нижнем углу. Первые два отверстия квадратные.
// В изменении № 1 к ГОСТ 32694-2014 рисунки 1–5 и таблица 1 заменены.
const spikes: Plate[] = ([
  ['d65', 'Д-65', 360, 170, 104, 151, 59, 221],
  ['dn6-65', 'ДН6-65', 380, 185, 124, 151, 79, 221],
  ['sd65', 'СД-65', 330, 170, 89, 151, 59, 221],
  ['d50', 'Д-50', 310, 170, 88, 133, 53, 197],
  ['sd50', 'СД-50', 310, 170, 88, 133, 53, 197],
] as [string, string, ...number[]][]).map(([id, code, length, width, start, seat, offset, pitch], i) => {
  const x = start - 5
  const square = x - offset
  const six = i === 1
  const holes: Opening[] = [[square, 115, 18, 18, 2], [square + pitch, 70, 18, 18, 2],
    [x, six ? 45 : 52.5, 25, 18, 2], [x + seat + 10, 37.5, 25, 18, 2],
    [x + seat + 10, six ? 147.5 : 132.5, 25, 18, 2]]
  if (six) holes.push([x, 140, 25, 18, 2])
  return {
    id, code, style: 'spike', length, width, start, seat, pitch, holes,
    standard: 'ГОСТ 32694-2014', norm: 'gost-32694-2014', point: 'Изменение № 1, рисунок ' + (i + 1) + ', таблица 1.',
    note: 'Центры отсчитаны от нижнего торца на схеме. ' + (id.startsWith('sd')
      ? 'Подрельсовая площадка без подуклонки.' : 'Подуклонка площадки показана условно.'),
    rows: [['Подрельсовая площадка', mm(seat)], ['Квадратные отверстия', '2 × 18×18'], ['Прямоугольные отверстия', (six ? 4 : 3) + ' × 25×18'],
      ['Между осями крайних отверстий', mm(pitch)], ['Между внутренними рядами', mm(seat + 10)]],
  }
})

// ГОСТ 8142-89, термин «Д» оставлен в обозначении карточки каталога.
const small: Plate[] = [
  [18, 100, 52, 94, 16, 16, 16, 18],
  [24, 100, 52, 106, 16, 16, 16, 18],
  [33, 150, 76, 125, 16, 16, 16, 18],
  [33, 150, 76, 125, 18, 20, 18, 20],
].map(([n, width, across, pitch, a, b, c, d], i) => {
  const x = 33
  return {
    id: 'd' + n + (i === 3 ? '-2' : ''), code: 'Д-' + n, variant: n === 33 ? i - 1 : undefined, style: 'small',
    length: 185, width, start: x, pitch,
    holes: [[x, width / 2, c, d, 2], [x + pitch, (width - across) / 2, b, a, 2], [x + pitch, (width + across) / 2, b, a, 2]],
    standard: 'ГОСТ 8142-89', norm: 'gost-8142-89', point: 'Чертёж и таблица 1. Подкладка к рельсу Р' + n + '.',
    note: 'В стандарте подкладка обозначена по типу рельса. На схеме указаны межосевые расстояния. Привязка отверстий к краю показана условно.',
    rows: [['Продольный шаг L₂', mm(pitch)], ['Поперечный шаг L₁', mm(across)],
      ['Два отверстия a × b', a + '×' + b], ['Одно отверстие c × d', c + '×' + d]],
  }
})

// У КБ 65 два исполнения с разными габаритами. Пазы под клеммные болты
// расположены в ребордах и не входят в число сквозных отверстий основания.
const clips: Plate[] = ([
  ['kb65', 'КБ-65', 140, 151, 1, '1а'],
  ['kb65-2', 'КБ-65', 138, 151, 2, '1'],
  ['kb50', 'КБ-50', 138, 133, 0, '2'],
  ['kd65', 'КД-65', 165, 151, 0, '3'],
  ['kd50', 'КД-50', 165, 133, 0, '4'],
  ['sk65', 'СК-65', 165, 151, 0, '5'],
  ['sk50', 'СК-50', 165, 133, 0, '6'],
] as [string, string, number, number, number, string][]).map(([id, code, width, seat, variant, fig]) => {
  const kb = id.startsWith('kb')
  const holes: Opening[] = []
  for (const x of [30, 340]) {
    if (kb) holes.push([x, width / 2, 30, 46, 5])
    else for (const y of [32.5, 132.5]) holes.push([x, y, 26, 26, 13])
  }
  return {
    id, code, variant: variant || undefined, style: 'clip', length: 370, width, seat, pitch: 310,
    start: (370 - seat) / 2, holes, standard: 'ГОСТ 16277-2016', norm: 'gost-16277-2016',
    point: 'Рисунок ' + fig + '. Учтено изменение № 1.',
    note: 'Длина 370 мм приведена для справки. Пазы в ребордах и фаски показаны условно. ' +
      (kb ? 'Для железобетонных шпал.' : id.startsWith('kd') ? 'Для деревянных шпал с подуклонкой.' : 'Для стрелочных переводов без подуклонки.'),
    rows: [['Подрельсовая площадка', mm(seat)], ['Продольный шаг', '310'],
      ...(kb ? [['Два отверстия', '30×46']] as Dimension[] : [['Поперечный шаг', '100'], ['Четыре отверстия', 'Ø26']] as Dimension[]),
      ['Ширина паза', '27']],
  }
})

export const plates = [...small, ...spikes, ...clips]
export const plateSlug = (p: Plate) => 'podkladka-' + p.id
export const plateDrawings: Drawing[] = plates.filter(p => p.variant !== 2).map(p => ({
  slug: plateSlug(p), group: 'Подкладки', code: p.code, kind: 'Подкладка', heading: 'Чертёж подкладки ' + p.code,
  standard: p.standard, norm: p.norm, subtitle: p.style === 'clip' ? 'Раздельное скрепление' : 'Костыльное скрепление',
  sheets: plates.filter(q => q.code === p.code).map(q => ({
    id: plateSlug(q), label: q.variant ? 'Исполнение ' + q.variant : 'Вид сверху', note: q.note, point: q.point,
    rows: [['Длина', mm(q.length)], ['Ширина', mm(q.width)], ...q.rows],
  })),
}))
