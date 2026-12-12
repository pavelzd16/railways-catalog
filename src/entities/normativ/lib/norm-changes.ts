import { normalizeCode } from './norm-code.ts'
import { normEvents } from './norm-events.ts'

type Change = typeof normEvents[number]
export const changeGroups = ['Замены', 'Отмены', 'Поправки и изменения', 'Новые документы'] as const
export const changeTopics = [...new Set(normEvents.map((e) => e.topic))].sort()

function groupOf(item: Change) {
  if (item.kind === 'Замена') return 'Замены'
  if (item.kind === 'Новый документ') return 'Новые документы'
  if (item.kind.startsWith('Отмена') || item.kind === 'Утрата силы в РФ') return 'Отмены'
  return 'Поправки и изменения'
}

const index = normEvents.map((item) => ({
  item,
  group: groupOf(item),
  terms: normalizeCode([item.code, item.previous, item.name, item.kind, item.note, item.reference].join(' ')),
}))

export function changesFor(query = '', group = '', topic = '') {
  const words = normalizeCode(query).split(' ').filter(Boolean)
  return index.filter((row) =>
    (!topic || topic === row.item.topic) && (!group || row.group === group)
    && words.every((word) => row.terms.includes(word))
  ).map((row) => row.item)
}

const transitions = new Map<string, Change>()
for (const item of normEvents) {
  if (item.previous) transitions.set(normalizeCode(item.previous), item)
  if (item.kind === 'Утрата силы в РФ') transitions.set(normalizeCode(item.code), item)
}

// Формулировки остаются верными по обе стороны даты. Явный статус редактора приоритетнее.
export function transitionFor(code: string) {
  const next = transitions.get(normalizeCode(code))
  if (!next) return null
  const when = next.effective.split('-').reverse().join('.')
  return {
    label: next.previous ? 'С ' + when + ' — ' + next.code : 'С ' + when + ' утрачивает силу в РФ',
    date: next.effective,
    replacement: next.previous ? next.code : '',
  }
}

export function moscowDay(now = Date.now()) {
  return new Date(now + 3 * 60 * 60 * 1000).toISOString().slice(0, 10)
}
