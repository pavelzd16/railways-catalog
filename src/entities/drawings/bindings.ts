import type { Product } from '../product/model/types.ts'
import { drawings } from './data.ts'
import { weldedSheet } from './library.ts'
import type { Drawing, Sheet } from './types.ts'

// Привязка только проверенных артикулов. Например, Р65, РП65, Р65К и накладка 1Р65 не взаимозаменяемы.
const offers: Record<string, string[]> = {
  'rels-rt62': ['TM-0127', 'TM-0128', 'TM-0132'],
  'rels-rt58': ['TM-0131'],
  'rels-or50': ['TM-0743'],
  'rels-or65': ['TM-0742'],
  'rels-rk50': ['TM-0745'],
  'rels-rk65': ['TM-0744'],
  'rels-r33': ['TM-0929'],
  'rels-rp50': ['TM-0445'],
  'rels-rp65': ['TM-0447'],
  'rels-rp75': ['TM-0105'],
  'podkladka-d18': ['TM-0017'],
  'podkladka-d24': ['TM-0022'],
  'podkladka-d33': ['TM-0042'],
  'podkladka-d50': ['TM-0066'],
  'podkladka-d65': ['TM-0075'],
  'podkladka-dn6-65': ['TM-0080'],
  'podkladka-sd50': ['TM-0086'],
  'podkladka-sd65': ['TM-0090'],
  'podkladka-kb50': ['TM-0002'],
  'rels-r65': ['TM-0747', 'TM-0748', 'TM-0749'],
  'rels-r50': ['TM-0750', 'TM-0751'],
  'rels-r43': ['TM-0051'],
  'rels-r38': ['TM-0037'],
  'rels-r24': ['TM-0073'],
  'rels-r18': ['TM-0069'],
  'rels-r11': ['TM-0063'],
  'rels-r8': ['TM-0078'],
  'rels-kr70': ['TM-0084', 'TM-0511'],
  'rels-kr80': ['TM-0088', 'TM-0777'],
  'rels-kr100': ['TM-0071', 'TM-0778'],
  'rels-kr120': ['TM-0081', 'TM-0779'],
  'rels-kr140': ['TM-0106', 'TM-0780'],
  'nakladka-2r65': ['TM-0083'],
  'bolt-m24x150': ['TM-0766'],
  'bolt-m27x160': ['TM-0765'],
}

type Offer = Pick<Product, 'sku' | 'gost' | 'condition' | 'title' | 'specs'>
export interface ProductSheet { drawing: Drawing; sheet: Sheet; label: string; hint?: string }

export function productSheets(product: Offer): ProductSheet[] {
  if (product.condition !== 'new') return []
  const kit = drawings.find(d => d.parts && d.sku === product.sku)
  if (kit) return [{ drawing: kit, sheet: kit.sheets[0], label: 'Состав узла', hint: kit.sheets[0].point }]
  const drawing = drawings.find(d => offers[d.slug]?.includes(product.sku))
  if (!drawing || !product.gost?.split(';').some(part => part.trim() === drawing.standard)) return []
  const spec = (label: string) => String(product.specs?.find(s => s.label === label)?.value ?? '')
  if (['TM-0131','TM-0132'].includes(product.sku) && spec('Тип по ГОСТ Р 55941-2014') !== drawing.code) return []
  if (drawing.code === 'Д-33' && !product.specs?.some(s => /16\s*×\s*18/.test(String(s.value)))) return []
  if (drawing.group === 'Болты' && spec('Исполнение') !== 'исполнение 1') return []
  const rail = drawing.family === 'Магистральные'
  const holes = spec('Болтовые отверстия').toLowerCase()
  const welded = rail && holes.includes('без отверстий')
  const drilled = rail && product.sku === 'TM-0751' && /с болтовыми отверстиями/i.test(product.title)
    && !welded && holes.includes('под болтовой стык')
  if (rail && !drilled && !welded) return []
  const main = welded ? weldedSheet(drawing) : drawing.sheets[0]
  if (!main) return []
  const result: ProductSheet[] = [{
    drawing, sheet: main,
    label: 'Чертёж с размерами',
  }]
  const foot = drawing.sheets.find(s => s.id.endsWith('-podoshva'))
  if (foot) result.push({ drawing, sheet: foot, label: 'Подошва' })
  const end = drilled && drawings.find(d => d.group === 'Отверстия' && d.code === drawing.code)
  if (end) result.push({ drawing: end, sheet: end.sheets[0], label: 'Отверстия',
    hint: 'На схеме вариант с тремя отверстиями. Число отверстий в партии уточните по спецификации.' })
  return result
}

export function calculatorDrawing(id: string) {
  return drawings.find(d => d.calculator === id)
}

export function normDrawings(slug: string, status: string) {
  return slug && status === 'active' ? drawings.filter(d => d.norm === slug) : []
}

const main = ['rels-r65', 'rels-r50', 'rels-r75']
const crane = ['rels-kr70', 'rels-kr80', 'rels-kr100', 'rels-kr120', 'rels-kr140']
const narrow = ['rels-r24', 'rels-r18', 'rels-r11', 'rels-r8']
const ends = ['otverstiya-r65', 'otverstiya-r50', 'otverstiya-r75']

// По теме конкретной статьи. Не подбираем по случайным упоминаниям в тексте.
const articles = new Map<string, string[]>([
  ['razmery-relsa-r65', ['rels-r65', 'otverstiya-r65']],
  ['rels-r50-ili-r65-dlya-podezdnogo-puti', ['rels-r50', 'rels-r65']],
  ['relsy-dt350-dt370ik-nt260', ['rels-r65', 'rels-r50']],
  ['relsy-zheleznodorozhnye', main],
  ['ves-1-metra-relsa', main],
  ['dlina-zheleznodorozhnogo-relsa', main],
  ['raschet-stoimosti-tonny-i-metra-relsov', main],
  ['vidy-relsov', ['rels-r65', 'rels-r24', 'rels-kr70']],
  // В таблице статьи Р43 указан по ГОСТ 7173-54. В библиотеке он по ГОСТ 30165-94.
  ['relsy-r65-r50-r43-r24-r18', ['rels-r65', 'rels-r50', 'rels-r24', 'rels-r18']],
  ['kranovye-relsy', crane],
  ['relsy-tipa-a', drawings.filter(d => d.series === 'A').map(d => d.slug)],
  ['kranovye-relsy-kr-70-kr-140', crane],
  ['uzkokolejnye-rudnichnye-relsy', [...narrow, 'rels-r38', 'rels-r43']],
  ['stykovye-nakladki', ['nakladka-1r65', 'nakladka-2r65', 'nakladka-1r50']],
  ['bolty-gajki-shajby-dlya-relsovyh-stykov', ['bolt-m27x160', 'bolt-m24x150', 'bolt-m22x135', 'gaika-m27', 'gaika-m24', 'gaika-m22']],
  ['rezka-sverlenie-shlifovka', ends],
  ['termitnaya-svarka-ili-boltovoj-styk', ['otverstiya-r65', 'nakladka-1r65', 'bolt-m27x160']],
])

export function articleDrawings(slug: string) {
  return (articles.get(slug) ?? []).flatMap(id => drawings.filter(d => d.slug === id))
}
