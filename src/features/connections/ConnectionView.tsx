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
  focus?: string | null
  assetUrl?: AssetUrl
  logo?: string
  logoLight?: string
}

export function ConnectionView({ slug, options, current, select, focus, assetUrl = filePath, logo, logoLight }: Props) {
  const support = options.find(c => c.kind === 'support')
  const joint = options.find(c => c.kind === 'joint')
  const group = options.filter(c => c.kind === current.kind)
  const clip = current.kind === 'clip' ? current : undefined
  const clips = group.filter(c => c.kind === 'clip')
  const brands = [...new Set(clips.map(c => c.clip.brand))]
  const models = [...new Set(clips.filter(c => c.clip.brand === clip?.clip.brand).map(c => c.clip))]
  const mountOptions = clips.filter(c => c.clip === clip?.clip)
  function switchClip(next: typeof clips) {
    // Если доступно, оставляем тот же тип основания, число болтов и прокладку.
    const compatible = next.filter(c => c.clip.mount === clip?.clip.mount)
    const candidates = compatible.length ? compatible : next
    const model = candidates.find(c => c.clip.bolts === clip?.clip.bolts) ?? candidates[0]
    const exact = candidates.find(c => c.clip === model.clip && c.withPad === clip?.withPad)
    select((exact ?? model).id)
  }
  const rail = profiles.find(d => d.code === current.rail)!
  const sizes = mainSizes(rail, rail.sheets[0])!
  const load = useCallback(async (signal: AbortSignal) => {
    const { buildConnection } = await import('./build')
    signal.throwIfAborted()
    return buildConnection(current, signal, assetUrl)
  }, [assetUrl, current])
  const highlighted = current.parts.find(p => p.id === focus)?.id ?? initialPart(current, slug)
  const isJoint = current.kind === 'joint'
  return <div className="connection-view">
    <div className="connection-types">
      {support && joint && <div role="group" aria-label="Вид соединения">
        <button type="button" aria-pressed={!isJoint} onClick={() => { if (isJoint) select(support.id) }}>На шпале</button>
        <button type="button" aria-pressed={isJoint} onClick={() => { if (!isJoint) select(joint.id) }}>Стык рельсов</button>
      </div>}
      {clip ? <div role="group" aria-label="Производитель прижима" className="clip-brands">
        {brands.map(brand => <button key={brand} type="button" aria-pressed={brand === clip.clip.brand}
          onClick={() => switchClip(clips.filter(c => c.clip.brand === brand))}>{brand}</button>)}
      </div> : group.length > 1 ? <label>
        <select aria-label="Вариант соединения" value={current.id} onChange={e => select(e.target.value)}>
          {group.map(c => <option value={c.id} key={c.id}>{c.title}</option>)}
        </select>
        <FiChevronDown aria-hidden />
      </label> : <strong>{current.title}</strong>}
      {clip && (mountOptions.length > 1 ? <div role="group" aria-label="Подрельсовая прокладка">
        {mountOptions.map(c => <button type="button" key={c.id}
          aria-pressed={c.id === current.id} onClick={() => select(c.id)}>
          {c.withPad ? 'С прокладкой' : 'Без прокладки'}
        </button>)}
      </div> : <span className="clip-condition">{clip.withPad ? 'С прокладкой' : 'Без прокладки'}</span>)}
    </div>
    {clip && <div role="group" aria-label="Вариант соединения" className="clip-models">
      {models.map(m => <button key={m.code} type="button" aria-pressed={m === clip.clip}
        onClick={() => switchClip(clips.filter(c => c.clip === m))}>
        <strong>{m.code}</strong>
        <span>{m.mount === 'bolted' ? 'Болтовой' : 'Приварной'} · {m.bolts === 1 ? '1 болт' : '2 болта'}</span>
      </button>)}
    </div>}
    <p className="connection-summary">{current.description}</p>
    <Model key={current.id + highlighted} src={load} file={current.id} code={current.label}
      logo={logo} logoLight={logoLight} note="Выберите деталь на модели или в списке, чтобы узнать её назначение."
      sizes={{...sizes, rail: 'Рельс ' + rail.code}}
      parts={current.parts.map(p => [p.id, p.name])}
      guidance={{focus: highlighted, hints: Object.fromEntries(current.parts.map(p => [p.id, p.count + ' шт. ' + p.note]))}} />
    <p className="model-note">Учебная модель. {isJoint && 'Зазор между торцами и форма шайб условные. '}
      {(clip || current.kind === 'plates') && 'Форма крепежа, опора и зазоры показаны схематично. '}
      Разборка показывает взаимное расположение деталей. Для монтажа используйте документацию конкретного узла.</p>
  </div>
}
