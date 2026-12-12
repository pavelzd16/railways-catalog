import { useSyncExternalStore } from 'react'
import type { Rulers } from './explore'
import { rulerLayout, type createRulerView, type RulerMark } from './ruler-layout'

function Guide({ mark }: { mark: RulerMark }) {
  if (mark.kind === 'leader') {
    const { center, target } = mark
    return <g>
      <path d={`M${target.x} ${target.y}L${center.x} ${center.y}`} stroke="currentColor" strokeWidth="1.25" />
      <circle cx={target.x} cy={target.y} r="3" fill="currentColor" stroke="#fff" />
    </g>
  }
  const { origin, angle, offset, length } = mark
  const side = Math.sign(offset)
  return <g transform={`translate(${origin.x} ${origin.y}) rotate(${angle})`} stroke="currentColor" fill="none" strokeWidth="1.25">
    <path d={`M0 ${side*3}V${offset+side*5} M${length} ${side*3}V${offset+side*5} M0 ${offset}H${length}`} />
    <path strokeWidth="2" d={`M-4 ${offset+4}l8 -8 M${length-4} ${offset+4}l8 -8`} />
  </g>
}

export function ModelRulers({ ruler, view }: { ruler: Rulers; view: ReturnType<typeof createRulerView> }) {
  const projection = useSyncExternalStore(view.subscribe, view.read, view.read)
  if (!projection) return null
  const marks = rulerLayout(ruler, projection)
  return <svg className="model-rulers" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"
    aria-hidden="true" color="#315671">
    {marks.map((mark, i) => <Guide key={i} mark={mark} />)}
    {marks.map((mark, i) => <g key={i}
      transform={`translate(${mark.center.x} ${mark.center.y}) rotate(${mark.kind === 'line' ? mark.angle : 0})`}>
      <rect x={-mark.width/2} y="-10" width={mark.width} height="20" rx="5" fill="#fff" stroke="#cfdae2" />
      <text data-size={mark.value} y="5" fill="#18374e" fontFamily="Arial,sans-serif" fontSize="14" fontWeight="bold" textAnchor="middle">{mark.label}</text>
    </g>)}
  </svg>
}
