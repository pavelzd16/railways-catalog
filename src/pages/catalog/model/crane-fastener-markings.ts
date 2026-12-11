import rawCatalog from './crane-fastener-fit.json' with { type: 'json' }
import type { FastenerBrand, FastenerType } from './crane-fastener-series.ts'

type FitTable = { doc: number; groups: Record<string, string[]> }

export type FastenerItem = {
  brand: FastenerBrand
  type: FastenerType
  code: string
  slug: string
  tables: FitTable[]
}

export const fitDocuments = rawCatalog.documents
export const fastenerItems = rawCatalog.items as FastenerItem[]
const byMarking = new Map(fastenerItems.map(item => [item.brand + '|' + item.code, item]))

export function findFastener(brand: string, code: string) {
  return byMarking.get(brand + '|' + code)
}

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
