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
  type: 'bolted' | 'single' | 'double'
  width: number
  length: number
  height: number
  with: string[]
  without: string[]
}
export const clips: Clip[] = [
  { code: '3120/15/35', type: 'bolted', width: 90, length: 70, height: 35,
    with: ['A65','A75','A100','QU70','QU80'], without: ['A65','A75','A100','QU70','QU80'] },
  { code: '1120/21/38', type: 'single', width: 98, length: 92, height: 38,
    with: ['A75'], without: ['A75','A100','A120','A150','QU100','QU120','CR100'] },
  { code: '1220/20/40', type: 'double', width: 92, length: 150, height: 40,
    with: ['A100','A120','QU100'], without: ['A100','A120','A150','QU100','QU120','CR100'] },
]

export function craneKeywords(slug: string): string[] {
  const pair = platePairs.find(p => p.slug === slug)
  if (pair) return ['планки', 'планка упорная ' + pair.stop, 'планка прижимная ' + pair.press,
    pair.stop + pair.press, 'ГОСТ 24741-2016']
  const rail = slug.slice(5).toUpperCase()
  if (!slug.startsWith('rels-')) return []
  return clips.filter(c => c.without.includes(rail) || c.with.includes(rail))
    .flatMap(c => ['Эластичные прижимы', 'Эластичное крепление', 'Gantrail ' + c.code])
}

export const craneShortcuts = [
  ...platePairs.map(p => ({ slug: p.slug, label: p.rail + ' · ' + p.stop + ' + ' + p.press })),
  { slug: 'rels-a100', label: 'A100 · Эластичные прижимы' },
]
