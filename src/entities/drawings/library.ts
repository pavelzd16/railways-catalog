import { fastenerPair } from './fastenerPair.ts'
import { hexBolts } from './hexBolts.ts'
import { jointBolts } from './jointBolts.ts'
import { specialSections } from './specialSections.ts'
import { craneKeywords } from './crane-mounts.ts'
import { drawings } from './data.ts'
import { craneFastenerNativePath } from '../../shared/seo/crane-fastener-draft.ts'
import type { Drawing, Sheet } from './types.ts'

export const libraryPath = '/chertezhi'
export const trail = [{ label: 'Главная', href: '/' }, { label: 'Чертежи и размеры', href: libraryPath }]
export const comparePath = libraryPath + '/sravnenie'
export const drawingPath = (d: Drawing) => libraryPath + '/' + d.slug
export const hasModel = (d: Drawing) => ['Профили', 'Болты', 'Гайки', 'Подкладки', 'Узлы', 'Накладки', 'Отверстия'].includes(d.group)
export const modelPath = (d: Drawing, id = d.slug, mode: '3d' | 'kreplenie' = '3d') => drawingPath(d) + '?vid=' + mode +
  (id !== d.slug ? '&list=' + id.slice(d.slug.length + 1) : '')
export const profiles = drawings.filter(d => d.family)

export function weldedSheet(d: Drawing): Sheet | undefined {
  if (!['rels-r65','rels-r50'].includes(d.slug)) return
  const main = d.sheets[0]
  return {
    ...main, id: d.slug + '-svarka', label: 'Без отверстий',
    note: 'Исполнение без болтовых отверстий. Знаком ≈ отмечены размеры, рассчитанные по профилю.',
    more: main.more?.filter(([name]) => !name.includes('отверсти')),
  }
}

const fullSheets = new Set(profiles.flatMap(d => {
  const welded = weldedSheet(d)
  return welded ? [d.slug, welded.id] : [d.slug]
}))

fullSheets.add('rels-r33-tm0018')
export const boltSections = [...hexBolts, ...jointBolts].map(item => item.drawing)
for (const d of [...specialSections, ...boltSections, ...fastenerPair]) fullSheets.add(d.slug)

export const isFullRailSheet = (id: string) => fullSheets.has(id)
export function filePath(id: string, format: 'svg' | 'pdf' | 'glb' = 'svg') {
  const folder = format !== 'glb' && isFullRailSheet(id) ? '/drawings/full/' : '/drawings/'
  return folder + id + '.' + format
}

export function findDrawing(path: string) {
  return drawings.find(d => drawingPath(d) === path)
}

export function preview(d: Drawing) {
  return filePath(d.slug + (d.family ? '-kontur' : ''))
}

function normalize(text: string) {
  return text.toLowerCase().replace(/ё/g, 'е').replace(/а/g, 'a').replace(/с/g, 'c').replace(/в/g, 'b').replace(/[rp]/g, 'р').replace(/k/g, 'к')
    .replace(/m/g, 'м').replace(/[x×]/g, 'х').replace(/[^а-яa-z0-9]/g, '')
    .replace(/(\d)е(?=\d)/g, '$1e')
}

export function searchDrawings(query: string, group: string) {
  const q = normalize(query)
  const words = query.trim().split(/\s+/).map(normalize).filter(Boolean)
  return drawings.filter(d => {
    if (group && d.group !== group) return false
    // В запросе «S 20» части марки не должны по отдельности совпадать с годом или адресом.
    if (/^((s|uic)\d+[a-z]?|\d+e\d+)$/.test(q)) return [d.code, ...(d.aliases ?? [])].some(label => normalize(label).startsWith(q))
    if (/^(?:у|п)[1-3]$/.test(q)) return craneKeywords(d.slug).some(name => normalize(name).endsWith(q))
    const values = [d.code, d.slug.replace(/^[^-]+-/, ''), ...(d.aliases ?? []), ...(d.series === 'CR' ? [d.code.slice(2) + ' CR'] : []), d.heading, d.standard, d.kind + d.code, d.group, d.family ?? '', d.subtitle, ...d.sheets.map(s => s.label), ...craneKeywords(d.slug)]
      .map(normalize)
    return values.some(field => field.includes(q)) ||
      (words.length > 1 && words.every(word => values.some(field => field.includes(word))))
  })
}

