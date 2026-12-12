import { Link, useSearchParams } from 'react-router'
import { FiArrowRight } from 'react-icons/fi'
import { RELSY } from '@/features/kalkulyator/model/dannye'
import { Layout } from '@/widgets/Layout'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { comparisonPair, drawingPath, measurement, preview, profiles, trail } from '@/entities/drawings/library'
import type { Drawing } from '@/entities/drawings/types'

function mass(d: Drawing) {
  const value = d.mass ?? RELSY.find(r => r.id === d.calculator)?.kgNaM
  return value === undefined ? '—' : (d.estimatedMass ? '≈' : '') + value.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 3 })
}

function web(d: Drawing) {
  return d.sheets[0].rows.filter(([key]) => key.startsWith('Толщина шейки')).map(([,v]) => v).join(' / ')
}

const labels = ['Высота рельса', 'Ширина головки', 'Ширина подошвы', 'Толщина шейки']
const mm = (d: Drawing, key: string) => Number(measurement(d, key).replace(',', '.'))

function ScaledProfile({ drawing, scale }: { drawing: Drawing; scale: number }) {
  const h = mm(drawing, labels[0])
  const half = mm(drawing, labels[2]) / 2
  const x = -half - scale * .08
  const gap = scale * .09
  return (
    <svg role="img" aria-label={'Сечение ' + drawing.code} className="mx-auto w-full max-w-[340px]"
      viewBox={[-scale * .72, -scale * 1.07, scale * 1.44, scale * 1.28].join(' ')}>
      <line x1="0" x2="0" y1={-scale * 1.04} y2="0" stroke="#d55b20" strokeDasharray="3 2" />
      <image href={preview(drawing)} x={-scale} y={-h} width={scale * 2} height={h} preserveAspectRatio="xMidYMax meet" />
      <g fill="none" stroke="#47687e" strokeWidth={scale * .004}>
        <path d={`M0,${-h}H${x-4} M${x-4},0H${half+3} M${x},0V${-h}`} />
        <path d={`M${-half},0V${gap+2} M${half},0V${gap+2} M${-half},${gap}H${half}`} />
      </g>
      <g fontSize={scale * .077} fontWeight="bold" fill="#16344a" textAnchor="middle">
        <text transform={`translate(${x-scale*.025},${-h/2}) rotate(-90)`}>{measurement(drawing, labels[0])}</text>
        <text y={scale * .18}>{measurement(drawing, labels[2])}</text>
      </g>
    </svg>
  )
}

export function ComparisonPage() {
  const [params, setParams] = useSearchParams()
  const pair = comparisonPair(params)
  const scale = Math.max(...pair.map(d => Math.max(mm(d, labels[0]), mm(d, labels[2]))))
  return (
    <Layout>
      <div className="mx-auto max-w-5xl px-4 pt-7 pb-16">
        <Breadcrumbs items={[...trail, { label: 'Сравнение профилей' }]} />
        <h1 className="page-title">Сравнение профилей рельсов</h1>
        <p className="mt-2 text-muted-foreground">Выберите два рельса. Профили показаны в одном масштабе от подошвы.</p>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6">
          {pair.map((d, i) => <div key={i} className="min-w-0">
            <select className="w-full cursor-pointer rounded-lg border border-border bg-white p-3 font-bold" aria-label={i ? 'Второй рельс' : 'Первый рельс'}
              value={d.slug} onChange={e => setParams({ a: i ? pair[0].slug : e.target.value, b: i ? e.target.value : pair[1].slug }, { replace: true })}>
              {profiles.map(item => <option key={item.slug} value={item.slug} disabled={item === pair[1-i]}>{[item.code, ...item.aliases ?? []].join(' · ')}</option>)}
            </select>
            <div className="sheet-grid mt-3 rounded-lg border border-border p-3">
              <ScaledProfile drawing={d} scale={scale} />
            </div>
            <Link className="mt-3 inline-flex items-center gap-1 font-bold text-primary hover:underline" to={drawingPath(d)}>Чертёж {d.code}<FiArrowRight aria-hidden /></Link>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{d.standard}</p>
          </div>)}
        </div>
        <table className="sheet-comparison">
          <thead><tr><th>Параметр</th>{pair.map(d => <th key={d.slug}>{d.code}</th>)}</tr></thead>
          <tbody>{labels.map(key => <tr key={key}><th scope="row">{key}, мм</th>
            {pair.map(d => <td key={d.slug}>{key === 'Толщина шейки' ? web(d) : measurement(d, key)}</td>)}</tr>)}
            <tr><th scope="row">Масса, кг/м</th>{pair.map(d => <td key={d.slug}>{mass(d)}</td>)}</tr>
          </tbody>
        </table>
        {pair.some(d => d.code === 'КР70') && <p className="mt-3 text-sm">Для КР70 указаны две толщины шейки, S₁ и S₂.</p>}
        {pair.some(d => d.family === 'Крановые' && !d.series) && <p className="mt-2 text-sm">Для серии КР ширина головки дана по размеру b.</p>}
        {pair.some(d => d.estimatedMass) && <p className="mt-2 text-sm">У контррельсов приведена расчётная масса и ширина головки с выносом.</p>}
        {pair.some(d => d.series) && <p className="mt-2 text-sm">Сходство размеров не подтверждает взаимозаменяемость профилей. Для подбора креплений проверьте форму полки и условия монтажа.</p>}
      </div>
    </Layout>
  )
}
