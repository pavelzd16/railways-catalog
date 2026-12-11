import { useState } from 'react'
import { fitConditionLabel, railFitProfiles } from '../model/crane-fastener-profile-fit'
import { fitDocuments, searchKey } from '../model/crane-fastener-markings'
import { fastenerTypes } from '../model/crane-fastener-series'

const compare = new Intl.Collator('ru', { numeric: true }).compare
const control = 'min-h-10 w-full min-w-0 rounded border border-border bg-white px-2'

export function RailProfileMatches({ query, selection, onQueryChange, onSelectionChange, onOpenSource }: {
  query: string
  selection: string
  onQueryChange: (value: string) => void
  onSelectionChange: (value: string) => void
  onOpenSource: (doc: number, profile: string) => void
}) {
  const [brand, setBrand] = useState('')
  const key = searchKey(query)
  const profiles = railFitProfiles.filter(profile => profile.key.includes(key) ||
    [...profile.designations].some(designation => designation.includes(key)))
  const profile = profiles.find(option => option.key === (selection || key)) ??
    (key && profiles.length === 1 ? profiles[0] : undefined)
  const items = profile ? [...profile.items] : []
  const brands = [...new Set(items.map(([item]) => item.brand))].sort(compare)
  const rows = items.filter(([item]) => !brand || item.brand === brand)
    .sort(([a], [b]) => compare(a.brand, b.brand) || compare(a.code, b.code))

  return <div className="mt-4">
    <div className="grid gap-3 text-sm sm:grid-cols-3">
      <label className="grid gap-1">
        Найти профиль
        <input type="search" value={query} placeholder="Например, A100 или QU120" className={control} onChange={event => {
          onQueryChange(event.target.value)
          onSelectionChange('')
          setBrand('')
        }} />
      </label>
      <label className="grid gap-1">
        Профиль рельса
        <select className={control} value={profile?.key ?? ''} onChange={event => {
          onSelectionChange(event.target.value)
          setBrand('')
        }}>
          <option value="">{profiles.length ? 'Выберите профиль' : 'Профиль не найден'}</option>
          {profiles.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}
        </select>
      </label>
      <label className="grid gap-1">
        Марка
        <select className={control} value={brand} disabled={!profile} onChange={event => setBrand(event.target.value)}>
          <option value="">Все марки</option>
          {brands.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
    </div>
    {profile && <div className="mt-4">
      <p className="mb-2 text-sm" role="status">Профиль {profile.label}. Марок найдено {brands.length}, позиций показано {rows.length}.</p>
      <div className="max-h-[32rem] overflow-auto rounded-lg border border-border">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Крепления и прокладки для рельса {profile.label}</caption>
          <thead className="sticky top-0 bg-slate-100">
            <tr>{['Марка и маркировка', 'Условия монтажа', 'Техлисты'].map(label =>
              <th key={label} scope="col" className="p-3">{label}</th>)}</tr>
          </thead>
          <tbody>{rows.map(([item, sources]) => {
            const conditions = [...new Set([...sources.values()].flatMap(values => [...values]))].sort(compare)
            return <tr key={`${item.brand}|${item.type}|${item.code}`} className="border-t border-border align-top">
              <th scope="row" className="p-3 font-semibold">
                {item.code.startsWith(item.brand + ' ') ? item.code : `${item.brand} ${item.code}`}
                <span className="mt-1 block text-xs font-normal text-muted-foreground">{fastenerTypes[item.type].shortLabel}</span>
              </th>
              <td className="p-3">{conditions.map(condition => <div key={condition}>{fitConditionLabel(condition)}</div>)}</td>
              <td className="p-3">
                {sources.size === 1 ? <button type="button" className="text-primary underline" onClick={() => onOpenSource(sources.keys().next().value!, profile.label)}>
                  Смотреть техлист
                </button> : <details>
                  <summary className="cursor-pointer text-primary underline">Техлисты ({sources.size})</summary>
                  <ul className="mt-2 grid gap-2">
                    {[...sources].map(([doc, conditions]) => <li key={doc}>
                      <button type="button" className="text-left text-primary underline" onClick={() => onOpenSource(doc, profile.label)}>{fitDocuments[doc].title}</button>
                      <span className="block text-xs text-muted-foreground">{[...conditions].map(fitConditionLabel).join(', ')}</span>
                    </li>)}
                  </ul>
                </details>}
              </td>
            </tr>
          })}</tbody>
        </table>
      </div>
    </div>}
  </div>
}
