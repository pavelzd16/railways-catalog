import { drawings } from '../../../entities/drawings/data.ts'
import type { Drawing } from '../../../entities/drawings/types.ts'
import { searchKey, type FastenerItem } from './crane-fastener-markings.ts'
import { railFitProfiles } from './crane-fastener-profile-fit.ts'
import { drawingCaution, hasDomesticReference } from './rail-drawing-checks.ts'

// Сопоставляем целую маркировку, включая индексы. У MRS87, MRS87A и MRS87B разные сечения.
const index = new Map<string, Drawing>()
for (const d of drawings) {
  if (!d.family || (!d.series && !hasDomesticReference(d.code))) continue
  const labels = [d.code]
  // Двойная маркировка в таблицах Gantrex. У отдельной записи GX42 только ширина подошвы.
  if (d.code === 'ASCE80') labels.push('GX40 (ASCE80)', 'ASCE80 (GX40)')
  if (d.code === 'ASCE85') labels.push('GX42 (ASCE85)', 'ASCE85 (GX42)')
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

export function railDrawing(label: string, documents?: Iterable<number>) {
  if (documents) {
    for (const doc of documents) if (drawingCaution(label, doc)) return undefined
  }
  return index.get(searchKey(label))
}

type FitSource = { label: string; doc: number; conditions: string[] }

// Одна карточка на артикул. Условия сохраняются внутри своей строки техлиста.
export function fittingsFor(profiles: typeof railFitProfiles, drawing?: Drawing) {
  const byItem = new Map<FastenerItem, FitSource[]>()
  for (const { label, items } of profiles) {
    for (const [item, documents] of items) {
      if (drawing && railDrawing(label, documents.keys()) !== drawing) continue
      const entries = byItem.get(item) ?? []
      for (const [doc, conditions] of documents) entries.push({ label, doc, conditions: [...conditions] })
      byItem.set(item, entries)
    }
  }
  return [...byItem].map(([item, sources]) => ({ item, sources }))
}

export function drawingFittings(d: Drawing) {
  return fittingsFor(railFitProfiles.filter(p => railDrawing(p.key)?.slug === d.slug), d)
}
