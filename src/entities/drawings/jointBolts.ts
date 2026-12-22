import type { Drawing, Dimension } from './types.ts'

// Для двух одиночных болтов подтверждены только размер резьбы и длина.
// Остальные параметры условной геометрии задаются отдельно в генераторе.
export const jointBolts = [
  { sku: 'TM-0057', d: 24, l: 150, b: 66, p: 3, D: 40, k: 14, V: 33, V1: 32, h: 12 },
  { sku: 'TM-0067', d: 27, l: 160, b: 66, p: 3, D: 46, k: 17, V: 38, V1: 37, h: 12 },
  { sku: 'TM-0512', d: 16, l: 72, b: 35, p: 2, D: 27, k: 9.5, V: 22, V1: 21, h: 9 },
  { sku: 'TM-0807', d: 16, l: 70 },
  { sku: 'TM-0809', d: 24, l: 135 },
].map(params => {
  const { sku, d, l, b, p } = params
  const code = 'М' + d + '×' + l
  const slug = 'joint-m' + d + 'x' + l
  const narrow = d === 16
  const standard = !b ? '' : narrow ? 'ГОСТ 8144-73' : 'ГОСТ 11530-2014'
  const note = !b
    ? 'В карточке указаны диаметр и длина (' + code + '). Головка, подголовок и резьба показаны условно. Для подбора нужен чертёж изготовителя.'
    : 'Размеры на чертеже относятся к болту. На модели он показан с гайкой' + (narrow ? '' : ' и пружинной шайбой') + '. Уточните комплектность при заказе.'
  const rows: Dimension[] = [['Резьба', 'М' + d], ['Длина', String(l)]]
  if (b && p) rows.push(['Длина резьбы', String(b)], ['Шаг', String(p)])
  const drawing: Drawing = {
    sku, slug, code, standard, group: 'Болты', norm: '', kind: 'Стыковой болт',
    heading: 'Стыковой болт ' + code + (b ? ' в сборе' : ''), subtitle: b ? 'В сборе' : 'Без гайки',
    sheets: [{ id: slug, label: code, point: !b ? sku : narrow ? 'Черт. 1' : 'Рис. 1а · Табл. 1', note, rows }],
  }
  return { ...params, drawing }
})