export function measurement(d: Drawing, label: string) {
  return d.sheets[0].rows.find(([key]) => key.startsWith(label))?.[1] ?? '—'
}

export function dimensions(d: Drawing) {
  return d.sheets[0].rows.slice(0, 3).map(([name, value]) => name.toLowerCase() + ' ' + value).join(', ')
}

export function catalogLink(d: Drawing) {
  if (d.kitUrl) return d.kitUrl
  if (d.series) return craneFastenerNativePath + '#rail-tables'
  if (d.group === 'Подкладки') return '/catalog/zhd-podkladki'
  if (d.family === 'Трамвайные') return '/catalog/zheleznodorozhnye-relsy/tramvajnye-relsy'
  if (d.family === 'Остряковые' || d.family === 'Контррельсовые') return '/catalog/zheleznodorozhnye-relsy/relsy-dlya-strelochnyh-perevodov'
  if (d.family === 'Промышленные') return '/catalog/zheleznodorozhnye-relsy/promyshlennye-relsy'
  if (d.group === 'Накладки') return '/catalog/stykovye-zhd-nakladki/' + d.slug.replace(/r(\d+)/, 'r-$1')
  if (d.group === 'Гайки') return '/catalog/zhd-krepezh/gajki-dlya-boltov-relsovykh-stykov'
  if (d.group === 'Болты') return '/catalog/zhd-krepezh/zheleznodorozhnye-bolty'
  if (d.family === 'Крановые') return '/catalog/kranovye-relsy/relsy-kranovye-kr-' + d.code.slice(2)
  const part = d.family === 'Узкоколейные' ? 'uzkokolejnye-relsy'
    : d.family === 'Рудничные' ? 'rudnichnye-relsy' : 'magistralnye-relsy'
  return '/catalog/zheleznodorozhnye-relsy/' + part
}

export function relatedDrawings(d: Drawing) {
  if (d.series === 'S' || d.series === 'UIC') return profiles.filter(p => (p.series === 'S' || p.series === 'UIC') && p !== d)
  if (d.parts) return drawings.filter(item => item !== d && (item.parts || item.slug === 'rels-r65' || (d.code === 'КБ-65' && item.slug === 'podkladka-kb65')))
  return drawings.filter(item => item !== d && (item.code === d.code ||
    (d.family ? item.family === d.family && item.series === d.series : item.group === d.group)))
}

export function comparisonLink(first: Drawing, second?: Drawing) {
  // У S41A и S49 совпадают ширина головки и подошвы, но различаются высота и шейка.
  const pairs: Record<string, string> = { S41A: 'S49', S49: 'S41A', S31: 'S30', UIC54: 'S49' }
  if (!second && pairs[first.code]) second = profiles.find(p => p.code === pairs[first.code])
  const other = second ?? profiles.find(p => p !== first && p.family === first.family && p.series === first.series) ?? profiles.find(p => p !== first && p.family === first.family) ?? profiles[0]
  return comparePath + '?a=' + first.slug + '&b=' + other.slug
}

export function comparisonPair(query: URLSearchParams) {
  const a = profiles.find(d => d.slug === query.get('a')) ?? profiles[0]
  const b = profiles.find(d => d !== a && d.slug === query.get('b')) ?? profiles.find(d => d !== a)!
  return [a, b]
}

export function categoryComparison(category: string, sub?: string) {
  if (category !== 'zheleznodorozhnye-relsy' && category !== 'kranovye-relsy') return
  const path = '/catalog/' + category + (sub ? '/' + sub : '')
  const first = profiles.find(d => sub ? catalogLink(d) === path : catalogLink(d).startsWith(path + '/'))
  if (first) return comparisonLink(first)
}
