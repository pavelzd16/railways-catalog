import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FiArrowRight, FiBox, FiColumns, FiLayers, FiRepeat } from 'react-icons/fi'
import { Layout } from '@/widgets/Layout'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { ShareLink } from '@/entities/drawings/Bookmarks'
import { displayMass, railMass } from '@/entities/drawings/explore'
import { comparisonPair, drawingPath, measurement, modelPath, profiles, trail } from '@/entities/drawings/library'
import type { Drawing } from '@/entities/drawings/types'
import './comparison.css'
import { SimilarProfiles } from './EngineeringLinks'

function web(d: Drawing) {
  return d.sheets[0].rows.filter(([key]) => key.startsWith('Толщина шейки')).map(([,v]) => v).join(' / ')
}

const labels = ['Высота рельса', 'Ширина головки', 'Ширина подошвы', 'Толщина шейки']
const mm = (d: Drawing, key: string) => Number(measurement(d, key).replace(',', '.'))
const colors = ['#15557a','#e76a21']

function difference(first?: number, second?: number, estimate = false) {
  if (first === undefined || second === undefined || !Number.isFinite(first + second)) return '—'
  const delta = Number((second - first).toFixed(3))
  return (estimate ? '≈' : '') + (delta > 0 ? '+' : '') + delta.toLocaleString('ru-RU',{maximumFractionDigits:3})
}

function Profile({ d, i, opacity = 1 }: { d: Drawing; i: number; opacity?: number }) {
  // У исходных силуэтов общий ноль. Так вынос головки и губа не сдвигают подошву.
  return <g opacity={opacity}>
    <defs>
      <mask id={'profile-' + i} maskUnits="userSpaceOnUse" x="-180" y="-300" width="360" height="300">
        <image href={'/drawings/views/' + d.slug + '-section.svg'} x="-180" y="-300" width="360" height="300" />
      </mask>
    </defs>
    <rect x="-180" y="-300" width="360" height="300" fill={colors[i]} mask={'url(#profile-' + i + ')'} />
  </g>
}

function ScaledProfile({ drawing, scale, i }: { drawing: Drawing; scale: number; i: number }) {
  const h = mm(drawing, labels[0])
  const half = mm(drawing, labels[2]) / 2
  const x = -half - scale * .08
  const gap = scale * .09
  return (
    <svg role="img" aria-label={'Сечение ' + drawing.code} className="mx-auto w-full max-w-[340px]"
      viewBox={[-scale * .72, -scale * 1.07, scale * 1.44, scale * 1.28].join(' ')}>
      <Profile d={drawing} i={i} opacity={.88} />
      <line x1="0" x2="0" y1={-scale * 1.04} y2="0" stroke="#829bab" strokeDasharray="3 2" strokeWidth={scale * .004} />
      <g fill="none" stroke="#47687e" strokeWidth={scale * .005}>
        <path d={'M0,'+(-h)+'H'+x+' M'+x+',0H'+(-half)+' M'+x+',0V'+(-h)} />
        <path d={'M'+(-half)+',0V'+gap+' M'+half+',0V'+gap+' M'+(-half)+','+gap+'H'+half} />
      </g>
      <g fontSize={scale * .087} fontWeight="bold" fill="#16344a" textAnchor="middle">
        <text transform={'translate('+(x-scale*.025)+','+(-h/2)+') rotate(-90)'}>{measurement(drawing, labels[0])}</text>
        <text y={scale * .185}>{measurement(drawing, labels[2])}</text>
      </g>
    </svg>
  )
}

