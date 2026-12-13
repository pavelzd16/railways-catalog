import {
  KM_NA_EDINICU,
  PREDUPREZHDENIE,
  HZ,
  PROEZD,
  ZVONOK,
  POVOROT,
  dorogaSvobodna,
  legkovaya,
  poziciya,
  skorost,
  stopSignaly,
  vysota,
  type Igra,
  type Predmet,
} from './model/igra.ts'
import { gruzovik, krug, kupe, pereliv, poligon, predmet, ten, post } from './risunok'

type C = CanvasRenderingContext2D
const fon = [
  ['#126497', '#62caee', '#fff5cd', '#ffb361', '#a7b6b5', '#457f91', '#245361', '#507748', '#1d5545', '#133942'],
  ['#292965', '#aa618d', '#ffae6f', '#fdda7e', '#a26987', '#643f69', '#3f395d', '#6d5448', '#32405a', '#202a49'],
  ['#060f30', '#152b59', '#275b86', '#3aafb9', '#26648a', '#1e476a', '#143351', '#203c50', '#123744', '#061c32'],
]
const fr = (v: number) => v - Math.floor(v)
const shum = (i: number) => fr(Math.sin(i * 42.43 + 14) * 43758.5)
const demo: Predmet[] = [
  { km: 47, polosa: 2, vid: 'furgon' },
  { km: 24, polosa: 0, vid: 'avto' },
  { km: 33, polosa: 1, vid: 'kofe' },
  { km: 18, polosa: 1, vid: 'moneta' },
  { km: 9, polosa: 2, vid: 'krylya' },
  { km: 76, polosa: 0, vid: 'barier' },
  { km: 60, polosa: 1, vid: 'moneta' },
  { km: 113, polosa: 2, vid: 'avto' },
]

