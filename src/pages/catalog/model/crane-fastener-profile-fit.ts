import { fastenerItems, searchKey, type FastenerItem } from './crane-fastener-markings.ts'

type FitSources = Map<number, Set<string>>
type ItemProfile = { key: string; label: string; sources: FitSources }
type ProfileFit = { key: string; label: string; items: Map<FastenerItem, FitSources> }

export const compareFastenerLabels = new Intl.Collator('ru', { numeric: true }).compare

export function itemRailProfiles(item: FastenerItem) {
  const profiles = new Map<string, ItemProfile>()
  for (const { doc, groups } of item.tables) {
    for (const [condition, designations] of Object.entries(groups)) {
      for (const label of designations) {
        const key = searchKey(label)
        const profile = profiles.get(key) ?? { key, label, sources: new Map() }
        profiles.set(key, profile)
        const conditions = profile.sources.get(doc) ?? new Set<string>()
        profile.sources.set(doc, conditions)
        conditions.add(condition)
      }
    }
  }
  return [...profiles.values()].sort((a, b) => compareFastenerLabels(a.label, b.label))
}

const byProfile = new Map<string, ProfileFit>()
for (const item of fastenerItems) {
  for (const { key, label, sources } of itemRailProfiles(item)) {
    const profile = byProfile.get(key) ?? { key, label, items: new Map() }
    byProfile.set(key, profile)
    profile.items.set(item, sources)
  }
}

export const railFitProfiles = [...byProfile.values()].sort((a, b) => compareFastenerLabels(a.label, b.label))

const mountLabels: Record<string, string> = {
  with: 'С прокладкой',
  with6: 'С прокладкой 6 мм',
  with7: 'С прокладкой 7 мм',
  without: 'Без прокладки',
  rail: 'Подрельсовая прокладка',
}

export function fitConditionLabel(condition: string) {
  const [mount, nose] = condition.split(' ')
  const label = mountLabels[mount] ?? condition
  return nose ? `${label}, упор ${nose}` : label
}
