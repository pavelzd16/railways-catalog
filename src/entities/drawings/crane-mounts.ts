// ГОСТ 24741-2016, табл. 1–3. Ось болтов отсчитывается от оси балки.
// Размеры планок и смещение оси указаны в мм.
export const stops = {
  У1: 8, У2: 10, У3: 12,
}
export const presses = {
  П1: { width: 125, short: 55, long: 70 },
  П2: { width: 115, short: 50, long: 65 },
}
export const platePairs = [
  { slug: 'rels-kr70', rail: 'КР70', stop: 'У1', press: 'П1', axis: 95 },
  { slug: 'rels-kr80', rail: 'КР80', stop: 'У1', press: 'П2', axis: 100 },
  { slug: 'rels-kr100', rail: 'КР100', stop: 'У2', press: 'П1', axis: 110 },
  { slug: 'rels-kr120', rail: 'КР120', stop: 'У3', press: 'П1', axis: 120 },
] as const

// Техлисты Gantrail 3120/15, 1120/21 и 1220/20, DO/06/26, стр. 1–2.
// Только прямые совпадения с профилями библиотеки. В техлисте 1220/20
// две строки MRS 125 с разными габаритами, поэтому эту марку не объединяем.
export type Clip = {
  code: string
  brand: 'Gantrail' | 'Sinchold'
  mount: 'bolted' | 'welded'
  bolts: 1 | 2
  // Для исполнения Q применима только схема с подрельсовой прокладкой.
  padQ?: string[]
  width: number
  length: number
  height: number
  with: string[]
  without: string[]
}
export const clips: Clip[] = [
  { code: '3120/15/35', brand: 'Gantrail', mount: 'bolted', bolts: 1, width: 90, length: 70, height: 35,
    with: ['A65','A75','A100','QU70','QU80'], without: ['A65','A75','A100','QU70','QU80'] },
  { code: '1120/21/38', brand: 'Gantrail', mount: 'welded', bolts: 1, width: 98, length: 92, height: 38,
    with: ['A75'], without: ['A75','A100','A120','A150','QU100','QU120','CR100'] },
  { code: '1220/20/40', brand: 'Gantrail', mount: 'welded', bolts: 2, width: 92, length: 150, height: 40,
    with: ['A100','A120','QU100'], without: ['A100','A120','A150','QU100','QU120','CR100'] },
  // Sinchold. Паспорта соответствующих исполнений, стр. 1–2. S и H указаны
  // отдельно от Q. Профили P50/P75 не приравниваем к российским по обозначению.
  { code: '3124/15/42', brand: 'Sinchold', mount: 'bolted', bolts: 1, width: 100, length: 85, height: 42,
    with: ['A100','A120','QU70','QU80','QU100'], without: ['A100','A120','QU70','QU80','QU100'] },
  { code: '3224/15/45', brand: 'Sinchold', mount: 'bolted', bolts: 2, width: 100, length: 165, height: 45,
    with: ['A120','A150','QU100','QU120'], without: ['A120','A150','QU100','QU120'] },
  { code: '9120/15/38', brand: 'Sinchold', mount: 'welded', bolts: 1, width: 90, length: 75, height: 38,
    with: ['A100','A120','QU80','QU100'], without: ['A100','A120','QU80','QU100'] },
  { code: '9220/20/45', brand: 'Sinchold', mount: 'welded', bolts: 2, width: 92, length: 150, height: 45,
    with: ['A120','A150','QU120','A100','QU70','QU80'], without: ['A120','A150','QU120'], padQ: ['A100','QU70','QU80'] },
]

export function clipSlug(clip: Clip) {
  return clip.brand.toLowerCase() + '-' + clip.code.replaceAll('/', '-')
}

export function craneKeywords(slug: string): string[] {
  const pair = platePairs.find(p => p.slug === slug)
  if (pair) return ['планки', 'планка упорная ' + pair.stop, 'планка прижимная ' + pair.press,
    pair.stop + pair.press, 'ГОСТ 24741-2016']
  const rail = slug.slice(5).toUpperCase()
  if (!slug.startsWith('rels-')) return []
  return clips.filter(c => c.without.includes(rail) || c.with.includes(rail))
    .flatMap(c => ['Эластичные прижимы', 'Эластичное крепление', c.brand + ' ' + c.code,
      c.brand === 'Sinchold' ? 'Синшолд ' + c.code : 'Гантрейл ' + c.code])
}

export const craneShortcuts = [
  ...platePairs.map(p => ({ slug: p.slug, scene: '', label: p.rail + ' · ' + p.stop + ' + ' + p.press })),
  { slug: 'rels-a100', label: 'A100 · Gantrail', scene: 'gantrail-3120-15-35-a100' },
  { slug: 'rels-a120', label: 'A120 · Sinchold', scene: 'sinchold-3124-15-42-a120' },
]
