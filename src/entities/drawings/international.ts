import type { Drawing, Dimension } from './types.ts'

// Номинальные размеры в мм. Задаём пересечения прямых до скругления.
// DIN 536-1:1991-09, форма A. Координаты перелома отсутствуют у A150.
const a = [
  // k, B, b2, s, f1, f2, f3, H, h2, h3, r1, r2, r3, r4, r5, r6, кг/м
  [45, 125, 54, 24, 14.5, 11, 8, 55, 24, 20, 4, 400, 3, 4, 5, 4, 22.10],
  [55, 150, 66, 31, 17.5, 12.5, 9, 65, 28.5, 25, 5, 400, 5, 5, 6, 5, 31.80],
  [65, 175, 78, 38, 20, 14, 10, 75, 34, 30, 6, 400, 5, 5, 6, 5, 43.10],
  [75, 200, 90, 45, 22, 15.4, 11, 85, 39.5, 35, 8, 500, 6, 6, 8, 6, 56.20],
  [100, 200, 100, 60, 23, 16.5, 12, 95, 45.5, 40, 10, 500, 6, 6, 8, 6, 74.30],
  [120, 220, 120, 72, 30, 20, 14, 105, 55.5, 47.5, 10, 600, 6, 10, 10, 6, 100],
  [150, 220, 0, 80, 31.5, 0, 14, 150, 64.5, 50, 10, 800, 10, 30, 30, 6, 150.30],
].map(([k, b, b2, s, f1, f2, f3, h, h2, h3, top, crown, lip, upper, lower, toe, mass]) => ({
  series: 'A' as const, code: 'A' + k, aliases: [] as string[], k, b, b2, s, f1, f2, f3, h, h2, h3,
  top, crown, lip, upper, lower, toe, bottom: 1.5, mass, standard: 'DIN 536-1:1991-09',
  point: 'Форма A · номинальные размеры и теоретическая масса по DIN 536-1.',
}))

// Wirth Rail, Rail Catalogue, January 2023, с. 17–21. Используем метрическую колонку.
// У CR175 два обозначения радиуса верха в каталоге расходятся, размер не публикуем.
const us = [
  // №, k, B, s, H, кг/м, глубина по оси, f, угол, ширина вверху, радиусы
  [104, 63.5, 127, 25.4, 127, 52.04, 38.1, 26.99, 13, 63.5, 304.8, 7.94, 1.59, 88.9, 12.7, 12.7, 1.59],
  [105, 65.09, 131.76, 23.81, 131.76, 52.09, 45.24, 25.4, 13, 65.09, 304.8, 7.94, 1.59, 304.8, 6.35, 6.35, 1.59],
  [135, 87.31, 131.76, 31.75, 146.05, 67.39, 47.62, 26.99, 13, 76.2, 355.6, 11.11, 3.17, 304.8, 19.05, 19.05, 1.59],
  [171, 109.22, 152.4, 31.75, 152.4, 85.02, 50.8, 31.75, 12, 101.6, 0, 6.35, 6.35, 0, 19.05, 19.05, 12.7],
  [175, 107.95, 152.4, 38.1, 152.4, 86.8, 44.45, 28.87, 12, 102.35, 457.2, 11.11, 6.35, 0, 50.8, 28.57, 7.94],
].map(([id, k, b, s, h, mass, h2, f1, alpha, width, crown, top, lip, web, upper, lower, toe], i) => ({
  series: 'CR' as const, code: 'CR' + id, aliases: [['MRS51'], ['MRS52'], ['MRS67'], ['MRS85'], ['MRS87B', 'TR87']][i],
  k, b, s, h, mass, h2, f1, alpha, width, crown, top, lip, web, upper, lower, toe, bottom: 1.59,
  slope: Math.tan(alpha * Math.PI / 180), standard: 'ASTM A759-21',
  point: 'Размеры и масса по метрической таблице Wirth Rail, 2023, с. ' + (17 + i) + '.',
}))

