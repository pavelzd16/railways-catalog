import type { Drawing, Dimension } from './types.ts'
import { mm } from './international.ts'
import { european, seriesSheets } from './series-s.ts'

// Размеры в миллиметрах, масса в кг/м. Таблицы приведены с действующими изменениями.
const tram = [
  // Н, b, B, k, C, a, n, масса, ширина верха, смещение шейки от оси подошвы
  [180.8, 58, 150, 35, 40.8, 14, -4.8, 57.59, 107, 0],
  [180, 56, 180, 36, 47, 21, -5, 60.59, 113, 7.09],
  [180.8, 58, 150, 35, 40.8, 23, 4.2, 62.10, 116, 0],
  [180, 56.03, 180, 34.44, 41, 25.53, 0, 62.37, 116, 8.96],
].map(([h, k, b, groove, depth, lip, rise, mass, total, shift], i) => ({
  id: ['rt58', 'rt60e', 'rt62', 'rt62e'][i], code: ['РТ58', 'РТ60Е', 'РТ62', 'РТ62Е'][i],
  family: 'Трамвайные' as const, type: 'tram' as const, h, k, b, s: 12, groove, depth, lip, rise, total, shift,
  mass, standard: 'ГОСТ Р 55941-2014', norm: 'gost-r-55941-2014',
  point: 'Таблицы 1 и Б.1, рисунок А.' + (i + 1) + ' с поправкой 2016 года.',
}))

const industrial = [
  // тип, Н, b, B, e, высота шейки, высота пера, масса, номер рисунка
  [50, 152, 71.59, 132, 16, 83, 10.5, 51.80, 1],
  [65, 180, 74.59, 150, 18, 105, 11.25, 64.88, 3],
  [75, 192, 74.59, 150, 20, 104.4, 13.55, 74.60, 5],
].map(([n, h, k, b, s, neck, toe, mass, fig]) => ({
  id: 'rp' + n, code: 'РП' + n, family: 'Промышленные' as const, type: 'industrial' as const,
  h, k, b, s, neck, toe, mass, standard: 'ГОСТ Р 51045-2014', norm: 'gost-r-51045-2014',
  point: 'Таблица 1 и рисунок А.' + fig + ' в редакции изменения № 1. Масса по таблице Б.1.',
}))

const switches = [
  // тип, H, b, e, короткое плечо, размер c, масса, ширина на расчётном уровне и его глубина, высота оси подошвы
  [50, 112, 73.83, 58, 14, 69.1, 64.06, 65, 14.2, 28],
  [65, 140, 77.33, 58, 18, 66.5, 81.17, 68.4, 14.5, 30],
  [75, 152, 74.84, 56.5, 20.5, 63.5, 87.68, 66.9, 14.5, 32],
].map(([n, h, k, s, short, c, mass, widthAt, level, floor], i) => ({
  id: 'or' + n, code: 'ОР' + n, family: 'Остряковые' as const, type: 'switch' as const,
  h, k, b: 132, s, short, c, mass, widthAt, level, floor,
  standard: 'ГОСТ Р 55820-2013', norm: 'gost-r-55820-2013',
  point: 'Таблицы 2 и Г.1, рисунок Г.' + (i + 1) + ' и примечание к Г.3. Учтено изменение № 2.',
}))

const guard = [
  [50, 172, 39, 70, 18, 21, 46.71, 10.5],
  [65, 200, 44, 72, 20, 24, 55.78, 10.5],
].map(([n, h, k, b, s, offset, area, toe], i) => ({
  id: 'rk' + n, code: 'РК' + n, family: 'Контррельсовые' as const, type: 'guard' as const,
  h, k, b, s, offset, toe, area, mass: +(area * .785).toFixed(2),
  standard: 'ГОСТ Р 55497-2013', norm: 'gost-r-55497-2013',
  point: 'Рисунок ' + (i + 1) + ', таблица А.1. Масса рассчитана по площади сечения при плотности 7850 кг/м³.',
}))

const mine = {
  id: 'r33', code: 'Р33', family: 'Рудничные' as const, type: 'mine' as const,
  h: 128, k: 60, b: 110, s: 12, neck: 68, toe: 8.54, mass: 33.48,
  standard: 'ТУ 14-2Р-383-2004', norm: '',
  point: 'Сортамент ЕВРАЗ НТМК, каталог 2025 года. Для поставок другого исполнения проверьте паспорт партии.',
}

