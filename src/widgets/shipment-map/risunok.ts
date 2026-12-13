import { HZ, KOFE, SCHIT_KOFE, schitKofe, type Igra, type Vid } from './model/igra.ts'

type C = CanvasRenderingContext2D
type Ton = string | CanvasGradient

export function poligon(c: C, color: Ton, ...xy: number[]) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1])
  c.closePath()
  c.fill()
}

export function krug(c: C, color: Ton, x: number, y: number, r: number) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

function blok(c: C, color: Ton, x: number, y: number, w: number, h: number, r = 0) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}

export function pereliv(c: C, y: number, h: number, ...colors: string[]) {
  const gradient = c.createLinearGradient(0, y, 0, y + h)
  colors.forEach((v, i) => gradient.addColorStop(i / (colors.length - 1), v))
  return gradient
}

export function ten(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = 'rgba(4,11,26,.42)'
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fill()
}

// Вид сзади. Платформа, торцы рельсов, кабина и крепления нарисованы в одной системе координат.
export function gruzovik(c: C, g: Igra) {
  const poly = (color: string, ...p: number[]) => poligon(c, color, ...p)
  const d = '#101b2c'
  if (g.krylya) {
    for (const dir of [-1, 1]) {
      c.save()
      c.scale(dir, 1)
      c.rotate(Math.sin(g.kadr / 10) * 0.09)
      c.shadowColor = '#69dfff'
      c.shadowBlur = 14
      for (let j = 0; j < 4; j++) {
        const h = j * 16
        poly(
          j % 2 ? '#9aefff' : '#fff',
          38,
          -45 + h / 3,
          140 - h,
          -108 + h * 1.35,
          111 - h,
          -70 + h * 1.2,
          46,
          -25 + h / 4,
        )
      }
      c.restore()
    }
  }
  for (const s of [-1, 1]) {
    const x = 43 * s
    blok(c, d, x - 12, -32, 24, 33, 5)
    blok(c, '#374055', x - 11, -29, 2.5, 26, 1)
    blok(c, '#374055', x + 8, -29, 2.5, 26, 1)
    blok(c, d, x - 18, -77, 36, 6, 2)
    blok(c, '#142131', s * 59 - 5, -89, 10, 19, 3)
    blok(c, '#96ccdf', s * 59 - 4, -88, 7, 9, 2)
    if (g.nitro || g.gaz) {
      const t = 19 + Math.sin(g.kadr * 1.8) * 7 + (g.nitro ? 26 : 0)
      poly(g.nitro ? '#18e7ff' : '#ff660a', x - 10, -9, x + 9, -9, x, t)
      poly('#fffcb5', x - 5, -10, x + 6, -10, x, t * 0.62)
    }
  }
  blok(c, d, -45, -113, 90, 77, 9)
  blok(c, pereliv(c, -112, 60, '#ffb940', '#ff6f1c', '#c23a0a'), -43, -111, 86, 66, 8)
  blok(c, '#ffe898', -37, -109, 74, 3, 2)
  blok(c, '#913515', -43, -99, 86, 3)
  for (const x of [-35, -17, 0, 17, 35]) blok(c, '#fff4a8', x - 3, -103, 6, 3, 1)
  blok(c, d, -34, -94, 68, 31, 3)
  for (let i = 0; i < 5; i++) blok(c, '#384b5a', -30, -91 + i * 5, 60, 2, 1)
  poly('#171f2a', -45, -76, 45, -76, 60, -34, 59, -23, -59, -23, -60, -34)
  for (let i = -3; i <= 3; i++) {
    const x = i * 14
    poly('#657284', x * 0.69 - 4, -81, x * 0.69 + 5, -81, x + 6, -46, x - 6, -46)
    poly('#c4d8df', x * 0.69 - 5, -82, x * 0.69 + 3, -82, x + 4, -47, x - 6, -47)
    poly('#fff3ca', x * 0.69 - 5, -82, x * 0.69 - 3, -82, x - 4, -47, x - 6, -47)
    blok(c, '#152030', x - 6, -48, 13, 5)
    blok(c, '#263444', x - 2, -44, 5, 9)
    blok(c, '#8291a2', x - 6, -37, 13, 3)
    blok(c, '#b2c4cd', x - 5, -47, 10, 2)
  }
  for (const y of [-73, -58]) {
    const x = 48 + (y + 73) * 0.22
    blok(c, '#ff6a0d', -x, y, x * 2, 4, 1)
    blok(c, '#ffc347', -x, y, 2 * x, 1)
  }
  blok(c, '#182230', -60, -35, 120, 28, 3)
  blok(c, '#ff8026', -59, -35, 118, 5)
  blok(c, '#c1d3d9', -59, -12, 118, 4, 1)
  for (const x of [-47, 47]) {
    c.save()
    const stop = g.tormoz || g.udar || (g.probka && g.probka.skorost === 0)
    c.shadowBlur = stop ? 24 : 7
    c.shadowColor = '#ff2114'
    blok(c, stop ? '#fff' : '#ef251a', x - 10, -26, 20, 10, 2)
    blok(c, stop ? '#ff3d06' : '#ffb373', x - 8, -25, 16, 3, 1)
    c.restore()
  }
  c.textAlign = 'center'
  c.font = 'italic 900 11.6px Arial'
  c.fillStyle = '#ff8a32'
  c.fillText('#Про', -16, -17, 30)
  c.fillStyle = 'white'
  c.fillText('Рельс', 16, -17, 34)
  const pole = schitKofe(g)
  if (g.schit || pole) {
    c.save()
    if (pole) {
      c.shadowColor = '#18e8ff'
      c.shadowBlur = 12
      c.strokeStyle = '#69edff'
      c.lineWidth = 5
      c.beginPath()
      c.arc(0, -52, 86, -Math.PI / 2, Math.PI * ((2 * pole) / (SCHIT_KOFE * HZ) - 0.5))
      c.stroke()
    }
    c.strokeStyle = pole ? '#d9ffff' : '#7bf4ff'
    c.lineWidth = pole ? 3.5 : 2.5
    c.beginPath()
    c.ellipse(0, -52, 76, 78, 0, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = '#5de7ff2b'
    c.fill()
    c.restore()
  }
}

export const bonusInfo = {
  kofe: ['#b86835', 'Кофе', `Скорость ×2 на ${KOFE} с, щит на ${SCHIT_KOFE} с`],
  moneta: ['#ffb524', 'Монеты', 'Больше очков за серию'],
  krylya: ['#38c8ed', 'Крылья', '5 секунд над дорогой'],
  nitro: ['#fa6621', 'Турбо', 'Мощный разгон'],
  schit: ['#407fff', 'Щит', 'Защита от удара'],
  magnit: ['#994dec', 'Магнит', 'Монеты со всех полос'],
  remont: ['#23c891', 'Ремонт', 'Вернёт одну жизнь'],
} as const

// Обочина трассы. Ориентир виден и без текста над дорогой.
export function post(c: C, tip: number) {
  const dark = '#13253c',
    white = '#fdf7df'
  ten(c, 0, 0, 60, 10)
  if (tip === 0) {
    // Инспектор в светоотражающем жилете.
    for (const x of [-15, 4]) {
      blok(c, dark, x, -45, 12, 44, 4)
      blok(c, '#09131d', x - 4, -9, 16, 10, 3)
    }
    blok(c, '#21508a', -24, -85, 50, 45, 9)
    blok(c, '#d4f743', -19, -86, 38, 43, 5)
    blok(c, white, -19, -59, 38, 6)
    blok(c, white, -19, -71, 38, 4)
    poligon(c, dark, -11, -87, 0, -66, 12, -87)
    krug(c, '#ffb881', 0, -99, 16)
    blok(c, dark, -17, -103, 34, 6, 2)
    blok(c, '#244674', -23, -121, 46, 16, 5)
    blok(c, white, -21, -113, 42, 4)
    blok(c, dark, -21, -108, 38, 5, 3)
    krug(c, '#ffcc42', -2, -112, 5)
    poligon(c, '#21508a', -18, -83, -48, -74, -46, -62, -16, -69)
    blok(c, white, -51, -102, 6, 40, 2)
    krug(c, white, -48, -103, 17)
    krug(c, '#e84435', -48, -103, 12)
    krug(c, '#ffbd91', -47, -70, 7)
    return
  }
  const color = tip === 1 ? '#207bde' : '#f36428'
  blok(c, dark, -68, -92, 136, 92, 4)
  blok(c, '#b3c5cd', -61, -67, 122, 67)
  blok(c, '#415468', -51, -60, 102, 60)
  for (let i = 1; i <= 5; i++) blok(c, '#7896a8', -51, -60 + 5 * i, 102, 2)
  blok(c, dark, -51, -32, 102, 32)
  blok(c, color, -74, -103, 148, 34, 4)
  blok(c, white, -74, -72, 148, 4)
  c.fillStyle = white
  c.font = '900 22px Arial'
  c.textAlign = 'center'
  c.fillText(tip === 1 ? 'СЕРВИС' : 'ШИНКА', 0, -79)
  if (tip === 1) {
    blok(c, '#ffb225', -34, -37, 68, 31, 9)
    blok(c, '#16364c', -28, -33, 56, 13, 4)
    blok(c, '#ff8b25', -40, -22, 80, 18, 4)
    for (const x of [-30, 30]) {
      krug(c, white, x, -14, 5)
      blok(c, dark, x - 6, -6, 12, 7, 2)
    }
  } else {
    for (let i = 0; i < 3; i++) {
      blok(c, '#172335', -45, -16 - i * 15, 60, 16, 5)
      blok(c, '#42556b', -42, -15 - i * 15, 54, 3, 2)
    }
    for (const [r, col] of [
      [27, '#0e1b2b'],
      [17, '#dadfe2'],
      [12, '#637784'],
      [5, white],
    ] as const)
      krug(c, col, 22, -26, r)
  }
}

function stopOgni(c: C) {
  c.save()
  c.shadowBlur = 14
  c.shadowColor = '#ff2500'
  for (const x of [-40, 23]) {
    blok(c, '#ff1205', x, -24, 17, 10, 2)
    blok(c, '#fff3ae', x + 2, -22, 13, 5, 1)
  }
  blok(c, '#ff2812', -13, -32, 26, 4, 2)
  c.restore()
}

export function kupe(c: C, stop: boolean, povorot: number) {
  ten(c, 0, 0, 53, 9)
  for (const x of [-42, 26]) blok(c, '#101725', x, -23, 16, 24, 4)
  poligon(c, '#101b2c', -48, -9, -49, -32, -40, -43, -30, -64, 30, -64, 40, -43, 49, -32, 48, -9)
  poligon(c, '#ffbb15', -45, -12, -46, -31, -37, -42, -28, -61, 28, -61, 37, -42, 46, -31, 45, -12)
  poligon(c, '#18253a', -35, -39, -26, -57, 26, -57, 35, -39)
  poligon(c, '#547a94', -31, -41, -24, -55, 13, -55, -6, -41)
  for (const x of [-9, 2]) {
    blok(c, '#222d3a', x, -61, 7, 4)
    blok(c, '#222d3a', x, -39, 7, 12)
  }
  blok(c, '#fff79b', -40, -38, 80, 2)
  blok(c, '#192338', -46, -28, 92, 16, 4)
  blok(c, '#fff5cb', -12, -24, 24, 9, 1)
  for (const x of [-40, 23]) blok(c, '#ee3428', x, -24, 17, 8, 2)
  for (const x of [-33, 24]) blok(c, '#acbbc9', x, -11, 9, 4, 2)
  if (stop) stopOgni(c)
  if (povorot) {
    c.shadowColor = '#ffa712'
    c.shadowBlur = 12
    blok(c, '#ffed7a', povorot < 0 ? -45 : 37, -25, 8, 10, 2)
  }
}

export function predmet(c: C, v: Vid, t: number, stop = false, cvet?: string) {
  const d = '#142236'
  if (v === 'avto' || v === 'furgon') {
    const van = v === 'furgon'
    const h = van ? 91 : 58
    const cv = cvet ?? (van ? '#f7e3bd' : '#e93632')
    blok(c, d, -39, -17, 18, 18, 3)
    blok(c, d, 21, -17, 18, 18, 3)
    blok(c, d, -44, -h, 88, h - 7, 8)
    blok(c, cv, -42, -h + 2, 84, h - 12, 7)
    if (van) {
      blok(c, '#aeab9f', -1, -h + 2, 2, h - 15)
      for (const x of [-30, -6, 6, 30]) blok(c, '#62768a', x - 1, -h + 7, 2, 48)
      for (let i = 0; i < 7; i++)
        poligon(c, '#ed662f', -40 + i * 11, -29, -34 + i * 11, -29, -30 + i * 11, -36, -36 + i * 11, -36)
    } else {
      poligon(c, '#132943', -31, -52, 31, -52, 39, -30, -39, -30)
      poligon(c, '#57758e', -30, -51, 12, -51, -7, -37, -34, -37)
    }
    blok(c, '#283042', -41, -24, 82, 12)
    blok(c, '#f8f2cd', -11, -22, 22, 8)
    for (const x of [-39, 24]) blok(c, '#ff5036', x, -22, 15, 7, 1)
    if (stop) stopOgni(c)
    return
  }
  if (v === 'barier') {
    for (const x of [-42, 34]) {
      blok(c, d, x, -51, 8, 51, 2)
      blok(c, d, x - 7, -5, 22, 5, 2)
      krug(c, '#ff7432', x + 4, -53, 7)
      krug(c, '#fff7c6', x + 4, -53, 4 + Math.sin(t / 4))
    }
    blok(c, '#fff5d5', -49, -45, 98, 28, 3)
    for (let i = 0; i < 4; i++)
      poligon(c, '#e64220', -48 + 22 * i, -17, -37 + 22 * i, -17, -20 + 22 * i, -45, -31 + 22 * i, -45)
    return
  }
  if (v === 'konusy') {
    for (const x of [-30, 30, 0]) {
      const y = x ? -10 : 0
      blok(c, d, x - 16, y - 5, 32, 6, 2)
      poligon(c, '#ff6717', x - 13, y - 5, x - 3, y - 45, x + 3, y - 45, x + 13, y - 5)
      poligon(c, '#fffae8', x - 10, y - 18, x - 7, y - 28, x + 7, y - 28, x + 10, y - 18)
    }
    return
  }
  if (v === 'maslo') {
    for (const [x, y, r] of [
      [-20, -4, 30],
      [10, -12, 35],
      [35, 0, 18],
    ]) {
      c.beginPath()
      c.ellipse(x, y, r, 12, 0, 0, Math.PI * 2)
      c.fillStyle = '#0c1522'
      c.fill()
    }
    poligon(c, '#b375fc', -34, -12, -12, -13, 4, -3, 26, -9, 4, 2)
    return
  }
  c.translate(0, -40 + Math.sin(t * 0.09) * 3)
  const color = bonusInfo[v][0]
  c.shadowBlur = 14
  c.shadowColor = color
  krug(c, color, 0, 0, 28)
  c.shadowBlur = 0
  krug(c, v === 'moneta' ? '#ffed86' : '#fff', 0, 0, 24)
  krug(c, color, 0, 0, 21)
  if (v === 'moneta') {
    const a: number[] = []
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 7 : 16
      a.push(Math.sin((i * Math.PI) / 5) * r, -Math.cos((i * Math.PI) / 5) * r)
    }
    poligon(c, '#fff9c9', ...a)
  }
  if (v === 'kofe') {
    krug(c, 'white', 9, 1, 7)
    krug(c, '#b86835', 9, 1, 4)
    blok(c, 'white', -12, -5, 20, 16, 5)
    blok(c, '#fff2c7', -12, 12, 24, 2, 1)
    for (const x of [-7, -1, 5]) poligon(c, 'white', x, -7, x - 2, -12, x, -17, x + 1, -12, x + 2, -7)
  }
  if (v === 'krylya')
    for (const s of [-1, 1]) poligon(c, 'white', 0, 12, 0, -2, s * 19, -10, s * 13, 1, s * 6, 2, s * 10, 5)
  if (v === 'schit') poligon(c, 'white', 0, -15, 13, -10, 11, 6, 0, 16, -11, 6, -13, -10)
  if (v === 'nitro') poligon(c, 'white', 4, -17, -12, 2, -1, 2, -5, 17, 13, -4, 2, -4)
  if (v === 'magnit') {
    c.strokeStyle = '#fff'
    c.lineWidth = 7
    c.beginPath()
    c.moveTo(-10, -11)
    c.lineTo(-10, 2)
    c.arc(0, 2, 10, Math.PI, 0, true)
    c.lineTo(10, -11)
    c.stroke()
  }
  if (v === 'remont') {
    blok(c, 'white', -14, -4, 28, 8)
    blok(c, 'white', -4, -14, 8, 28)
  }
}
