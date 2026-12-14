import type { Dimension, Sheet } from './types.ts'
import { mm } from './international.ts'

// Размеры по Wirth Rail, Rail Catalogue, January 2023, с. 65–69, 91.
// Дополнительные размеры — ArcelorMittal, General Rail Catalogue (с. 63, 66, 10)
// и voestalpine, листы VI-1100, VI-1200, VI-1600. Единицы — мм и кг/м.
interface Profile {
  code: string
  page: number
  alias?: string
  standard: string
  h: number
  k: number
  b: number
  s: number
  mass: number
  depth: number
  foot: number
  top: number
  lip: number
  fillet: number
  toe: number
  bottom: number
  crown: number
  chord?: number
  sideDepth?: number
  topDepth?: number
  edge?: number
  // Знаменатели уклонов 1:n
  slope: number
  outer?: number
  // Радиус и уровень центра дуги шейки от низа подошвы.
  upper?: [number, number]
  lower?: [number, number]
  source: string
}

const specs: Profile[] = [
  { code: 'S20', page: 65, standard: 'DIN 5901', h: 100, k: 44, b: 82, s: 10, mass: 19.84,
    depth: 27, foot: 16.2, top: 9, lip: 3.5, fillet: 7, toe: 4, bottom: 0, crown: 200, sideDepth: 21.5, slope: 4,
    source: 'Радиус поверхности катания и уклоны по каталогу ArcelorMittal, с. 63.' },
  // Для S24 сохраняем исполнение с верхним скруглением R10. Неподтверждённые
  // радиусы поверхности катания и шейки используются только для силуэта.
  { code: 'S24', page: 66, standard: 'DIN 5901', h: 115, k: 53, b: 90, s: 10, mass: 24.43,
    depth: 30.5, foot: 16.5, top: 10, lip: 2, fillet: 6, toe: 3, bottom: 2, crown: 225, sideDepth: 23, slope: 4,
    upper: [578,47], lower: [578,47], edge: 7, source: 'Исполнение с верхним скруглением R10.' },
  { code: 'S30', page: 67, standard: 'DIN 5901', alias: '30E1', h: 108, k: 60.3, b: 108, s: 12.3, mass: 30.03,
    depth: 31, foot: 19.5, top: 8, lip: 1.6, fillet: 6.4, toe: 1.6, bottom: 1.6, crown: 305, chord: 45.493,
    topDepth: 8.83, sideDepth: 24, slope: 4.33, upper: [305,48.25], lower: [305,48.25], edge: 7,
    source: 'Геометрия 30E1 по листу voestalpine VI-1100.' },
  { code: 'S33', page: 68, standard: 'EN 13674-4', alias: '33E1', h: 134, k: 58, b: 105, s: 11, mass: 33.47,
    depth: 39, foot: 19, top: 14, lip: 2, fillet: 6, toe: 3, bottom: 2, crown: 225, chord: 31.99,
    topDepth: 14.53, slope: 4, upper: [100,77], lower: [160,47], edge: 9.5, outer: 13.67,
    source: 'Геометрия 33E1 по листу voestalpine VI-1200.' },
  { code: 'S41A', page: 69, standard: 'EN 13674-4', alias: '41E1', h: 138, k: 67, b: 125, s: 12, mass: 41.24,
    depth: 43, foot: 24, top: 10, lip: 2, fillet: 7, toe: 3, bottom: 1.5, crown: 400, chord: 48.205,
    topDepth: 10.71, slope: 3, upper: [100,78.53], lower: [140,48.53], edge: 9.48, outer: 11.32,
    source: 'Геометрия 41E1 по листу voestalpine VI-1600.' },
  { code: 'S49', page: 91, standard: 'EN 13674-1', alias: '49E1', h: 149, k: 67, b: 125, s: 14, mass: 49.39,
    depth: 51.5, foot: 27.5, top: 13, lip: 2, fillet: 7, toe: 3, bottom: 1.5, crown: 300, chord: 15.267,
    topDepth: 14, slope: 3, upper: [80,82], lower: [120,52], edge: 10.5, outer: 7.81,
    source: 'Геометрия 49E1 также сверена по каталогу ArcelorMittal, с. 10.' },
]

export const european = specs.map(p => ({
  ...p, id: p.code.toLowerCase(), type: 'european' as const, series: 'S' as const,
  family: p.code === 'S49' ? 'Магистральные' as const : 'Лёгкие' as const,
  norm: '', point: 'Wirth Rail, каталог 2023 г., с. ' + p.page + '. ' + p.source,
}))

