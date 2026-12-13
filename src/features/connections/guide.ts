import { profiles, comparisonLink, measurement, libraryPath } from '../../entities/drawings/library.ts'
import type { Drawing } from '../../entities/drawings/types.ts'
import { clipSlug } from '../../entities/drawings/crane-mounts.ts'
import { connectionsFor, type Connection } from './options.ts'
import { beamConnections } from './crane-options.ts'

export const guidePath = libraryPath + '/krepleniya'
export const picture = (id: string, view: 'iso' | 'side' | 'assembly' | 'parts') => '/drawings/gallery/' + id + '-' + view + '.webp'
export const assemblies = [...profiles.flatMap(d => connectionsFor(d.slug).filter(c => c.kind !== 'clip' && c.kind !== 'plates')), ...beamConnections]

function describe(d: Drawing, options: Connection[]) {
  const first = options[0]
  const title = first.kind === 'joint' ? 'Стык рельсов ' + d.code : 'Крепление рельса ' + d.code
  const path = guidePath + '/' + (first.kind === 'joint' ? 'styk-' : '') + d.slug.slice(5)
  let detail = ''
  let summary = ''
  if (first.kind === 'plates') {
    const { stop, press, axis } = first.pair
    detail = 'планки ' + stop + ' и ' + press
    summary = 'Для ' + d.code + ' с подошвой ' + measurement(d,'Ширина подошвы') + ' мм по ГОСТ 24741-2016 предусмотрены упорная планка ' + stop + ' и прижимная ' + press + '. Расстояние от оси балки до оси болта составляет ' + axis + ' мм.'
  } else if (first.kind === 'joint') {
    detail = options.length > 1 ? 'накладки 1Р65 и 2Р65' : 'накладки 1Р50'
    summary = 'На стыке ' + d.code + ' накладки ставят с обеих сторон шейки. ' + (options.length > 1
      ? 'Вариант 1Р65 рассчитан на шесть болтов, 2Р65 на четыре. Сравните расположение отверстий и состав крепежа.'
      : 'В паре накладок 1Р50 шесть общих точек стяжки. На каждый торец приходится по три болта М24×150.')
  } else {
    const clips = options.filter(c => c.kind === 'clip')
    const brands = [...new Set(clips.map(c => c.clip.brand))]
    const types = new Set(clips.map(c => c.clip.mount))
    detail = 'прижимы ' + brands.join(' и ')
    const variants = types.size > 1 ? 'болтовые прижимы и модели с приварным основанием'
      : types.has('bolted') ? 'болтовые прижимы' : 'прижимы с приварным основанием'
    summary = 'Для ' + d.code + ' с подошвой ' + measurement(d, 'Ширина подошвы') + ' мм показаны ' + variants +
      '. ' + (clips.some(c => c.withPad) ? 'Сверьте вариант с прокладкой и без неё по техлисту.' : 'В этих вариантах рельс опирается на балку без прокладки.')
  }
  return { d, title, detail, path, summary, options, first }
}

// Отдельная страница на задачу и профиль. Варианты одного узла делят canonical.
export const guides = profiles.flatMap(d => {
  const options = connectionsFor(d.slug).filter(c => c.kind !== 'support')
  return options.length ? [describe(d, options)] : []
})
export type Guide = typeof guides[number]
export const findGuide = (path: string) => guides.find(g => g.path === path)
export const guideFor = (id: string) => guides.find(g => g.options.some(c => c.id === id))
export const guideLink = (g: Guide, c: Connection) => g.path + (g.first === c ? '' : '?uzel=' + c.id)
export function productExample(slug: string) {
  const options = beamConnections.filter(c => c.kind === 'clip').filter(c => clipSlug(c.clip) === slug)
  return options.find(c => c.rail === 'A120' && !c.withPad) ?? options.find(c => c.rail === 'A100') ?? options[0]
}
export const variantName = (c: Connection) => c.kind === 'clip'
  ? c.clip.brand + ' ' + c.clip.code + (c.withPad ? ' с прокладкой' : ' без прокладки') + (c.nose ? ' · ' + c.nose : '')
  : c.title

const sizes = ['Высота рельса', 'Ширина головки', 'Ширина подошвы']
export const profileDimensions = (d: Drawing) => sizes.map(label => Number(measurement(d,label).replace(',', '.')))

// Только сравнимые семейства. Сходство габаритов не подтверждает заменяемость.
export function alternatives(d: Drawing) {
  const ref = profileDimensions(d)
  const group = d.family === 'Крановые' ? ['Крановые'] : ['Узкоколейные','Рудничные','Лёгкие']
  if (!group.includes(d.family ?? '')) return []
  return profiles.filter(p => group.includes(p.family ?? '') && !!p.series !== !!d.series).map(p => {
    const delta = profileDimensions(p).map((v,i) => +(v - ref[i]).toFixed(2))
    return { p, delta, score: Math.max(...delta.map((v,i) => Math.abs(v / ref[i]))), link: comparisonLink(d,p) + '&view=overlay' }
  }).filter(row => Number.isFinite(row.score)).sort((a,b) => a.score - b.score).slice(0,3)
}
