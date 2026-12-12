import type { Rulers } from './explore.ts'
import type { Point, Projection } from './model-scene.ts'

// Во время вращения обновляется только слой SVG. Последняя проекция доступна
// сразу при повторном включении размеров, даже если камера уже остановлена.
export function createRulerView() {
  let current: Projection | null = null
  const listeners = new Set<() => void>()
  return {
    read: () => current,
    subscribe(fn: () => void) {
      listeners.add(fn)
      return () => { listeners.delete(fn) }
    },
    update(next: Projection) {
      current = next
      listeners.forEach(fn => fn())
    },
  }
}

type Edge = [Point, Point]
type Anchor = { label: string; value: string; center: Point; width: number }
export type RulerMark = Anchor & (
  | { kind: 'line'; origin: Point; angle: number; length: number; offset: number }
  | { kind: 'leader'; target: Point }
)

const middle = (a: Point, b: Point) => ({x: (a.x+b.x)/2, y: (a.y+b.y)/2})
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

// Выбираем наружную грань основания при любом направлении взгляда.
// У подкладки второй размер идёт вдоль Z, у рельса и накладки — по высоте.
export function rulerLayout(ruler: Rulers, projection: Projection): RulerMark[] {
  const { point, width, height, minZ, maxZ, zoomY } = projection
  // У РТ62 высота идёт до головки, а у РК ширина подошвы не включает вынос.
  const half = Number(ruler.horizontal.replace(',', '.')) / 2
  const h = Number(ruler.vertical.replace(',', '.'))
  const corners = [ruler.top ? h/2 : maxZ, ruler.top ? -h/2 : minZ]
    .flatMap(z => [-half, half].map(x => ({x, z, p: point(x, 0, z)})))
  const [a, b, c, d] = corners.map(corner => corner.p)
  const lower = (first: Edge, second: Edge) => middle(...first).y >= middle(...second).y ? first : second
  const base = lower([a,b], [c,d])
  const left = corners.reduce((l, r) => {
    if (Math.abs(l.p.x - r.p.x) < .001) return l.p.y < r.p.y ? l : r
    return l.p.x < r.p.x ? l : r
  })
  const other: Edge = ruler.top ? lower([a,c], [b,d]) : [left.p, point(left.x, h, left.z)]
  const marks: RulerMark[] = []
  function add(edge: Edge, vertical: boolean) {
    const value = vertical ? ruler.vertical : ruler.horizontal
    const [from, to] = edge
    const mid = middle(from, to)
    const dx = to.x - from.x, dy = to.y - from.y
    const length = Math.hypot(dx, dy)
    const size = 12 + value.length * 8
    if (length >= size + 5) {
      // Направление текста остаётся читаемым при взгляде с обратной стороны.
      const reverse = Math.abs(dx) < .001 ? dy > 0 : dx < 0
      const origin = reverse ? to : from
      const angle = Math.atan2(reverse ? -dy : dy, reverse ? -dx : dx)
      const nx = -Math.sin(angle), ny = Math.cos(angle)
      const offset = Math.abs(dx) < .001 && mid.x < width/2 ? -23 : 23
      const center = { x: mid.x + nx*offset, y: mid.y + ny*offset }
      const rx = Math.abs(ny)*size/2 + Math.abs(nx)*10
      const ry = Math.abs(nx)*size/2 + Math.abs(ny)*10
      const nearZoom = Math.abs(center.y-zoomY) < 46 + ry
      const fits = center.x-rx > 3 && center.x+rx < width-(nearZoom ? 60 : 4) &&
        center.y-ry > 53 && center.y+ry < height-62 &&
        edge.every(p => p.x >= 30 && p.x <= width-30 && p.y >= 52 && p.y <= height-80)
      if (fits && marks.every(m => Math.hypot(m.center.x-center.x, m.center.y-center.y) > (m.width+size)/2 + 4)) {
        marks.push({ kind: 'line', value, label: value, width: size, origin, center, offset, length, angle: angle*180/Math.PI })
        return
      }
    }
    // С торца или при сильном увеличении две риски нельзя показать в масштабе.
    // Сохраняем исходное значение на выноске, не растягивая проекцию.
    const label = ruler.names[vertical ? 1 : 0] + ' ' + value
    const w = 16 + label.length * 8
    const target = { x: clamp(mid.x, 9, width-9), y: clamp(mid.y, 58, height-68) }
    const direction = vertical ? -1 : 1
    const options = [target.y+52*direction, target.y-52*direction, 73, height-84]
    const free = options.filter(y => y >= 70 && y <= height-78 &&
      marks.every(m => Math.abs(m.center.y-y) > (m.kind === 'leader' ? 26 : 16 + m.width/2)))
    const y = free.find(y => Math.abs(y-target.y) > 24) ?? free[0] ?? 73
    const right = width - (Math.abs(y-zoomY) < 58 ? 60 : 6)
    const center = { x: clamp(target.x, w/2 + 6, right-w/2), y }
    marks.push({ kind: 'leader', value, label, width: w, center, target })
  }
  add(base, false)
  add(other, true)
  return marks
}
