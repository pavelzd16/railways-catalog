import { useState } from 'react'
import { Model } from '@/entities/drawings/Model'
import { loadGlb } from '@/entities/drawings/model-scene'
import '@/features/connections/connections.css'

type Profile = 'TM-0853' | 'TM-0854'
type View = Profile | 'both'
const labels = {
  'TM-0853': 'Колейный',
  'TM-0854': 'Межколейный',
  both: 'Оба профиля',
}
const hints = {
  'TM-0853': 'Треугольная полость. Профиль прилегает со стороны губы жёлоба.',
  'TM-0854': 'Прямоугольная полость. Профиль прилегает со стороны головки катания.',
  RT62: 'Жёлоб остаётся свободным для гребня колеса.',
}

// Используем тот же ход боковых деталей, что в анимации GLB, для ручного ползунка сайта.
function assembly(view: View) {
  return async (signal: AbortSignal) => {
    const model = await loadGlb('/drawings/rt62-profiles.glb', signal)
    for (const node of [...model.children]) {
      if (node.name !== 'RT62' && view !== 'both' && node.name !== view) {
        model.remove(node)
        continue
      }
      const side = node.name === 'RT62' ? 0 : node.name === 'TM-0853' ? 1 : -1
      node.userData.part = node.name
      node.userData.explode = [side * .103, 0, 0]
    }
    model.userData.profileView = [view === 'TM-0854' ? -.57 : view === 'TM-0853' ? .57 : .38, .51, 1.52]
    return model
  }
}

const sources = { 'TM-0853': assembly('TM-0853'), 'TM-0854': assembly('TM-0854'), both: assembly('both') }
const views: View[] = ['TM-0853', 'TM-0854', 'both']

export default function ProfileModel({ sku }: { sku: Profile }) {
  const [view, setView] = useState<View>(sku)
  const profiles: Profile[] = view === 'both' ? ['TM-0853', 'TM-0854'] : [view]
  const parts: [string, string][] = [['RT62', 'Рельс РТ62']]
  for (const id of profiles) parts.push([id, labels[id] + ' профиль'])
  return (
    <div className="connection-view">
      <div className="connection-types mb-2">
        <div role="group" aria-label="Профили на рельсе">
          {views.map(id => <button key={id} type="button" onClick={() => setView(id)}
            aria-pressed={id === view}>{labels[id]}</button>)}
        </div>
      </div>
      <Model key={view} src={sources[view]} file={'rt62-' + view}
        poster={'/rail-covers/' + (view === 'both' ? sku : view) + '.webp'}
        code={view === 'both' ? 'РТ62' : view} parts={parts}
        guidance={{ focus: '', hints, assemblyActions: { join: 'Прижать', separate: 'Раздвинуть' } }}
        note={view === 'both' ? 'Оба профиля прилегают к рельсу сбоку. Жёлоб остаётся свободным для гребня колеса.' : hints[view]} />
      <p className="model-note">Показано полое исполнение. Форму сечения уточняйте по чертежу поставщика.</p>
    </div>
  )
}
