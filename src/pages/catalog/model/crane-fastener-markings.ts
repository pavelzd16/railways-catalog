import rawCatalog from './crane-fastener-fit.json' with { type: 'json' }
import type { FastenerBrand, FastenerType } from './crane-fastener-series'

export type FitTable = {
  doc: number
  groups: Record<string, string[]>
  sizes?: { column: string; note: string; rows: Record<string, number> }
}
export type FastenerItem = { brand: FastenerBrand; type: FastenerType; code: string; tables: FitTable[]; description?: string }

export const fitDocuments = rawCatalog.documents
export function searchKey(value: string) {
  const cyrillic = 'авекмнорстух'
  const latin = 'abekmhopctyx'
  return value.toLowerCase()
    .replace(/син[чх]олд/g, 'sinchold')
    .replace(/валекс|валенте|valente/g, 'valex')
    .replace(/гантрекс/g, 'gantrex')
    .replace(/гантр[ае]йл/g, 'gantrail')
    .replace(/бекет/g, 'beket')
    .replace(/[авекмнорстух]/g, (letter) => latin[cyrillic.indexOf(letter)])
    .replace(/[^\p{L}\p{N}]/gu, '')
}

export const additionalReferences = rawCatalog.references
export const fastenerItems = rawCatalog.items as FastenerItem[]
const byMarking = new Map(fastenerItems.map(item => [item.brand + '|' + item.code, item]))

export function findFastener(brand: string, code: string) {
  return byMarking.get(brand + '|' + code)
}

type MarkingGroup = { brand: FastenerBrand; type: FastenerType; codes: string[] }
const groups = new Map<string, MarkingGroup>()
for (const item of fastenerItems) {
  const key = item.brand + '|' + item.type
  const group = groups.get(key) ?? { brand: item.brand, type: item.type, codes: [] }
  group.codes.push(item.code)
  groups.set(key, group)
}
export const craneFastenerMarkings = [...groups.values()]

export function railProfiles(item: FastenerItem) {
  return [...new Set(item.tables.flatMap(table => Object.values(table.groups).flat()))]
}
