import { fastenerItems, searchKey, type FastenerItem } from './crane-fastener-markings.ts'

type ProfileFit = {
  key: string
  label: string
  designations: Set<string>
  items: Map<FastenerItem, Map<number, Set<string>>>
}

const byProfile = new Map<string, ProfileFit>()
for (const item of fastenerItems) {
  for (const { doc, groups } of item.tables) {
    for (const [condition, profiles] of Object.entries(groups)) {
      for (const designation of profiles) {
        const label = designation.split('(')[0].trim()
        const key = searchKey(label)
        const profile: ProfileFit = byProfile.get(key) ?? { key, label, designations: new Set(), items: new Map() }
        byProfile.set(key, profile)
        profile.designations.add(searchKey(designation))
        const sources = profile.items.get(item) ?? new Map<number, Set<string>>()
        profile.items.set(item, sources)
        const conditions = sources.get(doc) ?? new Set<string>()
        sources.set(doc, conditions)
        conditions.add(condition)
      }
    }
  }
}

const compare = new Intl.Collator('ru', { numeric: true }).compare
export const railFitProfiles = [...byProfile.values()].sort((a, b) => compare(a.label, b.label))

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
  return nose ? `${label} (упор ${nose})` : label
}
