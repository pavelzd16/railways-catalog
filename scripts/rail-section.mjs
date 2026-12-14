// Геометрия сечения в мм. Начало координат в центре основания.
// Нормаль каждой прямой направлена из металла наружу.
const add = ([x, y], [u, v], k = 1) => [x + k * u, y + k * v]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1]
const unit = a => a.map(x => x / Math.hypot(...a))
const line = (x, y, d) => ({ n: unit([x, y]), d: d / Math.hypot(x, y) })
const offset = (l, r) => ({ n: l.n, d: l.d - r })
const contact = (o, l, r) => add(o, l.n, r)
const along = (o, p, r) => add(o, unit(add(p, o, -1)), r)

function circleLine(o, r, { n, d }, side) {
  const dist = d - dot(n, o)
  if (Math.abs(dist) > r) throw Error('Нет пересечения окружности с прямой')
  return add(add(o, n, dist), [-n[1], n[0]], side * Math.sqrt(r ** 2 - dist ** 2))
}

function corner(a, b, r) {
  const [x, y] = a.n
  const [u, v] = b.n
  const det = x * v - y * u
  const p = a.d - r
  const q = b.d - r
  const o = [(p * v - q * y) / det, (q * x - p * u) / det]
  return arc(o, contact(o, a, r), contact(o, b, r))
}

function arc(o, a, b) {
  const angle = p => Math.atan2(p[1] - o[1], p[0] - o[0])
  const t = angle(a)
  const delta = angle(b) - t
  const sweep = Math.atan2(Math.sin(delta), Math.cos(delta))
  const r = Math.hypot(...add(o, a, -1))
  const count = Math.max(4, Math.ceil(Math.abs(sweep) * Math.sqrt(r / .008)))
  return Array.from({ length: count + 1 }, (_, i) => {
    const theta = t + sweep * i / count
    return add(o, [Math.cos(theta), Math.sin(theta)], r)
  })
}

// Серия S. Правая половина от поверхности катания до середины основания.
// Дополнительные параметры сопряжений — по чертежам ArcelorMittal (с. 63, 64, 66, 10)
// и voestalpine (VI-1200, VI-1600). Радиусы на справочных схемах упрощены.
const shapes = {
  // Скругления, наклоны и центры верхней и нижней дуг шейки [радиус, высота].
  S20:  { crown: 200, lip: 3.5, slope: 1/4, toe: 4, bottom: 0 },
  S24:  { crown: 225, lip: 2, slope: 1/4, toe: 3, bottom: 2, upper: [578,47], lower: [578,47] },
  S30:  { crown: 305, lip: 1.6, slope: 1/4.33, toe: 1.6, bottom: 1.6, upper: [305,48.25], lower: [305,48.25] },
  S33:  { crown: 225, lip: 2, slope: 1/4, toe: 3, bottom: 2, upper: [100,77], lower: [160,47], edge: 9.5, outer: 1/13.67 },
  S41A: { crown: 400, lip: 2, slope: 1/3, toe: 3, bottom: 1.5, upper: [100,78.53], lower: [140,48.53], edge: 9.48, outer: 1/11.32 },
  S49:  { crown: 300, lip: 2, slope: 1/3, toe: 3, bottom: 1.5, upper: [80,82], lower: [120,52], edge: 10.5, outer: 1/7.81 },
}

export function sSection({ code, k, b, s, h, depth, foot, top, fillet }) {
  const { crown, lip, slope, toe, bottom, upper, lower, edge, outer } = shapes[code]
  const end = line(1, 0, b / 2)
  const side = line(1, 0, s / 2)
  // У 49E1 ширина 67 задана на 14 мм ниже верха, боковые грани имеют наклон.
  const tilt = code === 'S49' ? 1/17.2 : 0
  const flank = line(1, tilt, k / 2 + tilt * (h - 14))
  const under = line(code === 'S24' ? (depth - 23) / (k / 2) : slope, -1, depth - h)
  const shelf = line(slope, 1, foot)
  let center = [0, h - crown], radius = crown
  const points = [[0, h]]
  if (code === 'S49') {
    const x = 15.267 / 2
    const start = [x, center[1] + Math.sqrt(crown ** 2 - x ** 2)]
    points.push(...arc(center, points[0], start).slice(1))
    radius = 80
    center = along(start, center, radius)
  }
  const cap = circleLine(center, radius - top, offset(flank, top), 1)
  const joint = along(center, cap, radius)
  const rim = arc(cap, joint, contact(cap, flank, top))
  points.push(...arc(center, points.at(-1), joint).slice(1), ...rim.slice(1), ...corner(flank, under, lip))

  // Закругление R у головки/подошвы касается дуги шейки изнутри.
  function transition([r, y], face, direction) {
    const o = [s / 2 + r, y]
    const c = circleLine(o, r - fillet, offset(face, -fillet), direction)
    const touch = along(o, c, r)
    return [...arc(c, contact(c, face, -fillet), touch), ...arc(o, touch, [s / 2, y]).slice(1)]
  }
  const neck = upper ? transition(upper, under, -1) : corner(under, side, -fillet)
  const base = lower ? transition(lower, shelf, 1).reverse() : corner(side, shelf, -fillet)
  points.push(...neck, ...base)
  let shelfEnd = shelf
  if (code === 'S24') {
    points.push([32, 8.5])
    shelfEnd = line(1.5 / 13, 1, 7 + 45 * 1.5 / 13)
  } else if (outer) {
    shelfEnd = line(outer, 1, edge + outer * b / 2)
    points.push(...corner(shelf, shelfEnd, -40))
  }
  points.push(...corner(shelfEnd, end, toe))
  if (bottom) points.push(...corner(end, line(0, -1, 0), bottom))
  else points.push([b / 2, 0])
  points.push([0, 0])
  return points
}

