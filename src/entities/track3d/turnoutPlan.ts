import type { Project } from './turnoutProjects.ts'

export type Line = (x: number) => number
type Shape = { width?: Line; shift?: Line; part?: 'blade' | 'guard' | 'nose' | 'wing' | 'stub' }
export type Rail = Shape & { start: number; end: number; z: Line }
export type Rod = { x: number; low: number; high: number; travel: number }
export type Path = { start: number; end: number; z: Line; state: number }
export type Plan = {
  rails: Rail[]
  rods: Rod[]
  paths: Path[]
  toe: number
  frog: number
  head: number
  height: number
  foot: number
  web: number
}

const profiles = {
  24: [.107, .092, .051, .0105],
  33: [.128, .110, .060, .012],
  50: [.152, .132, .072, .016],
  65: [.180, .150, .075, .018],
}

export const clamp = (v: number) => Math.min(1, Math.max(0, v))
const offset = (line: Line, dz: number): Line => x => line(x) + dz

// Нос сердечника и отгиб усовиков привязаны к пересечению нитей.
// Длина зоны сужения зависит от угла, поэтому у 1/11 она больше, чем у 1/5.
// travelSign задаёт направление хода по Z, 0 — неподвижный сердечник.
function crossing(plan: Plan, a: Line, b: Line, start: number, end: number, direction = 1, travelSign = 0) {
  let lo = start, hi = end
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2
    if ((a(mid) - b(mid)) * (a(start) - b(start)) > 0) lo = mid
    else hi = mid
  }
  const center = (lo + hi) / 2
  const head = plan.head
  const span = Math.min(center - start, end - center,
    4.5 * head / Math.abs(a(center + 1) - b(center + 1)))
  const middle: Line = x => (a(x) + b(x)) / 2
  const gap: Line = x => Math.abs(a(x) - b(x)) / 2
  for (const z of [a, b]) {
    const sign = Math.sign(z(center + direction * span) - middle(center + direction * span))
    const left = center - direction * span
    const right = center + direction * span
    const wing = center + direction * span * .38
    const tip = center + direction * span * .034
    const entry = direction === 1 ? start : end
    const exit = direction === 1 ? end : start
    const add = (from: number, to: number, line: Line, options: Shape = {}) => {
      if (Math.abs(to - from) > .001) plan.rails.push({ start: Math.min(from, to), end: Math.max(from, to), z: line, ...options })
    }
    add(entry, left, z)
    add(left, wing, x => {
      const t = direction * (x - center) / span
      const clearance = head * ((travelSign ? 1.31 : 1.03) + Math.max(0, t) * 3.92)
      return middle(x) - sign * Math.max(gap(x), clearance)
    }, { part: 'wing', width: x => .66 + .34 * clamp(gap(x) / head - .9) })
    if (travelSign) {
      // Обе половины сердечника перемещаются как единая деталь.
      const bend: Line = x => travelSign * Math.max(0, 1 - (x - tip) / (right - tip)) ** 2 * head * .56
      add(tip, right, x => z(x) - bend(x), {
        part: 'nose', width: x => Math.min(1, gap(x) * 1.94 / plan.foot), shift: x => bend(x) * 2,
      })
    } else add(tip, right, z, { part: 'nose', width: x => Math.min(1, gap(x) * 1.94 / plan.foot) })
    add(right, exit, z)
  }
  return center
}

function guard(plan: Plan, line: Line, side: number, center: number, span: number) {
  plan.rails.push({
    start: center - span, end: center + span, part: 'guard', width: () => .77,
    z: x => line(x) + side * plan.head * (1.84 + .92 * clamp((Math.abs(x - center) / span - .73) / .27)),
  })
}

export const pitchFor = (p: Project) => p.length / Math.round(p.length / (p.gauge < 1 ? .435 : .55))