// Метрические значения из сводных таблиц и листов Wirth Rail, 2023.
// ASCE80 — по таблице на с. 47 и карточке производителя (35/64 дюйма).
const foreign = [
  // H, головка, подошва, шейка, масса, глубина по оси, полка по оси, угол, лист
  [180, 120, 180, 40, 125, 64.75, 40, 12, 37],
  [150, 120, 155, 39, 100.2, 53, 31.5, 0, 41],
  [107.95, 60.33, 107.95, 12.30, 29.76, 31, 19.5, 13, 54],
  [127, 63.50, 127, 13.89, 39.68, 38.1, 22.23, 13, 56],
  [131.76, 65.09, 131.76, 14.29, 42.30, 39.29, 22.62, 13, 57],
].map(([h, k, b, s, mass, depth, foot, angle, page], i) => {
  const code = ['MRS125', 'CR100', 'ASCE60', 'ASCE80', 'ASCE85'][i]
  return {
    id: code.toLowerCase(), code, type: 'foreign' as const,
    family: i < 2 ? 'Крановые' as const : 'Лёгкие' as const,
    series: i < 2 ? 'Special' as const : 'ASCE' as const,
    h, k, b, s, mass, depth, foot, angle, norm: '',
    standard: i < 2 ? 'Специальный профиль' : 'Профиль ASCE',
    point: 'Метрические данные Wirth Rail, каталог 2023 г., с. ' + (i < 2 ? '32' : '47') + ' и ' + page + '.',
  }
})

export const specialSpecs = [...industrial, ...tram, ...switches, ...guard, mine, ...foreign, ...european]
export const specialDrawings: Drawing[] = specialSpecs.map(p => {
  const { code, standard, family, norm, point, mass } = p
  const slug = 'rels-' + p.id
  const rows: Dimension[] = [
    ['Высота рельса', mm(p.h)], ['Ширина головки', mm(p.k)], ['Ширина подошвы', mm(p.b)], ['Толщина шейки', mm(p.s)],
  ]
  let note = 'Сечение показано схематично. Контролируемые размеры проверяйте по документации на профиль.'
  if (p.type === 'tram') {
    rows.push(['Ширина желоба вверху', mm(p.groove)], ['Глубина желоба', mm(p.depth)],
      ['Толщина губы вверху', mm(p.lip)], ['Общая ширина верха', mm(p.total)])
    note = p.rise ? 'Кромка губы расположена на ' + mm(Math.abs(p.rise)) + ' мм ' + (p.rise > 0 ? 'выше' : 'ниже') + ' поверхности катания. Высота рельса измеряется до поверхности катания.' : 'Губа и поверхность катания находятся на одной высоте.'
  } else if (p.type === 'switch') {
    rows.push(['Короткое плечо подошвы', mm(p.short)], ['Размер c до сопряжения R15', mm(p.c)],
      ['Ширина на глубине ' + mm(p.level) + ' мм', mm(p.widthAt)])
    note = 'Остряковый профиль асимметричен. Короткое плечо на схеме слева. Ширина на расчётном уровне дана для стрелочного перевода.'
  } else if (p.type === 'guard') {
    rows.push(['Смещение грани шейки', mm(p.offset)], ['Высота правого пера', mm(p.toe)])
    note = 'Площадь сечения — ' + mm(p.area) + ' см². Верхний размер дан от вертикальной грани головки до продолжения внешней стороны шейки.'
    rows[1][0] = 'Ширина головки с выносом'
  } else if (p.type === 'european') {
    return { slug, group: 'Профили', kind: 'Рельс', code, family, mass, standard, norm, series: p.series,
      aliases: p.alias ? [p.alias] : undefined, heading: 'Чертёж рельса ' + code, subtitle: family + ' рельсы',
      sheets: seriesSheets(p, slug, rows) }
  } else if (p.type === 'foreign') {
    rows.push(['Глубина головки по оси', mm(p.depth)], ['Высота подошвы по оси', mm(p.foot)], ['Наклон полки', p.angle ? mm(p.angle) + '°' : '1:4'])
    note = 'Размеры по оси указаны до пересечения продолжений наклонных граней.' + (code === 'ASCE80' ? ' Для шейки использована сводная таблица производителя.' : '')
  } else {
    rows.push(['Высота шейки', mm(p.neck)], ['Высота пера подошвы', mm(p.toe)])
    if (p.type === 'industrial') note = 'Показано промышленное исполнение. Проверяйте обозначение РП и редакцию стандарта в документах партии.'
  }
  return { slug, group: 'Профили', kind: 'Рельс', code, family, mass, estimatedMass: p.type === 'guard',
    standard, norm, series: 'series' in p ? p.series : undefined,
    heading: 'Чертёж рельса ' + code, subtitle: family + ' рельсы',
    sheets: [{ id: slug, label: 'Профиль', point, note, rows }] }
})
