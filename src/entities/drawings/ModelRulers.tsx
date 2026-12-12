import type { Rulers } from './explore'
import type { Point, Projection } from './model-scene'

function Dimension({ from, to, label, side = 1 }: {
  from: Point; to: Point; label: string; side?: number
}) {
  const dx = to.x - from.x, dy = to.y - from.y
  const length = Math.hypot(dx, dy)
  const angle = Math.atan2(dy, dx) * 180 / Math.PI
  const offset = side * 23
  const width = 12 + label.length * 8
  if (!Number.isFinite(length) || length < width + 5) return null
  return <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
    <g stroke="currentColor" fill="none" strokeWidth="1.25">
      <path d={`M0 ${side*3}V${offset+side*5} M${length} ${side*3}V${offset+side*5} M0 ${offset}H${length}`} />
      <path strokeWidth="2" d={`M-4 ${offset+4}l8 -8 M${length-4} ${offset+4}l8 -8`} />
    </g>
    <g transform={`translate(${length/2} ${offset})`}>
      <rect x={-width/2} y="-10" width={width} height="20" rx="5" fill="#fff" stroke="#cfdae2" />
      <text y="5" fill="#18374e" fontFamily="Arial,sans-serif" fontSize="14" fontWeight="bold" textAnchor="middle">{label}</text>
    </g>
  </g>
}

// У РТ62 высота идёт до головки, у РК ширина подошвы не включает вынос.
// Поэтому размеры берём из чертежа, а из модели только положение торца.
export function ModelRulers({ ruler, projection }: { ruler: Rulers; projection: Projection }) {
  const { point, width, height, angle } = projection
  const half = Number(ruler.horizontal.replace(',', '.')) / 2
  const h = Number(ruler.vertical.replace(',', '.'))
  const left = point(-half, 0, ruler.top ? h/2 : undefined)
  const right = point(half, 0, ruler.top ? h/2 : undefined)
  const onRight = ruler.top && angle === 'iso'
  const start = onRight ? right : left
  const end = ruler.top ? point(onRight ? half : -half, 0, -h/2) : point(-half, h)
  // При увеличении не оставляем обрезанные выноски у границ окна.
  if ([left, right, end].some(p => p.x < 38 || p.x > width-38 || p.y < 48 || p.y > height-92)) return null
  return <svg className="model-rulers" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"
    aria-hidden="true" color="#315671">
    <Dimension from={left} to={right} label={ruler.horizontal} />
    <Dimension from={start} to={end} label={ruler.vertical} side={onRight ? 1 : -1} />
  </svg>
}
