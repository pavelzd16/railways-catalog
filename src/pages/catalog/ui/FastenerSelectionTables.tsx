import { Link } from 'react-router'
import { drawingPath } from '@/entities/drawings/library'
import { railDrawing } from '../model/rail-drawings'
import { drawingCaution } from '../model/rail-drawing-checks'
import { fitDocuments, type FastenerItem } from '../model/crane-fastener-markings'
import { compareFastenerLabels, fitConditionLabel, itemRailProfiles } from '../model/crane-fastener-profile-fit'
import { RailProfileMatches } from './RailProfileMatches'

export function FastenerSelectionTables() {
  return (
    <section id="rail-tables" aria-labelledby="rail-tables-title" className="mt-10 min-w-0 scroll-mt-24 rounded-lg border border-border bg-card p-4 sm:p-6">
      <h2 id="rail-tables-title" className="text-2xl font-bold">Подбор по профилю рельса</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        Выберите профиль и условия монтажа. Для каждого совпадения указаны маркировка и источник.
      </p>
      <RailProfileMatches />
    </section>
  )
}

function ProfileName({ label, sources }: { label: string; sources: Map<number, Set<string>> }) {
  const d = railDrawing(label, sources.keys())
  return d ? <Link className="text-primary underline underline-offset-2" to={drawingPath(d)}
    title={'Чертёж ' + d.code + ' · ' + d.standard}>{label}</Link> : label
}

export function FastenerProductTables({ item }: { item: FastenerItem }) {
  const profiles = itemRailProfiles(item)
  const sources = [...new Set(item.tables.map(table => table.doc))]
  return (
    <div className="mt-6 space-y-4">
      <section aria-labelledby="fastener-fit-title">
        <h3 id="fastener-fit-title" className="text-lg font-bold">Применимость по профилю рельса</h3>
        {profiles.length ? (
          <div className="mt-3 max-h-96 overflow-auto rounded-lg border border-border" tabIndex={0} role="region" aria-label="Таблица применимости">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 bg-slate-100">
                <tr>
                  <th scope="col" className="p-3">Профиль</th>
                  <th scope="col" className="p-3">Условия по источнику</th>
                </tr>
              </thead>
              <tbody>
                {profiles.map(({ key, label, sources }) => (
                  <tr key={key} className="border-t border-border align-top">
                    <th scope="row" className="p-3 font-semibold"><ProfileName label={label} sources={sources} /></th>
                    <td className="p-3">
                      {[...sources].map(([doc, conditions]) => (
                        <p key={doc} className="mb-2 last:mb-0">
                          {[...conditions].sort(compareFastenerLabels).map(fitConditionLabel).join('; ')}
                          {sources.size > 1 && <span className="block text-xs text-muted-foreground">{fitDocuments[doc].title}</span>}
                        </p>
                      ))}
                      {[...new Set([...sources.keys()].map(doc => drawingCaution(label, doc)))].map(note =>
                        note && <p key={note} className="mt-1 text-xs leading-5 text-amber-900">{note}</p>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Для этой позиции применимость уточняется по размерам и параметрам узла.
          </p>
        )}
      </section>
      <section aria-labelledby="fastener-sources-title">
        <h3 id="fastener-sources-title" className="text-sm font-bold">Источники характеристик</h3>
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {sources.map(doc => <li key={doc}>{fitDocuments[doc].title}</li>)}
        </ul>
      </section>
    </div>
  )
}
