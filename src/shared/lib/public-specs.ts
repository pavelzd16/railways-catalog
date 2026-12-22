import type { ProductSpec } from '../../entities/product/model/types.ts'
import { plainText } from './plain-text.ts'

const internalLabel = /\s*\(\s*по\s+1[сc]\s*\)\s*$/i

/** Объединяем только строки с пометкой учётной системы. Исходные данные остаются у менеджера. */
export function publicSpecs(specs: ProductSpec[] = []): ProductSpec[] {
  const internal = specs.filter(row => internalLabel.test(row.label))
  if (!internal.length) return specs
  const result = specs.filter(row => !internalLabel.test(row.label))
  for (const extra of internal) {
    const label = extra.label.replace(internalLabel, '').trim()
    const index = result.findIndex(row => row.label.trim() === label && (row.unit || '') === (extra.unit || ''))
    const text = plainText(extra.value)
    if (!text) continue
    if (index < 0) {
      result.push({ ...extra, label })
      continue
    }
    const row = result[index]
    const current = plainText(row.value)
    if (!current || text === current || text.startsWith(current + ',') ||
        (label === 'Исполнение' && /^\d+( и \d+)+$/.test(text) && text.split(' и ').includes(current))) {
      result[index] = { ...row, value: text }
    } else if (!current.startsWith(text + ',')) {
      result[index] = { ...row, value: current + ', ' + text.replace(/^по (?=ГОСТ)/i, '') }
    }
  }
  return result
}
