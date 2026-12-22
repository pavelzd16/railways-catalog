import { useState } from 'react'
import { Model } from '@/entities/drawings/Model'
import { loadGlb } from '@/entities/drawings/model-scene'
import { filePath } from '@/entities/drawings/library'
import '@/features/connections/connections.css'

const parts: [string, string][] = [
  ['tie', 'Тяга'], ['nut', 'Гайки'], ['washer', 'Шайбы'], ['rail', 'Рельсы РТ62'],
]
const hints = {
  tie: 'На обоих концах стального стержня нарезана резьба.',
  nut: 'При вращении гайки перемещаются по резьбе и прижимают шайбы к рельсу.',
  washer: 'На схеме с каждой стороны шейки рельса показано по одной шайбе.',
  rail: 'Тяга проходит через отверстия в шейках трамвайных рельсов.',
}

const modes = [
  { title: 'Крепление', image: '-4-joint', direction: [.18, .24, 1],
    note: 'Гайки прижимают шайбы к шейке рельса с двух сторон.' },
  { title: 'Вся колея', image: '-3-track', direction: [-.48, .82, 1],
    note: 'Поперечная тяга связывает два рельса и помогает сохранять ширину колеи.' },
  { title: 'Тяга отдельно', image: '', direction: [-.85, .65, 1],
    note: 'Между шайбами на каждом конце тяги оставлено место для шейки рельса.' },
].map((mode, index) => ({
  ...mode,
  async load(signal: AbortSignal) {
    const model = await loadGlb(filePath('tp24', 'glb'), signal)
    model.userData.profileView = mode.direction
    for (const node of [...model.children]) {
      if (index === 2 && node.userData.part === 'rail') model.remove(node)
      if (index !== 0) continue
      // Крупный план левого узла. Оставляем у резьбы короткий участок гладкого стержня.
      if (node.position.x > 0) model.remove(node)
      if (node.name === 'Bar') {
        node.scale.x = .08
        node.position.x = -.715 * (1 - node.scale.x)
      }
      for (const child of [...node.children]) if (child.userData.extension) node.remove(child)
    }
    return model
  },
}))

export default function TieModel({ note }: { note: string }) {
  const [index, select] = useState(0)
  const mode = modes[index]
  return (
    <div className="connection-view">
      <div className="connection-types mb-2">
        <div role="group" aria-label="Вид тяги ТП-24">
          {modes.map(({ title }, i) => <button key={title} type="button" aria-pressed={i === index}
            onClick={() => select(i)}>{title}</button>)}
        </div>
      </div>
      <Model key={mode.title} src={mode.load} file="tp24" code="ТП-24"
        poster={'/rail-covers/TM-0933' + mode.image + '.webp'}
        pdf={filePath('tp24', 'pdf')} parts={index === 2 ? parts.slice(0, 3) : parts}
        guidance={{ focus: '', hints, assemblyActions: { join: 'Собрать', separate: 'Раздвинуть' } }}
        note={mode.note} />
      <p className="model-note">{note}</p>
    </div>
  )
}