export function section(p) {
  const { k, h, s, b, crown, top, upper, lower, f1 } = p
  const side = line(1, 0, s / 2)
  const end = line(1, 0, b / 2)
  const floor = line(0, -1, 0)
  const angle = p.series === 'A' ? (p.h2 - p.h3) * 2 / (k - s) : p.slope
  const depth = p.h2 + (p.series === 'A' ? s * angle / 2 : 0)
  const under = line(angle, -1, -(h - depth))
  const width = p.width ?? k
  const tilt = p.series === 'QU' ? .1 : (k - width) / 2 / (depth - angle * k / 2)
  const flank = line(1, tilt, width / 2 + tilt * h)
  const face = [[0, h]]
  if (crown) {
    const anchor = [0, h - crown]
    const center = circleLine(anchor, crown - top, offset(flank, top), 1)
    const joint = along(anchor, center, crown)
    face.push(...arc(anchor, face[0], joint), ...arc(center, joint, contact(center, flank, top)))
  } else face.push(...corner(line(0, 1, h), flank, top))

  let slope, outer
  if (p.series === 'A') {
    const m = 2 * (f1 - (p.f2 || p.f3)) / ((p.b2 || b) - s)
    slope = line(m, 1, f1 + m * s / 2)
    const n = 2 * (p.f2 - p.f3) / (b - p.b2)
    outer = p.b2 ? line(n, 1, p.f3 + n * b / 2) : slope
  } else outer = slope = line(p.slope, 1, f1)

  let head, neck, base, jointPoint, webPoint
  if (p.series === 'QU' || p.code === 'CR175') {
    // Касание боковой грани головки и окружности верхнего перехода.
    const x = s / 2 + upper
    const chord = p.series === 'QU' ? k / 2 + tilt * p.h2 : k / 2
    const drop = p.series === 'QU' ? p.h2 : depth - angle * chord
    const r = p.lip ?? top
    const z = h - drop - Math.sqrt(upper ** 2 - (x - chord) ** 2)
    const center = [x, z]
    const lip = circleLine(center, upper + r, offset(flank, r), 1)
    const joint = along(center, lip, upper)
    head = arc(lip, contact(lip, flank, r), joint)
    neck = arc(center, joint, [s / 2, z])
    base = corner(side, slope, -lower)
  } else {
    head = corner(flank, under, p.lip)
    if (p.web) {
      // Дуги переходов касаются вогнутой шейки изнутри.
      const o = [s / 2 + p.web, (h - p.h2 + f1) / 2]
      const a = circleLine(o, p.web - upper, offset(under, -upper), -1)
      const b = circleLine(o, p.web - lower, offset(slope, -lower), 1)
      const u = along(o, a, p.web)
      const v = along(o, b, p.web)
      const fillet = arc(a, contact(a, under, -upper), u)
      jointPoint = fillet[Math.floor(fillet.length / 2)]
      const web = arc(o, u, v)
      webPoint = web[Math.floor(web.length * .72)]
      neck = [...fillet, ...web]
      base = arc(b, v, contact(b, slope, -lower))
    } else {
      neck = corner(under, side, -upper)
      base = corner(side, slope, -lower)
    }
  }
  const toe = corner(outer, end, p.toe)
  const bottom = corner(end, floor, p.bottom)
  const points = [...face, ...head, ...neck, ...base]
  if (p.b2) points.push([p.b2 / 2, p.f2])
  points.push(...toe, ...bottom, [0, 0])
  if (!points.flat().every(Number.isFinite)) throw Error('Ошибка контура ' + p.code)
  const mid = part => part[Math.floor(part.length / 2)]
  return { points, webPoint, neck: jointPoint ?? mid(neck), toe: mid(toe), base: mid(base), top: face.at(-4), head: mid(head),
    webY: p.web ? (h - p.h2 + f1) / 2 : (neck.at(-1)[1] + base[0][1]) / 2 }
}
