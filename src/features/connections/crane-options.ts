import { clips, clipSlug, platePairs, presses, stops, type Clip } from '../../entities/drawings/crane-mounts.ts'
import type { Example, Part } from './options.ts'

type Pair = typeof platePairs[number]
export type BeamConnection = Example & { slug: string } & (
  | { kind: 'plates'; pair: Pair; version: 1 | 2 }
  | { kind: 'clip'; clip: Clip; withPad: boolean; nose?: 'S' | 'H' | 'Q' }
)

function part(id: string, name: string, count: number, note: string): Part {
  return { id, name, count, note }
}
const beam = part('beam', 'Подкрановая балка', 1, 'Виден фрагмент верхнего пояса стальной балки и её стенки.')
const railPart = (rail: string) => part('rail', 'Рельс ' + rail, 1, 'Крепления охватывают края подошвы с двух сторон. По головке рельса движется колесо крана.')

function plates(pair: Pair, version: 1 | 2): BeamConnection {
  const { rail, slug, stop, press, axis } = pair
  const label = stop + ' + ' + press
  const form = version === 1 ? 'гнутые края' : 'скосы снизу'
  return {
    id: 'planki-' + slug.slice(5) + '-' + version, kind: 'plates', pair, version, rail, slug,
    label: rail + ' · ' + label, title: label + ' · Исполнение ' + version + ' · ' + form, focus: 'press',
    description: 'Планка ' + stop + ' приварена к балке и ограничивает боковое смещение рельса. ' +
      'Планка ' + press + ' опирается на неё и прижимает подошву. Оси болтов находятся в ' + axis + ' мм от оси балки.',
    parts: [
      part('stop', 'Упорная планка ' + stop, 2, 'Размеры 170 × 85 × ' + stops[stop] + ' мм. Оба паза открыты наружу. При разборке планка остаётся на балке.'),
      part('press', 'Прижимная планка ' + press, 2, 'Размеры 150 × ' + presses[press].width + ' × 16 мм. Исполнение ' + version +
        ' (' + form + '). Два отверстия Ø28 мм расположены с шагом 80 мм.'),
      part('bolt', 'Болт М24', 4, 'Головка находится под верхним поясом балки. Стержень проходит через пояс, паз упорной планки и отверстие прижимной.'),
      part('washer', 'Шайба', 4, 'На каждом болте между прижимной планкой и нижней гайкой расположена шайба.'),
      part('nut', 'Гайка М24', 8, 'На каждом болте две гайки. Нижняя опирается на шайбу, верхняя служит контргайкой.'),
      railPart(rail), beam,
    ],
  }
}

function elastic(clip: Clip, rail: string, withPad: boolean): BeamConnection {
  const slug = 'rels-' + rail.toLowerCase()
  const bolted = clip.mount === 'bolted'
  const double = clip.bolts === 2
  const nose = clip.brand !== 'Sinchold' ? undefined : !withPad ? 'H' : clip.padQ?.includes(rail) ? 'Q' : 'S'
  const count = double ? 4 : 2
  const type = (bolted ? 'Болтовой' : 'Приварной') + (double ? ' · 2 болта' : ' · 1 болт')
  const description = bolted
    ? (double ? 'Два сквозных болта удерживают каждый прижим на балке.' : 'Болт проходит сквозь пояс балки.') +
      (double ? ' Под каждой гайкой стоит специальная шайба.' : ' Специальная шайба удерживает корпус прижима.')
    : 'Основание приварено к балке. На каждом основании ' + (double ? 'два болта удерживают общую крышку.' : 'один болт удерживает крышку.')
  return {
    id: clipId(clip, rail, withPad), kind: 'clip', clip, rail, slug, withPad, nose, focus: 'cap',
    title: clip.code + ' · ' + type, label: rail + ' · ' + clip.code,
    description: description + ' Упругая вставка' + (nose ? ' ' + nose : '') + ' опирается на подошву рельса. ' +
      (withPad ? 'Под рельсом показана отдельная прокладка.' : 'Рельс лежит прямо на балке.'),
    parts: [
      part('cap', bolted ? 'Корпус прижима' : 'Крышка прижима', 2, 'Размеры в плане ' + clip.width + ' × ' + clip.length + ' мм. Выступ над подошвой передаёт усилие через упругую вставку.'),
      part('rubber', 'Упругая вставка' + (nose ? ' ' + nose : ''), 2, 'Эластомер закреплён в прижиме и перемещается вместе с ним. Вставку можно выделить отдельно.'),
      bolted ? part('washer', 'Специальная шайба', count, 'Профильная шайба находится в углублении корпуса под гайкой.') :
        part('base', 'Приварное основание', 2, 'Основание остаётся на балке. В нём удерживается головка закладного болта.'),
      part('bolt', (bolted ? 'Сквозной болт' : 'Закладной болт') + (nose ? (bolted ? ' М24' : ' М20') : ''), count,
        bolted ? 'Болт соединяет прижим с верхним поясом балки через сквозное отверстие.' : 'Головка находится в основании. Стержень проходит через продолговатый паз крышки.'),
      part('nut', bolted ? 'Гайка' : 'Фланцевая гайка', count, 'Гайка стягивает элементы прижима на болте.'),
      ...(withPad ? [part('pad', 'Подрельсовая прокладка', 1, 'Прокладка лежит между подошвой и балкой по всей длине показанного участка.')] : []),
      railPart(rail), beam,
    ],
  }
}

function clipId(clip: Clip, rail: string, withPad: boolean) {
  return clipSlug(clip) + '-' + rail.toLowerCase() + (withPad ? '-pad' : '')
}

export const beamConnections = [
  ...platePairs.flatMap(p => [plates(p, 1), plates(p, 2)]),
  ...clips.flatMap(c => [...c.without.map(rail => elastic(c, rail, false)), ...c.with.map(rail => elastic(c, rail, true))]),
]

// Ссылка из результатов поиска открывает выбранный прижим или конкретную планку.
export function craneResult(slug: string, query: string) {
  const key = query.toLowerCase().replace(/[^а-яa-z0-9]/g, '')
  if (!key) return
  const scene = beamConnections.find(c => {
    if (c.slug !== slug) return false
    if (c.kind === 'plates') return /планк|24741|[уп][1-3]/.test(key)
    const name = key.replace('синшолд', 'sinchold').replace('гантрейл', 'gantrail')
    const brand = c.clip.brand.toLowerCase()
    const code = c.clip.code.replaceAll('/', '')
    if (/sinchold|gantrail/.test(name) && !name.includes(brand)) return false
    if (/\d{4}/.test(name)) return name.includes(code.slice(0,4))
    return name.includes(brand) || /эластич|прижим/.test(key)
  })
  if (!scene) return
  const part = scene.kind === 'plates' && (key.includes('упор') || key.includes('у' + scene.pair.stop.slice(1))) ? 'stop' : scene.focus
  return { scene, part }
}

export function clipFor(slug: string, itemSlug: string, mount: string) {
  return beamConnections.find(c => c.kind === 'clip' && c.slug === slug &&
    clipSlug(c.clip) === itemSlug && (!mount || mount === (c.withPad ? 'with' : 'without')))
}