export function ComparisonPage() {
  const [params, setParams] = useSearchParams()
  const [mix, setMix] = useState(50)
  const pair = comparisonPair(params)
  const overlay = params.get('view') === 'overlay'
  const scale = Math.max(...pair.map(d => Math.max(mm(d, labels[0]), mm(d, labels[2]))))
  const choose = (a: string,b: string, cover = overlay) => {
    const next = new URLSearchParams({a,b})
    if (cover) next.set('view','overlay')
    setParams(next, {replace:true,preventScrollReset:true})
  }
  const [a,b] = pair
  const differentHead = Boolean(a.estimatedMass) !== Boolean(b.estimatedMass)
  return (
    <Layout>
      <div className="comparison-view mx-auto max-w-5xl px-4 pt-6 pb-20">
        <Breadcrumbs items={[...trail, { label: 'Сравнение профилей' }]} />
        <div className="sheet-heading">
          <h1 className="page-title">Сравнение профилей рельсов</h1>
          <ShareLink key={params.toString()} />
        </div>
        <div className="comparison-mode" role="group" aria-label="Расположение профилей">
          <button type="button" aria-pressed={!overlay} onClick={() => choose(a.slug,b.slug,false)}><FiColumns />Рядом</button>
          <button type="button" aria-pressed={overlay} onClick={() => choose(a.slug,b.slug,true)}><FiLayers />Наложить</button>
          <button type="button" onClick={() => choose(b.slug,a.slug)} title="Поменять местами" aria-label="Поменять местами"><FiRepeat /></button>
        </div>
        <div className="comparison-columns">
          {pair.map((d,i)=><div key={i}>
            <label style={{ borderColor:colors[i] }}>
              <select aria-label={i ? 'Второй рельс' : 'Первый рельс'} value={d.slug}
                onChange={e => choose(i ? a.slug : e.target.value,i ? e.target.value : b.slug)}>
                {profiles.map(item => <option key={item.slug} value={item.slug} disabled={item === pair[1-i]}>
                  {[item.code, ...item.aliases ?? []].join(' · ')}
                </option>)}
              </select>
            </label>
            {!overlay && <div className="sheet-grid mt-3 rounded-lg border border-border p-3">
              <ScaledProfile drawing={d} scale={scale} i={i} />
            </div>}
            <div className="compare-links">
              <Link to={drawingPath(d)}>Чертёж {d.code}<FiArrowRight aria-hidden /></Link>
              <Link to={modelPath(d)} aria-label={'3D-модель ' + d.code}><FiBox aria-hidden />3D</Link>
            </div>
            <p>{d.standard}</p>
          </div>)}
        </div>
        {overlay && <div className="comparison-overlay sheet-grid">
          <svg role="img" aria-label={'Совмещённые профили ' + a.code + ' и ' + b.code}
            viewBox={[-scale*.72,-scale*1.08,scale*1.44,scale*1.14].join(' ')}>
            <Profile d={a} i={0} opacity={Math.min(1,(100-mix)/50)} />
            <Profile d={b} i={1} opacity={Math.min(1,mix/75)} />
            <path d={'M0,0V'+(-1.07*scale)} stroke="#7b93a4" strokeDasharray="5 3" strokeWidth={scale*.004} />
            <path d={'M'+(-scale*.68)+',0H'+(scale*.68)} stroke="#607987" strokeWidth={scale*.006} />
          </svg>
          <label><b>{a.code}</b><input type="range" min="0" max="100" aria-label="Наложение профилей" value={mix}
            onChange={e=>setMix(+e.target.value)} /><b>{b.code}</b></label>
          <p>Совмещены по низу и середине подошвы. Ползунок меняет видимость профилей.</p>
        </div>}
        <table className="sheet-comparison">
          <thead><tr><th>Параметр</th><th>{a.code}</th><th>{b.code}</th><th>Разница</th></tr></thead>
          <tbody>{labels.map(key => <tr key={key}><th scope="row">{key}, мм</th>
            {pair.map(d => <td key={d.slug}>{key === 'Толщина шейки' ? web(d) : measurement(d, key)}</td>)}
            <td>{(key === labels[1] && differentHead) || (key === labels[3] && pair.some(d => web(d).includes('/')))
              ? '—' : difference(mm(a,key),mm(b,key))}</td></tr>)}
            <tr><th scope="row">Масса, кг/м</th>{pair.map(d => <td key={d.slug}>{displayMass(d)}</td>)}
              <td>{difference(railMass(a),railMass(b),a.estimatedMass || b.estimatedMass)}</td></tr>
          </tbody>
        </table>
        <p>Разница рассчитана для {b.code} относительно {a.code}. Прочерк означает, что значения нельзя сравнить напрямую.</p>
        {pair.some(d => d.code === 'КР70') && <p>Для КР70 указаны две толщины шейки, S₁ и S₂.</p>}
        {pair.some(d => d.family === 'Крановые' && !d.series) && <p>Для серии КР ширина головки дана по размеру b.</p>}
        {pair.some(d => d.estimatedMass) && <p>У контррельсов приведена расчётная масса и ширина головки с выносом.</p>}
        <p>Сечения показаны схематично. Совпадение размеров не подтверждает взаимозаменяемость профилей.</p>
        <SimilarProfiles drawing={a} />
      </div>
    </Layout>
  )
}
