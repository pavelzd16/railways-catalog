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

// S и UIC. Правая половина от поверхности катания до середины основания.
// Выноски привязываются к тем же дугам, по которым построены SVG и 3D.
export function sSection(p, marks = {}) {
  const { code, k, b, s, h, depth, foot, top, fillet, crown, lip, toe, bottom, upper, lower, edge } = p
  const slope = 1 / p.slope
  const mid = part => part[Math.floor(part.length / 2)]
  const end = line(1, 0, b / 2)
  const side = line(1, 0, s / 2)
  // У 49E1 и 54E1 ширина задана на определённом уровне наклонной грани.
  const tilt = p.tilt ? 1/p.tilt : 0
  const flank = line(1, tilt, k / 2 + tilt * (h - (p.topDepth ?? 0)))
  const under = line(code === 'S24' ? (depth - p.sideDepth) / (k / 2) : slope, -1, depth - h)
  const shelf = line(slope, 1, foot)
  let center = [0, h - crown], radius = crown
  const points = [[0, h]]
  if (p.shoulder) {
    const x = p.chord / 2
    const start = [x, center[1] + Math.sqrt(crown ** 2 - x ** 2)]
    points.push(...arc(center, points[0], start).slice(1))
    marks.crown = mid(points)
    radius = p.shoulder
    center = along(start, center, radius)
  }
  const cap = circleLine(center, radius - top, offset(flank, top), 1)
  const joint = along(center, cap, radius)
  const rim = arc(cap, joint, contact(cap, flank, top))
  const face = arc(center, points.at(-1), joint)
  const cornerLip = corner(flank, under, lip)
  marks[p.shoulder ? 'shoulder' : 'crown'] = mid(face)
  marks.joint = joint
  marks.rim = mid(rim)
  marks.lip = mid(cornerLip)
  points.push(...face.slice(1), ...rim.slice(1), ...cornerLip)

  // Закругление R у головки/подошвы касается дуги шейки изнутри.
  function transition([r, y], face, direction, rounding) {
    const o = [s / 2 + r, y]
    const c = circleLine(o, r - rounding, offset(face, -rounding), direction)
    const touch = along(o, c, r)
    const blend = arc(c, contact(c, face, -rounding), touch)
    const web = arc(o, touch, [s / 2, y])
    marks[direction < 0 ? 'neck' : 'base'] = mid(blend)
    marks[direction < 0 ? 'upper' : 'lower'] = mid(web)
    return [...blend, ...web.slice(1)]
  }
  // 54E1. Две последовательно сопряжённые дуги R8 и R22 перед R508.
  function doubleTransition([r, y], [second, rise]) {
    const o = [s / 2 + r, y]
    const c2 = [o[0] - Math.sqrt((r - second) ** 2 - rise ** 2), y + rise]
    const c1 = circleLine(c2, second - fillet, offset(under, -fillet), -1)
    const a = along(c2, c1, second)
    const b = along(o, c2, r)
    const small = arc(c1, contact(c1, under, -fillet), a)
    const large = arc(c2, a, b)
    const web = arc(o, b, [s / 2, y])
    marks.neck = mid(small)
    marks.secondary = mid(large)
    marks.upper = mid(web)
    return [...small, ...large.slice(1), ...web.slice(1)]
  }
  const neck = p.secondary ? doubleTransition(upper, p.secondary)
    : upper ? transition(upper, under, -1, fillet) : corner(under, side, -fillet)
  const baseRadius = p.baseRadius ?? fillet
  const base = lower ? transition(lower, shelf, 1, baseRadius).reverse() : corner(side, shelf, -baseRadius)
  if (!upper) marks.neck = mid(neck)
  if (!lower) marks.base = mid(base)
  const halfway = (a,b) => add(a, add(b,a,-1), .5)
  marks.under = halfway(cornerLip.at(-1),neck[0])
  points.push(...neck, ...base)
  const shelfIndex = points.length
  let shelfEnd = shelf
  if (code === 'S24') {
    points.push([32, 8.5])
    shelfEnd = line(1.5 / 13, 1, 7 + 45 * 1.5 / 13)
  } else if (p.outer) {
    const outer = 1 / p.outer
    shelfEnd = line(outer, 1, edge + outer * b / 2)
    const blend = corner(shelf, shelfEnd, -(p.blend ?? 40))
    marks.blend = mid(blend)
    points.push(...blend)
  }
  const tip = corner(shelfEnd, end, toe)
  marks.slope = halfway(base.at(-1), points[shelfIndex] ?? tip[0])
  marks.outer = halfway(points.at(-1),tip[0])
  marks.toe = mid(tip)
  points.push(...tip)
  if (bottom) {
    const heel = corner(end, line(0, -1, 0), bottom)
    marks.bottom = mid(heel)
    points.push(...heel)
  } else points.push([b / 2, 0])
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
