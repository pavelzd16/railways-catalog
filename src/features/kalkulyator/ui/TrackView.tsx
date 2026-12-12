import { useId } from 'react'
import { fmt } from '../model/format.ts'
import type { VvodPuti } from '../model/raschet.ts'

// Ортографическая проекция условного фрагмента. Длина окна постоянна, густота шпал зависит от эпюры.
const pt = (x: number, y: number, z: number) => [350 + 84 * x + 55 * y, 192 - 30 * x + 46 * y - 104 * z].join(',')
const positions = [-0.8, 0.8]
const sides = [-1, 1]

function Block({ x, y, z, w, d, h, top, front, end }: {
  x: number; y: number; z: number; w: number; d: number; h: number
  top: string; front: string; end: string
}) {
  const a = x - w / 2, b = x + w / 2, c = y - d / 2, e = y + d / 2, f = z + h
  return <g strokeLinejoin="round" strokeWidth=".55">
    <polygon fill={front} stroke={front} points={[pt(a,c,z), pt(a,e,z), pt(a,e,f), pt(a,c,f)].join(' ')} />
    <polygon fill={end} stroke={end} points={[pt(a,e,z), pt(b,e,z), pt(b,e,f), pt(a,e,f)].join(' ')} />
    <polygon fill={top} stroke={top} points={[pt(a,c,f), pt(b,c,f), pt(b,e,f), pt(a,e,f)].join(' ')} />
  </g>
}

export function TrackView({ v, sleepers, joints }: { v: VvodPuti; sleepers: number; joints: number }) {
  const id = useId()
  const wood = v.shpaly === 'der'
  const used = v.condition === 'used'
  const height = v.relsId === 'R50' ? 0.17 : v.relsId === 'R65' ? 0.2 : 0.22
  const density = v.shpalSvoi === undefined ? v.epura / 1000 : sleepers / v.dlinaM
  const count = Math.min(sleepers, Math.max(2, Math.min(17, Math.round(5.5 * density))))
  const ties = Array.from({ length: count }, (_, i) => (count - 1 - 2 * i) / (2 * Math.min(3, Math.max(1, density))))
  const steel = used ? '#81482e' : '#455562'
  const light = used ? '#aa7150' : '#75899a'
  const shade = used ? '#573928' : '#233340'
  const gradient = (name: string) => `url(#${id}-${name})`
  const half = 3
  const holes = v.nakladkaId.endsWith('-1') ? 6 : 4
  const profile = v.relsId.replace('R', 'Р')
  return (
    <figure className="track-figure">
      <figcaption>
        <b>{profile} · {fmt(v.dlinaRelsa)} м</b>
        <span>{wood ? 'Деревянные шпалы' : 'Железобетонные шпалы'}</span>
        <span>Участок {fmt(v.dlinaM)} м</span>
      </figcaption>
      <svg viewBox="0 0 700 350" role="img" aria-label={`Схема пути. ${profile}, ${wood ? 'костыльное скрепление' : 'скрепление КБ'}, ${fmt(sleepers)} шпал на участке`}>
        <defs>
          <linearGradient id={id + '-head'} x1="0" x2="0.35" y1="0" y2="1">
            <stop stopColor="#abb7c0"/><stop offset=".34" stopColor="#f9fafb"/><stop offset=".7" stopColor="#a8b7c1"/><stop offset="1" stopColor="#e9eef2"/>
          </linearGradient>
          <linearGradient id={id + '-tie'} x2="1" y2=".6">
            <stop stopColor={wood ? '#94654b' : '#dfe4e5'}/><stop offset=".7" stopColor={wood ? '#60412f' : '#a9b4bb'}/><stop offset="1" stopColor={wood ? '#855739' : '#d6dadd'}/>
          </linearGradient>
          <filter id={id + '-blur'} x="-20%" y="-30%" width="140%" height="170%"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <g fill="#28313a" opacity=".23" filter={gradient('blur')}>
          {ties.map(x => <polygon key={x} points={[pt(x-.18,-1.34,-.03),pt(x+.12,-1.34,-.03),pt(x+.12,1.43,-.03),pt(x-.18,1.43,-.03)].join(' ')}/>)}
        </g>
        {ties.map(x => <g key={x}>
          <Block x={x} y={0} z={0} w={.26} d={2.72} h={wood ? .17 : .14} top={gradient('tie')} front={wood ? '#513522' : '#919da7'} end={wood ? '#352115' : '#6b7985'}/>
          {wood ? [-.09,-.03,.04,.075].map(dx =>
            <polyline key={dx} points={[pt(x+dx,-1.3,.175), pt(x+dx+.02,.11,.175), pt(x+dx,1.31,.175)].join(' ')} stroke="#412312" opacity=".5" strokeWidth="1.1" fill="none"/>
          ) : positions.map(y => <Block key={y} x={x} y={y} z={.14} w={.245} d={.86} h={.055} top="#cbd2d6" front="#909fa8" end="#77868f"/>)}
        </g>)}
        {positions.map(y => <g key={y}>
          {ties.map(x => <g key={x}>
            <Block x={x} y={y} z={wood ? .17 : .195} w={.23} d={.42} h={wood ? .05 : .025} top={light} front={shade} end={steel}/>
            <Block x={x} y={y-.135} z={.22} w={.10} d={.067} h={.064} top={light} front={shade} end={steel}/>
          </g>)}
          <Block x={0} y={y} z={.22} w={2*half} d={.16} h={.025} top={light} front={shade} end={steel}/>
          <Block x={0} y={y} z={.245} w={2*half} d={.028} h={height-.06} top={light} front={shade} end={steel}/>
          <Block x={0} y={y} z={.22+height-.035} w={2*half} d={.086} h={.035} top={gradient('head')} front={steel} end={light}/>
          <polyline points={[pt(-half,y+.042,.22+height),pt(half,y+.042,.22+height)].join(' ')} fill="none" stroke="#fff" strokeWidth="1.1"/>
          {joints > 0 && <>
            <polyline stroke={shade} strokeWidth="2" fill="none" points={[pt(0,y-.045,.22+height),pt(0,y+.045,.22+height),pt(0,y+.045,.25)].join(' ')} />
            <Block x={0} y={y+.04} z={.252} w={holes===6 ? 1 : .79} d={.052} h={height-.083} top={light} front={shade} end={shade}/>
            {Array.from({length:holes},(_,i) => <g key={i} transform={`translate(${pt((i-(holes-1)/2)*.16,y+.075,.21+height*.5)})`}>
              <circle r="3" fill="#141e26"/><circle r="2.3" cy="-.7" fill="#d2dae0"/>
            </g>)}
          </>}
          {ties.map(x => <g key={x}>
            {!wood && <Block x={x} y={y+.097} z={.233} w={.124} d={.087} h={.036} top="#d07339" front="#9e4620" end="#90401a"/>}
            {sides.map(side => <g key={side} transform={`translate(${pt(x+side*.063,y+(wood ? .102 : .157),.248)})`}>
              <path d="M-2.6 0v-5h5.2v5q-2.6 2-5.2 0" fill="#26353e"/>
              <ellipse rx="3.1" ry="1.9" cy="-5" fill={wood ? '#44474a' : '#a5b1b8'} stroke="#293740" strokeWidth=".6"/>
            </g>)}
          </g>)}
        </g>)}
      </svg>
      <div className="track-caption">Условный фрагмент · {used ? 'старогодные материалы' : 'новые материалы'}</div>
    </figure>
  )
}
