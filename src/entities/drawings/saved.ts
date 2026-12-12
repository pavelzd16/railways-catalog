import { useSyncExternalStore } from 'react'

const key = 'prorels.drawings.saved'
const change = 'drawings-saved'
let memory: string | null = null
const read = () => {
  if (memory !== null) return memory
  try { return localStorage.getItem(key) ?? '' } catch { return '' }
}
function subscribe(fn: () => void) {
  window.addEventListener(change, fn)
  window.addEventListener('storage', fn)
  return () => {
    window.removeEventListener(change, fn)
    window.removeEventListener('storage', fn)
  }
}
function parse(raw: string) { return new Set(raw.split(',').filter(Boolean)) }
export function useBookmarks() {
  const saved = useSyncExternalStore(subscribe, read, () => '')
  return parse(saved)
}
export function toggleSaved(slug: string) {
  const next = parse(read())
  if (next.has(slug)) next.delete(slug)
  else next.add(slug)
  const value = [...next].join(',')
  try { localStorage.setItem(key, value) } catch { memory = value }
  window.dispatchEvent(new Event(change))
}
