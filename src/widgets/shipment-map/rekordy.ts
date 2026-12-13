import { VERSIYA } from './model/igra.ts'

export const chislo = (n: number) => n.toLocaleString('ru-RU')

export interface Rekord {
  name: string
  score: number
  km: number
}
export interface Tablica {
  recent: Rekord[]
  best: Rekord[]
}
export interface Reys {
  id: string
  seed: number
  name: string
}
export type Komandy = [number, number][]

export class OshibkaVhoda extends Error {
  remaining?: number
  retryAt?: number
}

async function zapros<T>(put: string, dannye?: object): Promise<T> {
  const r = await fetch('/api/delivery-game/' + put, {
    method: dannye ? 'POST' : 'GET',
    cache: 'no-store',
    ...(dannye && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dannye) }),
    signal: AbortSignal.timeout(put === 'start' ? 15000 : 6000),
  })
  if (!r.ok && put === 'start' && r.status < 500) {
    const data = await r.json().catch(() => null)
    const error = new OshibkaVhoda(data?.code || String(r.status))
    error.remaining = data?.remaining
    error.retryAt = data?.retryAt
    throw error
  }
  if (!r.ok) throw new Error(String(r.status))
  return r.json()
}

// Команды уходят пакетами. Даже в многочасовом рейсе храним только свежие нажатия.
export function sessiya(id: string) {
  return { id, inputs: [] as Komandy, ochered: Promise.resolve(true) }
}

export function zapomnit(r: ReturnType<typeof sessiya>, frame: number) {
  const inputs = r.inputs
  r.inputs = []
  if (!r.id) return
  r.ochered = r.ochered
    .then(async (ok) => {
      if (!ok) return false
      await zapros('progress', { id: r.id, frame, inputs })
      return true
    })
    .catch(() => false)
}

export async function zapisat(r: ReturnType<typeof sessiya>) {
  if (!(await r.ochered)) throw new Error('Промежуточный результат не подтверждён')
  return zapros<Tablica & { improved: boolean; score: number }>('finish', { id: r.id, inputs: r.inputs })
}

export const nachat = (name: string, pin: string, register: boolean) =>
  zapros<Reys>('start', { name, pin, register, version: VERSIYA })
export const rekordy = () => zapros<Tablica>('records')
