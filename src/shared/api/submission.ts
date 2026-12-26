// A failed transport can mean "committed but response lost". Retry the same
// payload with the same key. Only digests and opaque IDs enter sessionStorage.
type Receipt = { id?: string; preview?: boolean }
type Attempt = { key: string; until: number; completed?: number }
const pending = new Map<string, Attempt>()
const recorded = new Set<string>()

function read(key: string) {
  try { return sessionStorage.getItem(key) } catch { return null }
}
function save(key: string, value?: string) {
  try {
    if (value) sessionStorage.setItem(key, value)
    else sessionStorage.removeItem(key)
  } catch { /* private browsing: use the in-memory fallback */ }
}

async function digest(input: ArrayBuffer) {
  const bytes = await crypto.subtle.digest('SHA-256', input)
  return Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, '0')).join('')
}

export async function submitOnce<T extends Receipt>(
  kind: 'order' | 'request',
  payload: object,
  files: (File | null | undefined)[],
  send: (key: string) => Promise<T>,
  onSuccess: () => void,
): Promise<T> {
  const started = performance.now()
  const uploads = await Promise.all(files.map(async file =>
    file ? [file.name, await digest(await file.arrayBuffer())] : null))
  const fingerprint = await digest(new TextEncoder().encode(JSON.stringify([kind, payload, uploads])).buffer)
  const slot = 'retry:' + fingerprint
  const now = Date.now()
  for (const [k, item] of pending) if (item.until < now) pending.delete(k)
  let entry = pending.get(slot)
  if (!entry || (entry.completed !== undefined && started > entry.completed)) {
    const [saved, until] = (read(slot) || '').split(':')
    entry = saved && Number(until) > now
      ? { key: saved, until: Number(until) }
      : { key: crypto.randomUUID(), until: now + 30 * 60_000 }
    pending.set(slot, entry)
    save(slot, entry.key + ':' + entry.until)
  }
  const receipt = await send(entry.key)
  if (!receipt?.preview && !receipt?.id) throw new Error('Сервер не подтвердил приём заявки')
  // The other click may still be hashing an attachment after this response.
  if (pending.get(slot) === entry) {
    entry.completed = performance.now()
    save(slot)
  }
  if (!receipt.preview && receipt.id) {
    const marker = 'forma:' + kind + ':' + receipt.id
    if (!recorded.has(marker) && !read(marker)) {
      recorded.add(marker)
      save(marker, '1')
      onSuccess()
    }
  }
  return receipt
}