const palitry = [
  fon[0],
  ['#185e91', '#8ad6e1', '#d5fff9', '#fff1bb', '#89acb2', '#42939c', '#216775', '#86a44b', '#367358', '#1a4742'],
  ['#e35e57', '#ff9e65', '#ffe099', '#ffcd70', '#ce9570', '#a96861', '#664e60', '#995c44', '#643d3b', '#362543'],
  ['#3d618a', '#adccda', '#ffecda', '#c6d6d9', '#9eb3bd', '#697e9d', '#4b5e71', '#8e8176', '#344b53', '#202a3a'],
  fon[1],
  ['#151042', '#664675', '#d96578', '#f7a256', '#593e72', '#4c376d', '#362c5a', '#45405b', '#273058', '#191e3e'],
  fon[2],
]
function nebo(c: C, g: Igra, w: number, h: number, y: number, centr: number) {
  const et = g.etap
  const p = palitry[g.den]
  const noch = g.den === 6
  c.fillStyle = pereliv(c, 0, y, p[0], p[1], p[2], p[3])
  c.fillRect(0, 0, w, y + 2)
  const sx = centr + Math.min(w * 0.14, h * 0.28),
    sy = y * 0.52
  const r = y * 0.245
  const aura = c.createRadialGradient(sx, sy, r * 0.9, sx, sy, r * 3.1)
  aura.addColorStop(0, noch ? '#dceaff66' : '#fff496aa')
  aura.addColorStop(1, '#fff2b100')
  krug(c, aura, sx, sy, r * 3.1)
  krug(c, noch ? '#e7f8ff' : '#fffbd9', sx, sy, r)
  if (noch) {
    for (let i = 0; i < 80; i++) krug(c, '#d4f4ff', shum(i + 22) * w, shum(i) * y * 0.73, shum(i * 4) + 0.3)
  } else {
    for (let i = 0; i < 13; i++) {
      const x = fr(shum(i + 8) - g.km / KM_NA_EDINICU / 1600) * (w + 230) - 150
      const top = y * (0.08 + shum(i + 3) * 0.52)
      const l = h * (0.12 + shum(i + 9) * 0.35)
      poligon(
        c,
        '#fff9e198',
        x,
        top,
        x + l * 0.23,
        top - 5,
        x + l * 0.48,
        top - 4,
        x + l * 0.65,
        top - y * 0.06,
        x + l * 0.8,
        top - 4,
        x + l,
        top,
      )
      poligon(c, '#fff9e170', x + l * 0.55, top + 6, x + l * 0.75, top + 3, x + l * 1.25, top + 6)
    }
  }
  for (let j = 0; j < 3; j++) {
    const step = h * (0.28 - j * 0.055)
    const offset = (g.km / KM_NA_EDINICU) * (j + 1) * 0.08
    for (let i = Math.floor(offset / step) - 1; i < (offset + w) / step + 1; i++) {
      const x = i * step - offset
      const d = y * (0.18 + shum(i + j * 71) * 0.4) * (1 - j * 0.26)
      const a = x + step * 0.67,
        b = y - d
      poligon(
        c,
        p[4 + j],
        x - step * 0.6,
        y + 1,
        a - step * 0.3,
        b + d * 0.35,
        a,
        b,
        a + step * 0.23,
        b + d * 0.25,
        x + step * 1.85,
        y + 1,
      )
      poligon(
        c,
        '#082c4a24',
        a,
        b,
        a + step * 0.23,
        b + d * 0.25,
        x + step * 1.84,
        y,
        a + step * 0.1,
        y,
        a - step * 0.12,
        b + d * 0.45,
      )
      if (!j)
        poligon(
          c,
          noch ? '#8fbad1' : '#fff3df',
          a,
          b,
          a + step * 0.24,
          b + d * 0.26,
          a + step * 0.09,
          b + d * 0.21,
          a + step * 0.04,
          b + d * 0.29,
          a - step * 0.08,
          b + d * 0.16,
          a - step * 0.3,
          b + d * 0.35,
        )
    }
  }
  if (et)
    for (let i = 0; i < w / 23 + 1; i++) {
      const x = i * 23
      const l = shum(i + 50) * y * 0.48 + 7
      c.fillStyle = shum(i) < 0.6 ? p[6] : p[5]
      c.fillRect(x, y - l, 24, l + 2)
      if (i % 3 === 0) c.fillRect(x + 12, y - l - 10, 2, 12)
      c.fillStyle = noch ? '#ffc677' : '#ffa547aa'
      for (let j = 0; j < (l - 7) / 9; j++) if (shum(j + i * 10) > 0.45) c.fillRect(x + 3, y - l + 6 + j * 9, 13, 2)
    }
  for (let i = 0; i < w / 10 + 1; i++) {
    const x = i * 10
    poligon(c, p[8], x - 7, y + 2, x + 3, y - 3 - 14 * shum(i + 100), x + 11, y + 2)
  }
}

function elka(c: C, x: number, y: number, z: number, et: number) {
  const p = fon[et]
  c.fillStyle = p[9]
  c.fillRect(x - z * 0.025, y - z * 0.29, z * 0.05, z * 0.29)
  for (let j = 0; j < 3; j++) {
    const a = y - z * (0.13 + j * 0.21),
      b = z * (0.26 - j * 0.045)
    poligon(c, p[9], x - b, a, x, a - z * 0.46, x + b, a)
    poligon(c, p[8], x - b, a, x, a - z * 0.46, x - b * 0.15, a - z * 0.12, x + b * 0.28, a)
  }
}

