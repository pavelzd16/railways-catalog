import type { Rulers } from './explore'
import type { Projection } from './model-scene'

// Масштаб и ноль в координатах окна берутся из той же ортографической камеры.
// У РТ62 высота идёт до головки, а у РК размер подошвы не включает вынос.
export function ModelRulers({ ruler, projection }: { ruler: Rulers; projection: Projection }) {
  const { scale, cx, cy } = projection
  const w = Number(ruler.horizontal.replace(',', '.')) * scale
  const h = Number(ruler.vertical.replace(',', '.')) * scale
  const l = cx - w/2, r = cx + w/2
  const b = cy + (ruler.top ? h/2 : 0), t = b - h
  const x = l - 26, y = b + 24
  if (![w,h,l,r,t,b].every(Number.isFinite)) return null
  return <svg className="model-rulers" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"
    aria-label={'Размеры в мм, по горизонтали ' + ruler.horizontal + ', по вертикали ' + ruler.vertical}>
    <g fill="none" stroke="#264b69" strokeWidth="1.25">
      <path d={'M'+l+','+(b+3)+'V'+(y+6)+' M'+r+','+(b+3)+'V'+(y+6)+' M'+l+','+y+'H'+r} />
      <path d={'M'+(l-3)+','+t+'H'+(x-5)+' M'+(l-3)+','+b+'H'+(x-5)+' M'+x+','+t+'V'+b} />
      <path strokeWidth="2" d={[[x,t],[x,b],[l,y],[r,y]].map(([u,v])=>'M'+(u-4)+','+(v+4)+'l8,-8').join(' ')} />
    </g>
    <g fill="#18374e" fontFamily="Arial,sans-serif" fontSize="14" fontWeight="bold" textAnchor="middle"
      stroke="#f8fbfd" strokeWidth="6" paintOrder="stroke">
      <text x={cx} y={y+5}>{ruler.horizontal}</text>
      <text transform={'translate('+x+' '+((t+b)/2)+') rotate(-90)'} y="5">{ruler.vertical}</text>
    </g>
  </svg>
}