// YB/T 5055-2025, табл. 3. Вспомогательные радиусы для формы схемы
// не выдаём за контрольные размеры редакции 2025 года.
const qu = [
  // k, B = H, s, кг/м, площадь (см²), центр тяжести от основания, h1, h2, R, R1, R2, r, r1, r2
  [70, 120, 28, 52.77, 67.22, 59.3, 32.5, 24, 400, 23, 38, 6, 6, 1.5],
  [80, 130, 32, 64.41, 82.05, 64.9, 35, 26, 400, 26, 44, 8, 6, 1.5],
  [100, 150, 38, 89.05, 113.44, 76.3, 40, 30, 450, 30, 50, 8, 8, 2],
  [120, 170, 44, 118.50, 150.95, 87, 45, 35, 500, 34, 56, 8, 8, 2],
].map(([k, b, s, mass, area, center, h2, f1, crown, lower, upper, top, toe, bottom]) => ({
  series: 'QU' as const, code: 'QU' + k, aliases: [] as string[], k, b, s, h: b, mass, area, center, h2,
  f1, crown, lower, upper, top, toe, bottom, slope: 0.25, standard: 'YB/T 5055-2025',
  point: 'Масса и положение центра тяжести по таблице 3. Геометрия подошвы по размерной схеме AGICO.',
}))

export const railSpecs = [...a, ...us, ...qu]
type Spec = typeof railSpecs[number]
export const mm = (value: number) => String(+value.toFixed(3)).replace('.', ',')
export const toeHeight = (p: Spec) => p.series === 'A' ? mm(p.f3) : '≈' + mm(+(p.f1 - p.b * p.slope / 2).toFixed(2))
export const seriesNames = { A: 'Европейские крановые рельсы', CR: 'Американские крановые рельсы', QU: 'Китайские крановые рельсы' }

export const internationalDrawings: Drawing[] = railSpecs.map(p => {
  const { code, series, aliases, standard, point } = p
  const slug = 'rels-' + code.toLowerCase()
  const main: Dimension[] = [
    ['Высота рельса', mm(p.h)], ['Ширина головки', mm(p.k)], ['Ширина подошвы', mm(p.b)], ['Толщина шейки', mm(p.s)],
  ]
  const foot: Dimension[] = [
    ['Высота у края до скругления', toeHeight(p)],
    [series === 'A' ? 'Высота у шейки' : 'Высота по оси', mm(p.f1)],
  ]
  const more: Dimension[] = []
  if (p.series === 'A') {
    main.push(['Глубина головки у шейки', mm(p.h2)], ['Глубина головки у края', mm(p.h3)])
    if (p.b2) foot.push(['Высота на переломе', mm(p.f2)], ['Между переломами', mm(p.b2)])
  } else {
    foot.push(['Наклон полки', p.series === 'CR' ? p.alpha + '°' : '1:4'])
    if (p.series === 'CR') {
      main.push(['Глубина головки по оси', mm(p.h2)])
      if (p.width !== p.k) main.push(['Ширина головки вверху', mm(p.width)])
      if (p.web) more.push(['Радиус шейки', mm(p.web)])
    } else {
      main.push(['От основания до центра тяжести', mm(p.center)])
    }
  }
  if (p.series !== 'QU') {
    if (p.crown && p.code !== 'CR175') more.push(['Радиус поверхности катания', mm(p.crown)])
    more.push(['Верхнее скругление головки', mm(p.top)], ['Нижнее скругление головки', mm(p.lip)],
      ['Радиус под головкой', mm(p.upper)])
    foot.push(['Радиус перехода к подошве', mm(p.lower)], ['Верхнее скругление края', mm(p.toe)])
    if (series === 'A') foot.push(['Нижнее скругление края', mm(p.bottom)])
  }
  let note = 'Высота со знаком ≈ рассчитана в точке пересечения верхней плоскости полки с боковой гранью до скругления.'
  if (p.series === 'A') {
    note = p.b2
      ? 'Наклон полки меняется на расстоянии ' + mm(p.b2 / 2) + ' мм от оси. Высоты у шейки и у края даны до скругления.'
      : 'От шейки до края полка имеет постоянный наклон. Высоты по краям наклонного участка даны до скругления.'
  }
  if (p.series === 'CR' && p.code === 'CR175') note += ' Скругление верха головки показано условно.'
  if (p.series === 'QU') note += ' Площадь сечения — ' + mm(p.area) + ' см².'
  return {
    slug, code, series, aliases, mass: p.mass, standard, norm: '', kind: 'Рельс', group: 'Профили', family: 'Крановые',
    heading: 'Чертёж кранового рельса ' + code, subtitle: seriesNames[series] + ' · серия ' + series,
    sheets: [
      { id: slug, label: 'Профиль', point, note, rows: [...main, ...foot.slice(0, 2)], more: [...more, ...foot.slice(2)] },
      { id: slug + '-podoshva', label: 'Подошва', point, note,
        rows: [['Ширина подошвы', mm(p.b)], ['От оси до края', mm(p.b / 2)], ['Вынос от грани шейки', mm((p.b - p.s) / 2)], ...foot] },
    ],
  }
})