function point(plan: Plan, p: Project, toe: number, heel: number, stock: Line, axis: Line,
               side: number, opens: boolean, travel = p.gauge < 1 ? .098 : .154) {
  const flex = p.blade > 9
  const t = (x: number) => clamp((x - toe) / (heel - toe))
  const width: Line = x => .08 + .92 * clamp(t(x) * 2.45)
  const move: Line = x => (1 - t(x)) * (flex ? 1 - t(x) : 1) * side * travel
  const closed: Line = x => stock(x) + side * Math.max(Math.abs(stock(x) - axis(x)),
    plan.foot * width(x) / 2 + plan.head / 2 + (plan.foot - plan.head) / 2 * clamp((width(x) - .08) * 1.5))
  const rail: Rail = {
    start: Math.min(toe, heel), end: Math.max(toe, heel), part: 'blade', width,
    z: x => closed(x) + (opens ? 0 : move(x)),
    shift: x => opens ? move(x) : -move(x),
  }
  plan.rails.push(rail)
  return rail
}

function linkage(plan: Plan, p: Project, toe: number, dir: number, a: Rail, b?: Rail) {
  const pitch = pitchFor(p)
  const x = Math.round((toe + dir * pitch * .54) / pitch) * pitch
  const z = a.z(x)
  const other = b ? b.z(x) : z - p.gauge * 1.24
  plan.rods.push({ x, low: Math.min(z, other), high: Math.max(z, other), travel: a.shift!(x) })
}

function trap(plan: Plan, p: Project) {
  const { toe, rails } = plan
  const half = (p.gauge + plan.head) / 2
  const high = () => half
  const heel = Math.min(p.length, toe + p.blade)
  const axis: Line = x => half - .29 * (x - toe) / (heel - toe)
  for (const z of [() => -half, high]) rails.push({ start: 0, end: p.length, z })
  const pitch = pitchFor(p)
  const rod = Math.round(toe / pitch + .54) * pitch
  const blade = point(plan, p, toe, heel, high, axis, -1, false, .154 * (heel - toe) / (heel - rod))
  linkage(plan, p, toe, 1, blade)
  plan.paths.push({ start: 0, end: p.length, z: () => 0, state: 0 },
    { start: 0, end: heel, z: x => Math.min(0, axis(x) - half), state: 1 })
}

function ordinary(plan: Plan, p: Project) {
  const { length, mark, layout, gauge } = p
  const { head, toe, rails } = plan
  const half = (gauge + head) / 2
  const symmetrical = layout === 'symmetric'
  const slope = symmetrical ? 2 * Math.tan(Math.atan(1 / mark) / 2) : 1 / mark
  const ramp = Math.min((length - toe) * .79, (length - toe - 2 * half / slope - length * .116) * 2.4)
  // Переход на прямую под углом крестовины без излома касательной.
  const distance: Line = x => {
    const d = Math.max(x - toe, 0)
    const u = Math.min(ramp, d)
    return slope * (d - .8 * u * (1 - .5 * u / ramp))
  }
  const main: Line = x => symmetrical ? -distance(x) / 2 : layout === 'curved' ? x * x / 1200 : 0
  const branch: Line = x => main(x) + distance(x)
  const low = offset(main, -half)
  const high = offset(branch, half)
  const stub = layout === 'stub'
  const lower = offset(branch, -half)
  const upper = offset(main, half)
  const heel = toe + p.blade
  if (stub) {
    // Здесь совмещаются торцы полнопрофильных нитей с входной колеёй.
    // Две пары сдвигаются вместе, сохраняя расстояние между нитями.
    const pairs: Rail[] = []
    const travel = .21
    for (const stock of [low, high]) {
      rails.push({ start: 0, end: toe - .008, z: stock }, { start: heel, end: length, z: stock })
    }
    for (const line of [low, high, lower, upper]) {
      const diverging = line === lower || line === high
      const t = (x: number) => (x - toe) / (heel - toe)
      const z: Line = x => (line === low || line === lower ? -half : half)
        + (diverging ? travel * (1 - t(x)) + t(x) * distance(heel) : 0)
      pairs.push({ start: toe, end: heel, z, shift: x => -travel * (1 - t(x)), part: 'stub' })
    }
    rails.push(...pairs)
    linkage(plan, p, toe, 1, pairs[0], pairs[1])
  } else {
    rails.push({ start: 0, end: length, z: low }, { start: 0, end: length, z: high })
    const a = point(plan, p, toe, heel, low, lower, 1, false)
    const b = point(plan, p, toe, heel, high, upper, -1, true)
    linkage(plan, p, toe, 1, a, b)
  }
  plan.paths.push({ start: 0, end: length, z: main, state: 0 }, { start: 0, end: length, z: branch, state: 1 })
  plan.frog = crossing(plan, lower, upper, heel, length, 1, p.code === '2726.00.000' ? 1 : 0)
  const span = Math.min(.09 * length, (length - plan.frog) * .94)
  guard(plan, low, 1, plan.frog, span)
  guard(plan, high, -1, plan.frog, span)
  if (p.code.startsWith('ВСП07')) guard(plan, low, 1, toe * .46, toe * .35)
}

