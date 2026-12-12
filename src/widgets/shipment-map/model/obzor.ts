import { naKarte, SHIRINA, VYSOTA } from './proekciya.ts'
import { GORODA_NA_KARTE, TOCHKI_SKLADOV, type Tochka } from './marshruty.ts'
import type { StoronaPodpisi } from './goroda.ts'

export const MASSHTABY = [1, 1.65, 2.7, 4.5, 7.5, 12, 20]
export const OBZOR = { x: 0, y: 0, uroven: 0 }
export type Obzor = typeof OBZOR
const ogranichit = (n: number, max: number) => Math.min(max, Math.max(0, n))

/** Область просмотра задана в единицах проекции, её края всегда в пределах карты. */
export function oblast(uroven: number, x: number, y: number): Obzor {
  const dolya = 1 - 1 / MASSHTABY[uroven]
  return { uroven, x: ogranichit(x, SHIRINA * dolya), y: ogranichit(y, VYSOTA * dolya) }
}

export function priblizit(uroven: number, centr: Tochka) {
  const z = MASSHTABY[uroven]
  return oblast(uroven, centr.x - SHIRINA / (2 * z), centr.y - VYSOTA / (2 * z))
}

// Сетка долгот и широт следует изгибу проекции.
function liniya(start: number, end: number, proekciya: (n: number) => [number, number]) {
  const tochki = []
  for (let n = start; n <= end; n += 3) {
    const [x, y] = proekciya(n)
    tochki.push(x.toFixed(1) + ' ' + y.toFixed(1))
  }
  return 'M' + tochki.join('L')
}

export const SETKA = [
  ...Array.from({ length: 18 }, (_, i) => liniya(15, 87, (lat) => naKarte(i * 10, lat))),
  ...Array.from({ length: 7 }, (_, i) => liniya(0, 180, (lon) => naKarte(lon, 20 + i * 10))),
].join('')

type Ramka = Tochka & { w: number; h: number }
export interface Podpis extends Tochka { id: string; tekst: string; razmer: number; liniya?: string }

function peresekayutsya(a: Ramka, b: Ramka) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2
}

const storony: StoronaPodpisi[] = ['sprava', 'sleva', 'snizu', 'sverhu']

/** Подписи верстаются в экранных пикселях. Сначала склады, затем выбранный город
 * и основные маршруты. При увеличении в свободных местах появляются другие города. */
export function razmetka(obzor: Obzor, shirina: number, aktivnyy: string | null) {
  const k = shirina * MASSHTABY[obzor.uroven] / SHIRINA
  const vysota = shirina * VYSOTA / SHIRINA
  const ekran = (t: Tochka) => ({ x: (t.x - obzor.x) * k, y: (t.y - obzor.y) * k })
  const telefon = shirina < 620
  const vnutri = (t: Tochka) => t.x >= 0 && t.x <= shirina && t.y >= 0 && t.y <= vysota
  const zanyato: Ramka[] = shirina < 669 ? [] : [
    { x: 47, y: vysota - 28, w: 105, h: 68 },
    { x: shirina - 72, y: vysota - 28, w: 156, h: 68 },
  ]
  const sklady = TOCHKI_SKLADOV.flatMap(t => {
    const p = ekran(t)
    if (!vnutri(p)) return []
    const levyy = t.sklad.ton === 'osnovnoy'
    const w = telefon ? 93 : 148
    const h = telefon ? 22 : 32
    const dx = telefon ? (levyy ? -51 : 52) : (levyy ? 0 : 70)
    const dy = telefon ? -29 : (levyy ? -73 : -43)
    const x = w / 2 + 5 + ogranichit(p.x + dx - w / 2 - 5, shirina - w - 10)
    const y = p.y + dy < h / 2 + 5 ? p.y - dy : p.y + dy
    zanyato.push({ x, y, w: w + 8, h: h + 8 }, { ...p, w: 26, h: 26 })
    return [{ ...t, x, y, w, h, p }]
  })
  const goroda = GORODA_NA_KARTE.map(t => ({ ...t, p: ekran(t) })).filter(t => vnutri(t.p))
  const prioritet = (t: typeof goroda[number]) => t.gorod.id === aktivnyy ? 0 : t.gorod.podpis ? 1 : 2
  for (const t of goroda) {
    if (t.gorod.podpis || k > 0.8) zanyato.push({ ...t.p, w: 9, h: 9 })
  }
  const podpisi: Podpis[] = []
  for (const t of [...goroda].sort((a, b) => prioritet(a) - prioritet(b))) {
    const { id, nazvanie, podpis } = t.gorod
    if (!podpis && id !== aktivnyy && (obzor.uroven === 0 || k < 0.7)) continue
    const razmer = telefon ? 10 : shirina < 980 ? 11 : shirina < 1280 ? 13 : 14
    const w = nazvanie.length * razmer * 0.59 + 5
    const h = razmer + 5
    const gap = telefon ? 5 : 8
    const otstupy = podpis || id === aktivnyy ? [gap, gap + 13, gap + 25] : [gap]
    const napravleniya = podpis ? [podpis, ...storony.filter(s => s !== podpis)] : storony
    poisk: for (const d of otstupy) for (const s of napravleniya) {
      const dx = s === 'sprava' ? 1 : s === 'sleva' ? -1 : 0
      const dy = s === 'snizu' ? 1 : s === 'sverhu' ? -1 : 0
      const x = t.p.x + dx * (w / 2 + d)
      const y = t.p.y + dy * (h / 2 + d)
      if (x < w / 2 || x > shirina - w / 2 || y < h / 2 || y > vysota - h / 2) continue
      const box = { x, y, w, h }
      if (zanyato.some(b => peresekayutsya(box, b))) continue
      zanyato.push(box)
      const liniya = d === gap ? undefined :
        `M${t.p.x + dx * 5} ${t.p.y + dy * 5}l${dx * (d - 6)} ${dy * (d - 6)}`
      podpisi.push({ x, y, id, tekst: nazvanie, razmer, liniya })
      break poisk
    }
  }
  return { sklady, podpisi, goroda, k }
}
