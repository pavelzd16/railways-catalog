import { useState, type ReactNode } from 'react'
import { Model } from '@/entities/drawings/Model'
import { loadGlb } from '@/entities/drawings/model-scene'
import { filePath } from '@/entities/drawings/library'
import '@/features/connections/connections.css'

async function loadAssembly(signal: AbortSignal) {
  const model = await loadGlb(filePath('sp850-r65', 'glb'), signal)
  model.userData.profileView = [.54, .62, 1.52]
  return model
}

const parts: [string, string][] = [
  ['SP850', 'Уголок СП850'], ['R65', 'Рельс Р65'], ['Support', 'Подкладка с упором'],
]
const hints = {
  SP850: 'Из уголка изготавливают контррельс. Его полка обращена к ходовому рельсу.',
  R65: 'Между головкой рельса и контррельсом остаётся жёлоб для гребня колеса.',
  Support: 'Контррельс крепят к упору на подкладке. Крепёж на схеме не показан.',
}

export default function AngleModel({ children }: { children: ReactNode }) {
  const [single, setSingle] = useState(false)
  return (
    <div className="connection-view">
      <div className="connection-types mb-2">
        <div role="group" aria-label="Вид уголка СП850">
          <button type="button" aria-pressed={!single} onClick={() => setSingle(false)}>Узел с Р65</button>
          <button type="button" aria-pressed={single} onClick={() => setSingle(true)}>Уголок с размерами</button>
        </div>
      </div>
      {single ? children : <>
        <Model src={loadAssembly} file="sp850-r65" code="СП850 · Р65" parts={parts}
          poster="/rail-covers/TM-0746-3-assembly.webp"
          pdf={filePath('sp850-angle', 'pdf')} pdfId="sp850-angle"
          guidance={{ focus: '', hints, assemblyActions: { join: 'Установить', separate: 'Поднять' } }}
          note="Контррельс из уголка СП850 крепят к упору. Между ним и рельсом остаётся жёлоб." />
        <p className="model-note">Схема условная. Сверление, крепёж и отводы зависят от проекта и здесь не показаны.</p>
      </>}
    </div>
  )
}