// Две острые крестовины по концам ромба, две тупые у его короткой диагонали.
function diamond(plan: Plan, p: Project, start: number, slope: number) {
  const { length } = p
  const { head, rails } = plan
  const half = (p.gauge + head) / 2
  const mid = length / 2
  const slip = p.layout === 'slip'
  const reach = slip ? Math.min(mid * .72, 10.1) : half / slope * .52
  const left = mid - reach
  const right = mid + reach
  const bow: Line = x => slope * (.68 * reach + .32 * (x - mid) ** 2 / reach)
  for (const dir of [-1, 1]) {
    const low = dir < 0 ? start : right
    const high = dir < 0 ? left : length - start
    const from = (x: number) => dir * (x - mid) * slope
    const frog = crossing(plan, x => half - from(x), x => from(x) - half, low, high, dir)
    if (dir < 0) plan.frog = frog
    const span = Math.min(1.95, (high - low) * .31)
    for (const side of [-1, 1]) {
      const z: Line = x => side * (half + from(x))
      rails.push({ start: low, end: high, z })
      if (start === 0) guard(plan, z, -side, frog, span)
    }
  }

  for (const side of [-1, 1]) {
    // Тупой узел со сквозным желобом по обе стороны носика.
    const delta: Line = x => slope * Math.abs(x - mid)
    const outer: Line = x => side * (half + Math.max(.94 * head, delta(x)))
    const inner: Line = x => side * (half - Math.max(.94 * head, delta(x)))
    const span = slip ? reach - p.blade : reach
    const a = mid - span, b = mid + span
    rails.push({ start: a, end: b, z: inner, part: 'wing', width: () => .84 })
    rails.push({ start: a, end: b, z: outer, part: 'wing', width: () => .84 })
    if (!slip) {
      guard(plan, inner, -side, mid, span * .74)
      continue
    }
    const stock: Line = x => side * (half + bow(x))
    const bypass: Line = x => side * (bow(x) - half)
    rails.push({ start: left, end: right, z: stock }, { start: a, end: b, z: bypass })
    for (const dir of [-1, 1]) {
      const toe = mid + dir * reach, heel = mid + dir * span
      const blade = point(plan, p, toe, heel, stock, outer, -side, true)
      const other = point(plan, p, toe, heel, x => -inner(x), bypass, side, false)
      linkage(plan, p, toe - (side > 0 ? pitchFor(p) * dir : 0), -dir, blade, other)
      rails.push({ start: Math.min(toe, heel), end: Math.max(toe, heel), z: inner })
    }
  }
  plan.toe = left
  if (slip) {
    plan.paths.push({ start, end: length, z: x => (x - mid) * slope, state: 0 },
      { start, end: length, z: x => x >= left && x <= right ? -bow(x) : -Math.abs(x - mid) * slope, state: 1 })
  }
}

