import { specialDrawings } from '../../../entities/drawings/special.ts'
import { internationalDrawings } from '../../../entities/drawings/international.ts'
import type { Drawing } from '../../../entities/drawings/types.ts'
import { searchKey, type FastenerItem } from './crane-fastener-markings.ts'
import { railFitProfiles } from './crane-fastener-profile-fit.ts'

// Сопоставляем целую маркировку, включая индексы. У MRS87, MRS87A и MRS87B разные сечения.
const index = new Map<string, Drawing>()
for (const d of [...internationalDrawings, ...specialDrawings.filter(p => p.series)]) {
  const labels = [d.code]
  if ((d.series === 'S' || d.series === 'UIC') && d.aliases?.length) {
    const [en] = d.aliases
    labels.push(en, en + d.code)
    // У S41A скругление R10. Маркировки S41 без индекса и S41-R14 сюда не относятся.
    if (d.code === 'S41A') labels.push('41E1 (S41-R10)', '41E1 (S41A/10)')
  }
  if (d.series === 'CR') {
    const number = d.code.slice(2)
    const mrs = d.aliases![0]
    labels.push(mrs, d.code + mrs, number + 'CR' + mrs, mrs + number + 'CR', mrs + 'USA' + number + 'CR')
  }
  for (const label of labels) index.set(searchKey(label), d)
}

export function railDrawing(label: string) {
  return index.get(searchKey(label))
}

type FitSource = { label: string; doc: number; conditions: string[] }

// Одна карточка на артикул. Условия сохраняются внутри своей строки техлиста.
export function fittingsFor(profiles: typeof railFitProfiles) {
  const byItem = new Map<FastenerItem, FitSource[]>()
  for (const { label, items } of profiles) {
    for (const [item, documents] of items) {
      const entries = byItem.get(item) ?? []
      for (const [doc, conditions] of documents) entries.push({ label, doc, conditions: [...conditions] })
      byItem.set(item, entries)
    }
  }
  return [...byItem].map(([item, sources]) => ({ item, sources }))
}

export function drawingFittings(d: Drawing) {
  return fittingsFor(railFitProfiles.filter(p => railDrawing(p.key)?.slug === d.slug))
}