// Ряды машин и единственный проезд используют тот же маршрут, по которому сервер проверяет повороты.
function zator(
  c: C,
  g: Igra,
  half: number,
  size: number,
  x: (v: number) => number,
  y: (v: number) => number,
  t: (d: number) => number,
) {
  const p = g.probka
  if (!p) return
  const age = g.kadr - p.start
  const otkrytie = Math.min(1, Math.max(0, 1 + (age - PROEZD) / (HZ * 0.8)))
  const doOcheredi = 120 * Math.max(0, 1 - age / ZVONOK) ** 2
  const ryad = p.ryad + p.hod / POVOROT
  const dist = (i: number) => 34 + (i - ryad) * 28 + doOcheredi
  const polosa = (lane: number, v: number) => x(v) + ((lane - 1) * half * v * 2) / 3
  const colors = ['#52a9e3', '#e7463d', '#dce5ed', '#ffb332', '#53b2ab', '#a6b0bd']
  const green = '#60ffbd'
  if (otkrytie > 0) {
    c.save()
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(polosa(p.ryad ? p.put[p.ryad - 1] : g.polosa, 1), y(1))
    for (let i = p.ryad; i < p.put.length; i++) {
      const v = t(dist(i))
      c.lineTo(polosa(p.put[i], v), y(v))
    }
    c.strokeStyle = green
    c.globalAlpha = 0.28 * otkrytie
    c.lineWidth = 28 * size
    c.stroke()
    c.globalAlpha = otkrytie
    c.lineWidth = 4 * size
    c.setLineDash([9 * size, 9 * size])
    c.lineDashOffset = -age * 0.5 * size
    c.stroke()
    c.restore()
  }
  for (let i = 8; i >= Math.max(0, p.ryad - 1); i--) {
    const z = dist(i)
    if (z < -7) continue
    const path = p.put[i]
    for (let lane = 0; lane < 3; lane++) {
      const move = lane === path || i >= p.put.length
      if (move && otkrytie === 1) continue
      const v = t(z + (move ? otkrytie ** 2 * 125 : 0))
      const n = i * 3 + lane
      c.save()
      if (move) c.globalAlpha = 1 - otkrytie
      c.translate(polosa(lane, v), y(v))
      c.scale(v * size * 1.3, v * size * 1.3)
      ten(c, 0, 0, 44, 8)
      const van = n % 5 === 1
      predmet(
        c,
        van ? 'furgon' : 'avto',
        g.kadr,
        !move || otkrytie === 0,
        van ? undefined : colors[(n + i * 2) % colors.length],
      )
      c.restore()
    }
    if (otkrytie > 0 && i >= p.ryad && i < p.put.length) {
      const v = t(z)
      c.save()
      c.translate(polosa(path, v), y(v))
      c.scale(v * size, v * size)
      c.globalAlpha = otkrytie
      c.shadowColor = green
      c.shadowBlur = 9
      for (const dir of [-1, 1]) {
        c.fillStyle = green
        c.fillRect(dir * 57 - 3, -32, 6, 36)
        krug(c, '#eeffeb', dir * 57, -33, 6)
      }
      if (i === p.ryad) {
        const k = 1 + Math.sin(age / 7) * 0.07
        c.scale(k, k)
        for (const offset of [0, -19]) {
          poligon(
            c,
            green,
            -31,
            offset - 6,
            0,
            offset - 22,
            31,
            offset - 6,
            31,
            offset + 5,
            0,
            offset - 10,
            -31,
            offset + 5,
          )
        }
      }
      c.restore()
    }
  }
}