export const ratio = (value: number) => '1:' + mm(value)
export const axialGap = (p: Profile) => mm(p.h - p.depth - p.foot)

export function seriesSheets(p: typeof european[number], slug: string, common: Dimension[]): Sheet[] {
  const { code, point } = p
  const depth: Dimension = ['Глубина головки по оси', mm(p.depth)]
  const foot: Dimension = ['Высота подошвы по оси', mm(p.foot)]
  const rim: Dimension = ['Верхнее скругление головки', mm(p.top)]
  const lip: Dimension = ['Нижнее скругление головки', mm(p.lip)]
  const neck: Dimension = ['Переход от головки к шейке', mm(p.fillet)]
  const base: Dimension = ['Переход от шейки к подошве', mm(p.fillet)]
  const toe: Dimension = ['Верхнее скругление пера', mm(p.toe)]
  const head: Dimension[] = [common[1], depth]
  if (p.chord) head.push(['Хорда центральной дуги', mm(p.chord)])
  if (p.topDepth) head.push([code === 'S49' ? 'Уровень замера ширины от верха' : 'До начала боковой грани от верха', mm(p.topDepth)])
  if (p.sideDepth) head.push(['Глубина у края до скругления', mm(p.sideDepth)])
  if (code !== 'S24') head.push(['Радиус поверхности катания по оси', mm(p.crown)])
  if (code === 'S49') head.push(['Боковая дуга поверхности катания', '80'], ['Уклон боковой грани', '1:17,2'])
  head.push(rim, lip, neck)
  if (code !== 'S24') head.push(['Уклон нижней грани головки', ratio(p.slope)])

  const sole: Dimension[] = [common[2], foot, ['От оси до края', mm(p.b / 2)],
    ['Половина толщины шейки', mm(p.s / 2)], ['От грани шейки до края', mm((p.b - p.s) / 2)]]
  if (p.edge) sole.push(['Высота у края до скругления', mm(p.edge)])
  if (code === 'S24') sole.push(['От края до перелома', '13'], ['Высота на переломе', '8,5'])
  sole.push(['Уклон полки у шейки', ratio(p.slope)])
  if (p.outer) sole.push(['Уклон полки у края', ratio(p.outer)], ['Радиус между уклонами', '40'])
  sole.push(base, toe)
  if (p.bottom) sole.push(['Нижнее скругление пера', mm(p.bottom)])

  const rows: Dimension[] = [...common, depth, foot, ['Между гранями по оси', axialGap(p)], rim, lip, neck, base, toe]
  const more: Dimension[] = []
  if (p.upper && p.lower && code !== 'S24') {
    more.push(['Радиус шейки вверху', mm(p.upper[0])], ['Радиус шейки внизу', mm(p.lower[0])])
    if (p.outer) more.push(['Прямой участок шейки', mm(p.upper[1] - p.lower[1])])
  }
  let note = 'Расстояние между гранями по оси вычислено из высоты рельса за вычетом глубины головки и высоты подошвы. Размеры даны до пересечения продолжений граней.'
  if (code === 'S30') note += ' Для 30E1 в каталоге voestalpine указано 30,13 кг/м. Массу партии сверьте по паспорту.'
  if (code === 'S41A') note += ' Этому профилю соответствует обозначение 41E1 (S41-R10).'
  const footNote = 'Показана правая половина симметричной подошвы. Горизонтальные размеры до оси и грани шейки рассчитаны по ширине подошвы и толщине шейки.'
    + (code === 'S24' ? ' Уклон 1:4 рассчитан по высотам 16,5 и 8,5 мм на участке 32 мм.' : '')
  return [
    { id: slug, label: 'Профиль', point, note, rows, more: more.length ? more : undefined },
    { id: slug + '-golovka', label: 'Головка', point, rows: head,
      note: code === 'S49' ? 'Ширина 67 мм задана на глубине 14 мм. По обе стороны от центральной дуги R300 расположены дуги R80.'
        : 'Глубина головки по оси измеряется от вершины до пересечения продолжений нижних граней.' },
    { id: slug + '-podoshva', label: 'Подошва', point, rows: sole,
      note: footNote + (code === 'S20' ? ' Высота края в каталогах различается. Уточните её по чертежу поставщика.' : '') },
  ]
}
