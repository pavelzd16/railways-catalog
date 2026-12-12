import { useCallback } from 'react'
import { FiChevronDown } from 'react-icons/fi'
import { Model } from '../../entities/drawings/Model'
import { filePath, profiles } from '../../entities/drawings/library'
import { mainSizes } from '../../entities/drawings/explore'
import { initialPart, type Connection } from './options'
import type { AssetUrl } from './build'
import './connections.css'

type Props = {
  slug: string
  options: Connection[]
  current: Connection
  select: (id: string) => void
  assetUrl?: AssetUrl
  logo?: string
  logoLight?: string
}

export function ConnectionView({ slug, options, current, select, assetUrl = filePath, logo, logoLight }: Props) {
  const support = options.find(c => c.kind === 'support')
  const joint = options.find(c => c.kind === 'joint')
  const group = options.filter(c => c.kind === current.kind)
  const rail = profiles.find(d => d.code === current.rail)!
  const sizes = mainSizes(rail, rail.sheets[0])!
  const load = useCallback(async (signal: AbortSignal) => {
    const { buildConnection } = await import('./build')
    signal.throwIfAborted()
    return buildConnection(current, signal, assetUrl)
  }, [assetUrl, current])
  const isJoint = current.kind === 'joint'
  return <div className="connection-view">
    <div className="connection-types">
      {support && joint && <div role="group" aria-label="Вид соединения">
        <button type="button" aria-pressed={!isJoint} onClick={() => { if (isJoint) select(support.id) }}>На шпале</button>
        <button type="button" aria-pressed={isJoint} onClick={() => { if (!isJoint) select(joint.id) }}>Стык рельсов</button>
      </div>}
      {group.length > 1 ? <label>
        <select aria-label="Вариант соединения" value={current.id} onChange={e => select(e.target.value)}>
          {group.map(c => <option value={c.id} key={c.id}>{c.title}</option>)}
        </select>
        <FiChevronDown aria-hidden />
      </label> : <strong>{current.title}</strong>}
    </div>
    <p className="connection-summary">{current.description}</p>
    <Model key={current.id} src={load} file={current.id} code={current.label}
      logo={logo} logoLight={logoLight} note="Выберите деталь на модели или в списке, чтобы узнать её назначение."
      sizes={{...sizes, rail: 'Рельс ' + rail.code}}
      parts={current.parts.map(p => [p.id, p.name])}
      guidance={{focus: initialPart(current, slug), hints: Object.fromEntries(current.parts.map(p => [p.id, p.count + ' шт. ' + p.note]))}} />
    <p className="model-note">Учебная модель. {isJoint && 'Зазор между торцами и форма шайб условные. '}
      Разборка показывает взаимное расположение деталей. Для монтажа используйте документацию конкретного узла.</p>
  </div>
}