export function risovat(c: C, g: Igra, w: number, h: number, vhod = false, spokoyno = false) {
  const uzko = w < 650
  const et = g.etap
  const yH = h * (uzko ? 0.31 : 0.37)
  const y0 = h * (vhod ? 0.925 : 0.896)
  const a = vysota(g)
  const ts = g.kadr
  const drift = vhod
    ? 0.04
    : Math.sin(g.km / KM_NA_EDINICU / 115) * 0.1 + Math.sin(g.km / KM_NA_EDINICU / 62) * 0.035
  const cx = w * (vhod && !uzko ? 0.678 : 0.5)
  const half = Math.min(w * (uzko ? 0.49 : 0.45), h * 0.97) * (vhod ? 0.87 : 1)
  const x = (t: number) => cx + half * drift * (1 - t) * (1 - t)
  const y = (t: number) => yH + (y0 - yH) * t
  const t = (d: number) => 27 / (27 + d)
  const size = Math.min(half * 0.0039, h * 0.00216)
  const p = palitry[g.den]
  // На большой скорости видим дальше по трассе, оставляя время на перестроение.
  const masshtab = !g.probka && g.pedal ? Math.max(1, skorost(g) / 86) : 1
  const put = g.km / KM_NA_EDINICU
  c.save()
  if (g.udar && !spokoyno) c.translate(g.udar * 0.09 * Math.cos(ts * 2), 0)
  nebo(c, g, w, h, yH, x(0))
  c.fillStyle = pereliv(c, yH, h - yH, p[7], p[8])
  c.fillRect(0, yH, w, h - yH)
  const asphalt = pereliv(
    c,
    yH,
    h - yH,
    et === 2 ? '#3c5573' : '#778393',
    et === 2 ? '#212e46' : '#434e61',
    '#252f41',
  )
  const band = (l: number, r: number, u: number, v: number, color: string | CanvasGradient) => {
    poligon(
      c,
      color,
      x(u) + l * half * u,
      y(u),
      x(u) + r * half * u,
      y(u),
      x(v) + r * half * v,
      y(v) + 0.55,
      x(v) + l * half * v,
      y(v) + 0.55,
    )
  }
  for (let i = 0; i < 36; i++) {
    const u = i * 0.04,
      v = u + 0.04
    band(-1.11, 1.11, u, v, '#1c2834')
    band(-1, 1, u, v, asphalt)
    for (const dir of [-1, 1]) {
      band(dir * 0.98, dir * 1.001, u, v, '#fff8df')
      band(dir * 0.942, dir * 0.952, u, v, '#f3d37e')
      band(dir * 0.31, dir * 0.35, u, v, '#09162d25')
      band(dir * 0.59, dir * 0.62, u, v, '#09162d1e')
      band(dir * 0.72, dir * 0.75, u, v, '#09162d1e')
    }
  }
  if (et === 2) {
    poligon(
      c,
      '#f5f8ee35',
      x(1) - half * 0.19,
      y0,
      x(0.25) - half * 0.2,
      y(0.25),
      x(0.25) + half * 0.2,
      y(0.25),
      x(1) + half * 0.19,
      y0,
    )
  }
  for (let i = 43; i >= -2; i--) {
    const d = i * 6 - (put % 6)
    const u = t(d + 6),
      v = t(d)
    if (v > 1.8) continue
    for (const s of [-1, 1]) {
      band(s * 1.005, s * 1.07, u, v, (Math.floor(put / 6) + i) % 2 ? '#ee5734' : '#e9eee4')
      if ((Math.floor(put / 6) + i) % 2 === 0) band(s * 0.326, s * 0.341, u, v, '#f4fcff')
    }
  }
  for (let i = 18; i >= -1; i--) {
    const d = i * 13 - (put % 13)
    if (d < -9) continue
    const v = t(d)
    const id = Math.floor(put / 13) + i
    for (const s of [-1, 1]) {
      const z = shum(id + 40 * s)
      const X = x(v) + s * v * half * (1.26 + z * 0.87)
      const Y = y(v)
      const l = h * v * (0.16 + 0.63 * z)
      if (X > -l && X < w + l) {
        ten(c, X, Y, l * 0.26, l * 0.03)
        elka(c, X, Y, l, et)
      }
      const xx = x(v) + s * half * v * 1.135
      const r = h * 0.009 * v
      c.fillStyle = '#192837'
      c.fillRect(xx - r, Y - 10 * r, 2 * r, 10 * r)
      c.fillStyle = '#f9eacf'
      c.fillRect(xx - r, Y - 9 * r, 2 * r, 5 * r)
      c.fillStyle = '#ff6235'
      c.fillRect(xx - r, Y - 8 * r, 2 * r, 2 * r)
    }
  }
  if (g.punkt && g.kadr <= g.punkt.proezd) {
    const dolya = (g.punkt.proezd - g.kadr) / PREDUPREZHDENIE
    const v = 0.18 + 0.82 * (1 - dolya) ** 1.6
    const opasno = Math.round(g.polosa) === 2
    band(0.35, 0.94, v, 1.3, opasno ? '#ff542938' : '#ffb32127')
    band(0.35, 0.94, v, v + 0.026, opasno ? '#ff5a37' : '#ffbb43')
    for (let j = 0; j < 4; j++) {
      const l = 0.36 + j * 0.15
      band(l, l + 0.071, v, v + 0.026, '#fff2c6')
    }
    c.save()
    c.translate(x(v) + half * v * 1.25, y(v))
    c.scale(v * size * 1.45, v * size * 1.45)
    post(c, g.punkt.tip)
    c.restore()
  }
  const items = vhod ? demo : g.probka ? [] : g.plan
  if (g.probka) zator(c, g, half, size, x, y, t)
  const obgon = legkovaya(g)
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i]
    if (dorogaSvobodna(g) && item.vid !== 'kofe') continue
    const d = vhod ? item.km : (poziciya(g, item) - g.km) / KM_NA_EDINICU / masshtab
    if (d > 155 || d < 0) continue
    const v = t(d)
    c.save()
    c.translate(x(v) + ((item.polosa - 1) * half * v * 2) / 3, y(v))
    c.scale(v * size, v * size)
    ten(c, 0, 0, 39, 7)
    predmet(c, item.vid, ts, stopSignaly(g, item))
    c.restore()
  }
  const X = cx + ((g.polosa - 1) * half * 2) / 3,
    Y = y0 - a * h * 0.345
  let replika: (() => void) | undefined
  if (obgon) {
    const v = t(Math.max(-9, obgon.d))
    const px = x(v) + ((obgon.polosa - 1) * half * Math.min(v, 1.08) * 2) / 3
    const py = y(v)
    const s = v * size * 1.3
    c.save()
    c.globalAlpha = obgon.vidimost
    c.translate(px, py)
    c.scale(s, s)
    if (!spokoyno) c.rotate(obgon.naklon)
    kupe(c, obgon.stop, obgon.povorot)
    c.restore()
    replika = () => {
      c.save()
      c.globalAlpha = obgon.vidimost
      c.font = 'bold ' + (uzko ? 14 : 18) + 'px "Segoe UI", Arial'
      const bw = c.measureText(obgon.fraza).width + 26
      const bh = uzko ? 31 : 39
      const bx = Math.min(w - bw - 8, Math.max(8, px - bw / 2))
      const by = Math.min(h - bh - 28, py - 68 * s - bh - 12)
      const tip = Math.max(bx + 15, Math.min(bx + bw - 15, px))
      c.fillStyle = '#fff6cf'
      c.strokeStyle = '#152137'
      c.lineWidth = 2.5
      c.beginPath()
      c.roundRect(bx, by, bw, bh, 10)
      c.fill()
      c.stroke()
      poligon(c, '#152137', tip - 9, by + bh - 1, tip, by + bh + 12, tip + 9, by + bh - 1)
      poligon(c, '#fff6cf', tip - 7, by + bh - 3, tip, by + bh + 8, tip + 7, by + bh - 3)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#152137'
      c.fillText(obgon.fraza, bx + bw / 2, by + bh / 2)
      c.restore()
    }
  }
  if (!spokoyno && !g.probka && (g.gaz || g.nitro || g.krylya || (g.kofe && !g.tormoz && !g.udar))) {
    for (let j = 1; j <= 26; j++) {
      const v = fr(ts / 33 + shum(j))
      const q = shum(j + 88) * 6.28
      c.strokeStyle = g.nitro ? '#82eaff9c' : '#ffffff65'
      c.lineWidth = 1 + v
      c.beginPath()
      for (const delta of [v + 0.32, v + 0.38 + v * 0.12])
        c.lineTo(cx + Math.cos(q) * half * delta, yH + Math.sin(q) * h * 0.72 * delta)
      c.stroke()
    }
  }
  ten(c, X, y0, size * 72 * (1 - a * 0.28), size * 12)
  c.save()
  c.translate(X, Y - sinBache(g))
  c.rotate((g.cel - g.polosa) * 0.09)
  const truck = Math.min(h * 0.0024, size * (vhod ? 1.27 : 1.04)) * (1 + a * 0.09)
  c.scale(truck, truck)
  if (g.zashchita > 0 && !spokoyno && ts % 14 < 6) c.globalAlpha = 0.6
  gruzovik(c, g)
  c.restore()
  replika?.()
  c.restore()
}
function sinBache(g: Igra) {
  return skorost(g) > 10 ? Math.sin((g.km / KM_NA_EDINICU) * 1.9) * 0.75 : 0
}