// Из двух или четырёх стрелочных частей собирается съезд. Разрыв между
// половинами перекрёстного съезда точно заполняет центральный ромб.
function crossover(plan: Plan, p: Project) {
  const scissors = p.layout === 'scissors'
  const { length, mark, blade } = p
  const { rails, head, toe } = plan
  const mid = length / 2
  const spacing = scissors ? 5.3 : 4.232
  const half = (p.gauge + head) / 2
  const end = scissors ? mid - half * mark - .8 : mid
  const heel = toe + blade
  const ramp = (mid - mark * spacing / 2 - toe) * (scissors ? 2.1 : 2.4)
  const curve = (x: number) => {
    const d = Math.max(x - toe, 0)
    const u = Math.min(d, ramp)
    return (d - (scissors ? 2 / 2.1 : 5 / 6) * u * (1 - .5 * u / ramp)) / mark
  }
  for (const side of [-1, 1]) {
    const base = side * spacing / 2
    const low = () => base + side * half
    const high = () => base - side * half
    const diagonal: Line = x => base - side * curve(x)
    for (const reverse of [false, true]) {
      const active = reverse === (side === 1)
      if (!active && !scissors) {
        for (const z of [low, high]) rails.push({ start: reverse ? mid : 0, end: reverse ? length : mid, z })
        continue
      }
      const part: Plan = { ...plan, rails: [], rods: [] }
      part.rails.push({ start: 0, end: mid, z: low })
      const outer = offset(diagonal, -side * half)
      const inner = offset(diagonal, side * half)
      part.rails.push({ start: 0, end, z: outer })
      const one = point(part, p, toe, heel, low, inner, -side, false)
      const two = point(part, p, toe, heel, outer, high, side, true)
      linkage(part, p, toe, 1, one, two)
      const frog = crossing(part, high, inner, heel, end, 1, scissors ? 0 : -side)
      part.rails.push({ start: end, end: mid, z: high })
      guard(part, low, -side, frog, 1.85)
      guard(part, outer, side, frog, Math.min(1.45, end - frog - .05))
      if (active && !reverse) plan.frog = frog
      const mirror = (line: Line): Line => reverse ? x => line(length - x) : line
      for (const rail of part.rails) {
        rails.push({ ...rail, start: reverse ? length - rail.end : rail.start,
          end: reverse ? length - rail.start : rail.end, z: mirror(rail.z),
          width: rail.width && mirror(rail.width), shift: active && rail.shift ? mirror(rail.shift) : undefined })
      }
      for (const rod of part.rods) plan.rods.push({ ...rod, x: reverse ? length - rod.x : rod.x, travel: active ? rod.travel : 0 })
    }
  }
  if (scissors) {
    diamond(plan, p, end, 1 / mark)
    plan.toe = toe
  }
  plan.paths.push({ start: 0, end: length, z: () => -spacing / 2, state: 0 },
    { start: 0, end: length, z: x => x < mid ? curve(x) - spacing / 2 : spacing / 2 - curve(length - x), state: 1 })
}

export function makePlan(p: Project) {
  const [height, foot, head, web] = profiles[p.profile]
  const plan: Plan = {
    height, foot, head, web, toe: p.gauge < 1 ? .78 : p.layout === 'trap' && p.length < 8 ? 1.65 : 1.75, frog: 0,
    rails: [], paths: [], rods: [],
  }
  switch (p.layout) {
    case 'trap': trap(plan, p); break
    case 'diamond': diamond(plan, p, 0, 1 / p.mark); break
    case 'slip': diamond(plan, p, 0, Math.tan(Math.atan(1 / p.mark) / 2)); break
    case 'scissors':
    case 'crossover': crossover(plan, p); break
    default: ordinary(plan, p)
  }
  return plan
}
