import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const PI = Math.PI,
  TAU = PI * 2,
  ss = [-1, 1]
const gr = (parent, x = 0, y = 0, z = 0) => {
  const a = new T.Group()
  a.position.set(x, y, z)
  parent.add(a)
  return a
}
const clamp = (v, l, h) => Math.max(l, Math.min(v, h))
function material(col, metal = 0.6, rough = 0.39, tex = null) {
  return new T.MeshStandardMaterial({ color: col, metalness: metal, roughness: rough, map: tex })
}
let seed = 31412
const rand = () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function noise() {
  const s = 256,
    c = document.createElement('canvas')
  c.width = c.height = s
  const ctx = c.getContext('2d')
  const data = ctx.createImageData(s, s)
  for (let i = 0; i < data.data.length; i += 4) {
    const g = 195 + rand() * 55
    data.data.set([g, g, g, 255], i)
  }
  ctx.putImageData(data, 0, 0)
  for (let i = 0; i < 2200; i++) {
    const r = rand() ** 3 * 1.6
    ctx.fillStyle = rand() > 0.42 ? '#554f472c' : '#ffffff77'
    ctx.beginPath()
    ctx.arc(s * rand(), s * rand(), r, 0, TAU)
    ctx.fill()
  }
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  return map
}
const aggregate = noise()
const M = {
  red: material(0x9f3828, 0.52, 0.45),
  ivory: material(0xd6c6a9, 0.19, 0.52),
  steel: material(0x78838c, 0.74, 0.36),
  edge: material(0xd0d5da, 0.74, 0.24),
  metal: material(0xa6b1bb, 0.74, 0.33),
  plate: material(0x5d686f, 0.65, 0.42),
  clip: material(0x6f7a82, 0.69, 0.36),
  cut: material(0xb9c4ca, 0.65, 0.38),
  black: material(0x22282d, 0.13, 0.61),
  rub: material(0x242a2d, 0.04, 0.69),
  rid: material(0x373f44, 0.11, 0.62),
  ins: material(0x344351, 0.15, 0.46),
  thread: material(0x838f97, 0.83, 0.31),
  tie: material(0xc9c4bb, 0.04, 0.93, aggregate),
  touch: material(0xf87523, 0.31, 0.4),
  touch2: material(0xff9a47, 0.36, 0.33),
  base: material(0x838384, 0.02, 1, aggregate),
  amber: material(0xab6438, 0.41, 0.58),
}
function mesh(parent, geo, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m)
  o.position.set(x, y, z)
  o.castShadow = true
  o.receiveShadow = true
  o.userData.original = m
  parent.add(o)
  return o
}
function box(g, m, x, y, z, w, h, d, r = 0) {
  return mesh(
    g,
    r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(w / 2, h / 2, d / 2, r)) : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  )
}
function cylinder(g, m, x, y, z, r, h, n = 36) {
  return mesh(g, new T.CylinderGeometry(r, r, h, n), m, x, y, z)
}
function contour(pts) {
  const s = new T.Shape()
  s.moveTo(...pts[0])
  for (const p of pts.slice(1)) s.lineTo(...p)
  s.closePath()
  return s
}
function round(x, y, w, h, r = 2) {
  const a = new T.Shape(),
    l = x - w / 2,
    b = y - h / 2,
    R = x + w / 2,
    t = y + h / 2
  a.moveTo(l + r, b)
  a.lineTo(R - r, b)
  a.quadraticCurveTo(R, b, R, b + r)
  a.lineTo(R, t - r)
  a.quadraticCurveTo(R, t, R - r, t)
  a.lineTo(l + r, t)
  a.quadraticCurveTo(l, t, l, t - r)
  a.lineTo(l, b + r)
  a.quadraticCurveTo(l, b, l + r, b)
  return a
}
function hole(s, x, y, r) {
  const p = new T.Path()
  p.absarc(x, y, r, 0, TAU, true)
  s.holes.push(p)
  return s
}
function extrude(g, m, shape, len, x, y, z, axis = 'z', bevel = 0) {
  const a = new T.ExtrudeGeometry(shape, {
    depth: len - 2 * bevel,
    curveSegments: 18,
    steps: 1,
    bevelEnabled: bevel > 0,
    bevelSegments: 2,
    bevelSize: bevel,
    bevelThickness: bevel,
  })
  a.translate(0, 0, bevel - len / 2)
  if (axis === 'y') a.rotateX(-PI / 2)
  if (axis === 'x') a.rotateY(-PI / 2)
  return mesh(g, a, m, x, y, z)
}
function helix(g, m, r, thick, y, h, loops, rect = false) {
  const verts = [],
    idx = [],
    steps = Math.ceil(loops * 24),
    w = thick * 0.5
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      a = t * loops * TAU
    const shape = rect
      ? [
          [-w, -w],
          [w, -w],
          [w, w],
          [-w, w],
        ]
      : [
          [-w, -w],
          [w, 0],
          [-w, w],
        ]
    const N = shape.length
    for (let j = 0; j < N; j++) {
      const [dr, dy] = shape[j]
      verts.push((r + dr) * Math.sin(a), y + t * h + dy, (r + dr) * Math.cos(a))
      if (i) {
        const v = i * N + j,
          u = i * N + ((j + 1) % N)
        idx.push(v - N, v, u, u, u - N, v - N)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(g, geo, m)
}
function nut(g, size = 22) {
  const R = size === 22 ? 20.78 : 23.67,
    H = size === 22 ? 22 : 30
  const p = Array.from({ length: 6 }, (_, i) => [
    Math.cos((i * PI) / 3 + 0.21) * R,
    Math.sin((i * PI) / 3 + 0.21) * R,
  ])
  extrude(g, M.metal, hole(contour(p), 0, 0, size * 0.51), H, 0, H / 2, 0, 'y', 1.18)
}
function coil(g, size = 22) {
  const h = size === 22 ? 12 : 8.5
  helix(
    g,
    M.steel,
    size === 22 ? 16.8 : 18.9,
    size === 22 ? 5.5 : 7,
    3.2,
    h - 5.8,
    size === 22 ? 1.95 : 0.95,
    true,
  )
}
function bolt(g, anchor = false) {
  const len = anchor ? 175 : 75
  box(g, M.steel, 0, -8, 0, anchor ? 50 : 28, 16, anchor ? 24 : 47, 3)
  box(g, M.steel, 0, 3, 0, anchor ? 24 : 23, 8, 24, 1.5)
  cylinder(g, M.metal, 0, (len - 55) / 2, 0, 11, len - 55)
  cylinder(g, M.thread, 0, len - 28, 0, 10.05, 56)
  helix(g, M.metal, 10.36, 1.7, len - 55, 54, 22)
}
function rail(g, outline, len) {
  extrude(g, [M.cut, M.steel], contour(outline), len, 0, 0, 0)
}
function well(w, h, x) {
  return round(x, 0, w, h, 4)
}
function foundation(g, offset = 155) {
  const s = round(535, 0, 530, 278, 12)
  for (const side of ss) s.holes.push(well(59, 42, 535 + offset * side))
  const o = extrude(g, M.tie, s, 146, -535, -73, 0, 'y', 3)
  const uv = o.geometry.attributes.uv
  const positions = o.geometry.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const edge = Math.max(Math.abs(positions.getX(i) - 535) - 202, 0)
    const top = (positions.getY(i) + 73) / 146
    positions.setY(i, positions.getY(i) - edge * 0.26 * top)
  }
  o.geometry.computeVertexNormals()
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 167, uv.getY(i) / 167)
  for (const side of ss) box(g, M.black, offset * side, -125, 0, 60, 2, 45)
}
function lowerPad(g) {
  const plate = round(0, 0, 383, 156, 5)
  for (const s of ss) plate.holes.push(well(39, 53, s * 155))
  extrude(g, M.rub, plate, 6, 0, 3, 0, 'y', 0.5)
  for (let i = -16; i <= 16; i++)
    if (Math.abs(i) < 12 || Math.abs(i) === 16) box(g, M.rid, i * 11.4, 6.8, 0, 6, 2.4, 147, 1)
  for (const s of ss) {
    box(g, M.rub, s * 190, 9, 0, 5, 15, 155, 2)
    for (let v of ss) box(g, M.rid, s * 152, 6.8, v * 51, 47, 2.4, 33, 1)
  }
}
function seat(g, kd, half) {
  const extra = kd ? 25 : 0
  const plate = round(0, 0, 367, 137 + extra, 4)
  for (const s of ss) {
    if (kd) {
      for (const z of ss) hole(plate, 155 * s, 50 * z, 14.5)
    } else plate.holes.push(well(33, 51, s * 155))
  }
  extrude(g, M.plate, plate, 14, 0, 7, 0, 'y', 1.5)
  box(g, M.plate, 0, 15, 0, 2 * half + 1, 4, 138 + extra, 1)
  for (const s of ss) {
    const q = gr(g)
    q.scale.x = s
    for (let z of ss) {
      box(q, M.plate, half + 16, 29.9, (45 + extra / 4) * z, 29, 33, 48 + extra / 2, 2)
      box(q, M.plate, half + 16, 41, 20 * z, 29, 11, 15, 1.4)
    }
    box(q, M.plate, half + 16, 19, 0, 29, 13, 51, 1.4)
  }
}
function pad(g) {
  box(g, M.rub, 0, 2.5, 0, 150, 5, 148, 1.8)
  for (let i = -6; i <= 6; i++) box(g, M.rid, i * 11, 6.1, 0, 6.5, 3.5, 145, 1)
}
function clampPK(g) {
  const cut = round(0, 0, 45, 58, 3)
  extrude(g, M.clip, hole(cut, 0, 0, 14.2), 11.5, 0, 49.25, 0, 'y', 1)
  extrude(
    g,
    M.clip,
    contour([
      [-21, 52],
      [-14, 46],
      [-17, 20],
      [-30, 23],
      [-28, 28],
      [-25, 32],
    ]),
    58,
    0,
    0,
    0,
    'z',
    1.1,
  )
  extrude(
    g,
    M.clip,
    contour([
      [14, 47],
      [20, 52],
      [24, 48],
      [29, 10],
      [31, 6],
      [31, 1],
      [19, 1],
      [16, 8],
    ]),
    58,
    0,
    0,
    0,
    'z',
    1.1,
  )
}
function bush(g) {
  extrude(g, M.ins, hole(round(0, 0, 49, 65, 6), 0, 0, 14), 7.8, 0, 4, 0, 'y', 0.9)
  extrude(g, M.ins, hole(round(0, 0, 29, 45, 3), 0, 0, 12.5), 12, 0, -6, 0, 'y', 0.33)
}
function clip(g) {
  const a = new T.Shape()
  a.moveTo(-20, -30)
  a.lineTo(-8, -30)
  a.bezierCurveTo(-8, -18, 8, -18, 8, -30)
  a.lineTo(20, -30)
  a.lineTo(20, 30)
  a.lineTo(8, 30)
  a.bezierCurveTo(8, 18, -8, 18, -8, 30)
  a.lineTo(-20, 30)
  a.closePath()
  extrude(g, M.metal, hole(a, 0, 0, 12.7), 5.5, 0, 2.75, 0, 'y', 0.5)
}
// Опорные плоскости условного фрагмента шпалы. Все координаты в мм.
// Локальная ось Y направлена вверх, ось Z проходит вдоль рельса.
function timber(g) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 192
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#956345'
  ctx.fillRect(0, 0, 512, 192)
  for (let i = 0; i < 650; i++) {
    const y = rand() * 192,
      x = rand() * 710 - 240
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x + 95, y + rand() * 7, x + 195, y - rand() * 6, x + 350, y + rand() * 4)
    ctx.lineWidth = 0.2 + rand() * 1.5
    ctx.strokeStyle = rand() > 0.42 ? 'rgba(42,19,6,.17)' : 'rgba(233,170,118,.2)'
    ctx.stroke()
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  const wood = material(0xffffff, 0.01, 0.91, tex)
  box(g, wood, 0, -69, 0, 540, 138, 272, 8)
}
function screw(g, wood) {
  const len = wood ? 170 : 195
  const head = wood ? 4 : 6
  cylinder(g, M.metal, 0, 3, 0, 24, 6)
  cylinder(g, M.steel, 0, 14, 0, wood ? 17 : 20, 19, head).rotation.y = PI / 4
  cylinder(g, M.metal, 0, -26, 0, 12, 52)
  cylinder(g, M.thread, 0, -(len + 40) / 2, 0, 9.3, len - 53)
  helix(g, M.steel, 10.05, 5.5, -len + 8, len - 56, 11)
  const tip = mesh(g, new T.ConeGeometry(9.25, 12, 24), M.steel, 0, -len + 1, 0)
  tip.rotation.z = PI
}
function rigid(root, make, outline, id) {
  const kd = id.startsWith('kd-'),
    half = id.endsWith('50') ? 66 : 75
  if (kd) timber(gr(root))
  else foundation(gr(root))
  const sibling = (n, x, y, z, dx, dy, dz = 0) => make(n, [x, y, z], [dx, dy, dz])
  if (kd) {
    const sheet = round(0, 0, 377, 173, 4)
    for (const a of ss) for (const b of ss) hole(sheet, 155 * a, b * 50, 14)
    extrude(sibling(1, 0, 0, 0, 0, 32), M.rub, sheet, 8, 0, 4, 0, 'y', 0.5)
  } else lowerPad(sibling(1, 0, 0, 0, 0, 32))
  seat(sibling(2, 0, 8, 0, 0, 75), kd, half)
  const top = sibling(10, 0, 25, 0, 0, 127)
  pad(top)
  top.scale.x = half / 75
  rail(sibling(11, 0, 33, 0, 0, 190, -12), outline, 298)
  for (const s of ss) {
    const at = (n, x, y, xx, yy) => {
      const a = sibling(n, s * x, y, 0, s * xx, yy)
      a.scale.x = s
      return a
    }
    const x = half + 16
    bolt(at(4, x, 43, 59, 135))
    clampPK(at(6, x, 22, 59, 245))
    coil(at(5, x, 77, 59, 296))
    nut(at(3, x, 89, 59, 347))
    if (kd) {
      for (const z of ss) screw(sibling(7, s * 155, 22, z * 50, s * 113, 270, z * 40), true)
    } else {
      bolt(at(7, 155, -102, 106, 155), true)
      bush(at(9, 155, 22, 106, 195))
      clip(at(8, 155, 30, 106, 242))
      coil(at(5, 155, 35.5, 106, 310))
      nut(at(3, 155, 47.5, 106, 369))
    }
  }
}
// Обе петли образованы одним прутком. Участки между дугами огибают крепёж.
function spring(g, ars) {
  const path = new T.CurvePath()
  const point = (x, z) =>
    new T.Vector3(x, ars ? -3 + 0.045 * x + 4 * Math.cos(z / 24) : -3 + 0.04 * x + 11 * Math.cos(z / 24), z)
  const add = (a, b) => path.add(new T.LineCurve3(a, b))
  const curve = (a, b, c, d) => path.add(new T.CubicBezierCurve3(a, b, c, d))
  for (const s of ss) {
    const p = point(22, s * 19),
      q = point(57, s * 19),
      r = point(57, s * 76),
      t = point(-23, s * 76),
      u = point(-43, s * 56)
    if (s === -1) {
      add(p, q)
      curve(q, point(96, s * 19), point(96, s * 76), r)
      add(r, t)
      curve(t, point(-38, s * 76), point(-43, s * 71), u)
      add(u, point(-43, 56))
    } else {
      curve(u, point(-43, s * 71), point(-38, s * 76), t)
      add(t, r)
      curve(r, point(96, s * 76), point(96, s * 19), q)
      add(q, p)
    }
  }
  mesh(g, new T.TubeGeometry(path, 152, 8.5, 14, false), ars ? M.red : M.steel)
  for (const s of ss) {
    const a = point(22, s * 19)
    cylinder(g, M.cut, a.x, a.y, a.z, 8.5, 0.9).rotation.z = PI / 2
  }
}
function ars(root, make, outline) {
  box(root, M.tie, 0, -73, 0, 530, 146, 278, 6)
  const embedded = make(5, [0, 0, 0], [0, 0, 0])
  box(embedded, M.plate, 0, -57, 0, 249, 30, 42, 6)
  for (const s of ss) {
    box(embedded, M.plate, 110 * s, -19, 0, 32, 89, 44, 5)
    box(embedded, M.plate, 111 * s, 16, 0, 58, 27, 42, 5)
    box(embedded, M.plate, 93 * s, 54, 0, 18, 74, 40, 4)
    box(embedded, M.plate, 114 * s, 87, 0, 53, 18, 42, 5)
    box(embedded, M.plate, 134 * s, 78, 0, 14, 24, 40, 3)
    box(embedded, M.plate, 112 * s, -89, 0, 34, 32, 46, 3)
    const pos = (n, x, y, u, v) => {
      const q = make(n, [s * x, y, 0], [s * u, v, 0])
      q.scale.x = s
      return q
    }
    const iso = pos(6, 79, 11, 45, 95)
    const L = contour([
      [-4, 0],
      [4, 0],
      [4, 27],
      [-3, 27],
      [-3, 7],
      [-11, 7],
      [-11, 1],
    ])
    extrude(iso, M.ivory, L, 139, 0, 0, 0, 'z', 0.6)
    const block = pos(4, 58, 31, 53, 163)
    box(block, M.plate, 0, 3, 0, 33, 7, 155, 1.4)
    for (const z of ss) box(block, M.plate, 2, 8, 58 * z, 25, 7, 8, 1)
    const c = pos(1, 103, 50, 73, 230)
    spring(c, true)
    const mon = pos(2, 116, 65, 112, 289)
    cylinder(mon, M.metal, 0, 0, 0, 12, 72).rotation.x = PI / 2
    cylinder(mon, M.steel, 0, 0, 0, 17, 40, 6).rotation.x = PI / 2
    for (const z of ss) cylinder(mon, M.edge, 0, 0, z * 36, 9.2, 3, 6).rotation.x = PI / 2
  }
  const a = make(7, [0, 0, 0], [0, 65, 0])
  pad(a)
  a.scale.y = 1.5
  rail(make(11, [0, 11.25, 0], [0, 144, -14]), outline, 298)
}
function bent(g, width, depth, wall) {
  const shape = round(0, 0, width, depth, 2)
  extrude(g, M.metal, hole(shape, 0, 0, 13), 6, 0, 3, 0, 'y', 0.6)
  if (wall) box(g, M.metal, -width / 2 + 3, 17, 0, 6, 31, depth, 1.6)
  else for (const z of ss) box(g, M.metal, 0, -2, (depth / 2 - 2) * z, width, 10, 5, 1.7)
}
function zhbr(root, make, outline, id) {
  const plated = id.startsWith('zhbr-65psh')
  const upgraded = id === 'zhbr-65pshm',
    stud = id === 'zhbr-65'
  const xAxis = plated ? 117.5 : 121
  const surface = plated ? 29 : 0
  foundation(gr(root), xAxis)
  if (plated) {
    const plate = make(5, [0, 10, 0], [0, 80, 0])
    const shape = round(0, 0, 373, 163, 3)
    for (const s of ss) shape.holes.push(round(s * xAxis, 0, 47, 47, 3))
    extrude(plate, M.plate, shape, 19, 0, 9.5, 0, 'y', 1)
    for (const s of ss) {
      box(plate, M.plate, s * 81, 34, 0, 11, 37, 162, 2)
      if (upgraded) {
        const end = gr(plate, s * 173, 2, 0)
        end.rotation.z = s * 0.48
        box(end, M.plate, 0, 4, 0, 39, 12, 162, 1.8)
        box(plate, M.plate, s * 184, 18, 0, 7, 24, 162, 1.7)
      }
    }
  }
  const padBase = make(1, [0, surface, 0], [0, plated ? 124 : 72, 0])
  pad(padBase)
  padBase.scale.y = 1.6
  rail(make(11, [0, surface + 12, 0], [0, plated ? 166 : 144, -9]), outline, 298)
  for (const s of ss) {
    const at = (n, x, y, xx, yy) => {
      const t = make(n, [s * x, y, 0], [s * xx, yy, 0])
      t.scale.x = s
      return t
    }
    const lower = at(4, xAxis, 0, plated ? 0 : 60, plated ? 34 : 55)
    const shape = round(0, 0, plated ? 124 : 84, plated ? 160 : 120, 3)
    hole(shape, 0, 0, plated ? 24 : 15)
    extrude(lower, M.rub, shape, 10, 0, 5, 0, 'y', 0.6)
    if (plated) {
      const ins = at(7, xAxis, 29, 81, 154)
      const mid = round(0, 0, 55, 67, 3)
      hole(mid, 0, 0, 13.4)
      extrude(ins, M.ins, mid, 7, 0, 3.5, 0, 'y', 0.55)
      extrude(ins, M.ins, hole(round(0, 0, 42, 42, 2), 0, 0, 13.4), 18, 0, -9, 0, 'y', 0.4)
      for (const z of ss) box(ins, M.ins, 0, 11, 29 * z, 55, 14, 7, 1.8)
    } else {
      bent(at(5, xAxis, 10, 67, 113), 86, 114, true)
    }
    const y = surface + 37
    const c = at(2, xAxis - 12, y, 92, 222)
    spring(c, false)
    const top = y + 15
    if (plated) {
      extrude(
        at(3, xAxis, top, 111, 270),
        M.metal,
        hole(round(0, 0, 47, 68, 5), 0, 0, 13),
        6,
        0,
        3,
        0,
        'y',
        0.5,
      )
    } else bent(at(3, xAxis, top, 100, 270), 53, 67, false)
    if (stud) {
      bolt(at(6, xAxis, -85, 144, 106), true)
      nut(at(7, xAxis, top + 6, 115, 330))
    } else screw(at(6, xAxis, top + 6, 155, 361), false)
  }
}

function combine(group) {
  const piles = new Map()
  group.updateWorldMatrix(true, true)
  const inverse = new T.Matrix4().copy(group.matrixWorld).invert(),
    remove = []
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    const mat = new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld)
    geo.applyMatrix4(mat)
    if (!geo.attributes.uv)
      geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2))
    if (mat.determinant() < 0) {
      geo.dispose()
      return
    }
    if (!piles.has(o.material)) piles.set(o.material, [])
    piles.get(o.material).push(geo)
    remove.push(o)
  })
  for (const o of remove) {
    o.removeFromParent()
    o.geometry.dispose()
  }
  for (const [m, arr] of piles) {
    const geometry = mergeGeometries(arr, false)
    mesh(group, geometry, m)
    for (let g of arr) g.dispose()
  }
}
function setupWorld(renderer) {
  const world = new T.Scene()
  const hemi = new T.HemisphereLight(0xfffaff, 0x8293ab, 1.49)
  world.add(hemi)
  const sun = new T.DirectionalLight(0xfff8ec, 2.17)
  sun.position.set(530, 950, 420)
  world.add(sun, sun.target)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.43
  sun.shadow.bias = -0.00032
  sun.shadow.radius = 3
  const rim = new T.DirectionalLight(0xd5e5ff, 1.8)
  rim.position.set(-450, 390, -500)
  world.add(rim)
  const fill = new T.DirectionalLight(0xf6faff, 0.68)
  fill.position.set(-310, 230, 610)
  world.add(fill)
  const envScene = new T.Scene()
  envScene.background = new T.Color(0x778490)
  const shell = new T.Mesh(
    new T.SphereGeometry(80, 40, 26),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 v;void main(){vec3 p=normalize(v);float c=.2+.32*p.y+.11*cos(8.*p.y);c+=smoothstep(.41,.44,p.y)*(1.-smoothstep(.74,.77,p.y))*1.65;c+=smoothstep(.87,.91,abs(p.x))*.87;c+=smoothstep(.94,.97,p.z)*.73;gl_FragColor=vec4(c*.94,c*.98,c*1.03,1.);}',
    }),
  )
  envScene.add(shell)
  const pm = new T.PMREMGenerator(renderer)
  const studio = pm.fromScene(envScene, 0.02, 1, 125)
  world.environment = studio.texture
  shell.geometry.dispose()
  shell.material.dispose()
  world.environmentIntensity = 0.72
  pm.dispose()
  const floor = new T.Mesh(new T.PlaneGeometry(20000, 20000), new T.ShadowMaterial({ opacity: 0.1 }))
  floor.rotation.x = -PI / 2
  floor.receiveShadow = true
  world.add(floor)
  return { world, floor, sun, studio }
}
// Общая геометрия для атласа и вкладки «Как крепится».
export function fasteningParts(id, outline) {
  const root = new T.Group()
  const parts = []
  function make(n, xyz, delta) {
    const obj = gr(root, ...xyz)
    obj.userData.key = n
    parts.push({ n, obj, base: new T.Vector3(...xyz), diff: new T.Vector3(...delta) })
    return obj
  }
  const build = id === 'ars-4' ? ars : id.startsWith('zhbr-') ? zhbr : rigid
  build(root, make, outline, id)
  if (root.children[0].isGroup) combine(root.children[0])
  for (const p of parts) combine(p.obj)
  return { root, parts }
}

export function assembly(container, outline, onPick, onMarks) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  const canvas = renderer.domElement
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'Вращение модели мышью или стрелками. Знаки плюс и минус меняют масштаб.')
  container.appendChild(canvas)
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  const { world, floor, sun, studio } = setupWorld(renderer)
  let isolated = false
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 32000)
  const ray = new T.Raycaster(),
    ndc = new T.Vector2()
  let root,
    id,
    parts = [],
    ratio = 0,
    zoom = 1,
    yaw,
    pitch,
    explode = 0,
    queued = false,
    active = false,
    offX = 0,
    offY = 0
  const memo = new Map()
  let disposed = false
  function load(key) {
    if (id === key) return
    if (root) world.remove(root)
    id = key
    if (!memo.has(id)) memo.set(id, fasteningParts(id, id.endsWith('50') ? outline[50] : outline[65]))
    ;({ root, parts } = memo.get(id))
    world.add(root)
    const r = 695
    sun.shadow.camera.left = sun.shadow.camera.bottom = -r
    sun.shadow.camera.right = sun.shadow.camera.top = r
    sun.shadow.camera.far = r * 6
    sun.shadow.camera.updateProjectionMatrix()
    sun.position.set(530, 950, 420).multiplyScalar(r / 740)
    floor.position.y = id.startsWith('kd-') ? -139 : -147
  }
  function resize() {
    if (!active) return
    const w = container.clientWidth,
      h = container.clientHeight
    if (!h || !w) return
    ratio = w / h
    renderer.setSize(w, h, false)
    request()
  }
  function request() {
    if (!queued && active) {
      queued = true
      requestAnimationFrame(() => {
        queued = false
        if (active) render()
      })
    }
  }
  // После остановки камеры рисуем маленькую карту видимых деталей.
  // Цвет пикселя кодирует номер детали, поэтому подпись не указывает сквозь металл.
  let labelTimer
  let labelsEnabled = false
  const idMaterials = new Map()
  const hitSurface = new T.WebGLRenderTarget(1, 1, { depthBuffer: true })
  function requestLabels() {
    clearTimeout(labelTimer)
    onMarks(null)
    if (isolated || !labelsEnabled || !active) return
    labelTimer = setTimeout(() => {
      try {
        if (!active || disposed || isolated || !labelsEnabled) return
        const w = Math.min(480, Math.max(1, container.clientWidth)),
          h = Math.max(1, Math.round(w / ratio))
        if (h > 800 || !Number.isFinite(h)) return
        const pixels = new Uint8Array(w * h * 4)
        const old = [],
          sh = renderer.shadowMap.enabled,
          fl = floor.visible
        hitSurface.setSize(w, h)
        root.traverseVisible((mesh) => {
          if (!mesh.isMesh) return
          let node = mesh
          while (node && !node.userData.key) node = node.parent
          const id = node?.userData.key || 0
          if (!idMaterials.has(id))
            idMaterials.set(
              id,
              new T.MeshBasicMaterial({
                color: new T.Color(id / 16, 0, 0),
                toneMapped: false,
                side: T.DoubleSide,
              }),
            )
          old.push([mesh, mesh.material])
          mesh.material = idMaterials.get(id)
        })
        try {
          floor.visible = false
          renderer.shadowMap.enabled = false
          renderer.setRenderTarget(hitSurface)
          renderer.render(world, camera)
          renderer.readRenderTargetPixels(hitSurface, 0, 0, w, h, pixels)
        } finally {
          renderer.setRenderTarget(null)
          renderer.shadowMap.enabled = sh
          floor.visible = fl
          for (const [mesh, mat] of old) mesh.material = mat
        }
        const arr = new Uint8Array(w * h)
        for (let i = 0; i < arr.length; i++) arr[i] = Math.round(pixels[4 * i] / 16)
        const cand = [{}, {}]
        for (let y = 2; y < h - 2; y++) {
          for (let x = 2; x < w - 2; x++) {
            let i = y * w + x,
              n = arr[i]
            if (!n) continue
            let r = 1
            while (
              r < 13 &&
              x >= r &&
              x + r < w &&
              y >= r &&
              y + r < h &&
              arr[i - r] === n &&
              arr[i + r] === n &&
              arr[i - w * r] === n &&
              arr[i + w * r] === n &&
              arr[i - w * r - r] === n &&
              arr[i + w * r + r] === n
            )
              r++
            const side = Number(x > w / 2),
              score =
                3 * r -
                18 * Math.abs(0.5 - y / h) -
                8 * Math.abs((side ? 0.7 : 0.3) - x / w) +
                (n === 11 ? (y / h) * 75 : 0)
            if (!cand[side][n] || score > cand[side][n].score)
              cand[side][n] = { x: x / w, y: 1 - y / h, score, r, key: n }
          }
        }
        onMarks({ cand, width: container.clientWidth })
      } catch {
        // Отказ дополнительного буфера не должен мешать основной 3D-сцене.
        onMarks(null)
      }
    }, 100)
  }
  function render() {
    if (ratio === 0) return
    {
      let focus = isolated && parts.find((p) => p.n === isolated)
      for (let obj of root.children) obj.visible = !focus || focus.obj === obj
      floor.visible = !focus && pitch > 0.05
    }
    for (const p of parts) p.obj.position.copy(p.base).addScaledVector(p.diff, explode)
    const dir = new T.Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    )
    camera.position.copy(dir).multiplyScalar(11000)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld(true)
    const mat = camera.matrixWorldInverse,
      pt = new T.Vector3()
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9
    root.updateMatrixWorld(true)
    root.traverseVisible((o) => {
      if (!o.isMesh) return
      if (!o.userData.ext) {
        if (o.isInstancedMesh) {
          o.computeBoundingBox()
          o.userData.ext = o.boundingBox
        } else {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
          o.userData.ext = o.geometry.boundingBox
        }
      }
      const bounds = o.userData.ext
      for (let i = 0; i < 8; i++) {
        pt.set(
          (i & 1 ? bounds.max : bounds.min).x,
          (i & 2 ? bounds.max : bounds.min).y,
          (i & 4 ? bounds.max : bounds.min).z,
        )
          .applyMatrix4(o.matrixWorld)
          .applyMatrix4(mat)
        x0 = Math.min(x0, pt.x)
        y0 = Math.min(y0, pt.y)
        x1 = Math.max(x1, pt.x)
        y1 = Math.max(y1, pt.y)
      }
    })
    const length = (Math.max((x1 - x0) / ratio, y1 - y0) * 1.13) / zoom
    const cx = (x0 + x1) / 2 + offX * length,
      cy = (y0 + y1) / 2 + offY * length
    camera.top = cy + length / 2
    camera.bottom = cy - length / 2
    camera.left = cx - (length * ratio) / 2
    camera.right = cx + (length * ratio) / 2
    camera.updateProjectionMatrix()
    renderer.render(world, camera)
    requestLabels()
  }
  function select(n) {
    for (let p of parts)
      p.obj.traverse((o) => {
        if (!o.isMesh) return
        let orig = o.userData.original
        o.material = p.n === n ? (Array.isArray(orig) ? [M.touch2, M.touch] : M.touch) : orig
      })
    request()
  }
  function reset() {
    pitch = 0.52
    yaw = 0.53
    offX = offY = 0
    setZoom(1)
  }
  function setZoom(v) {
    zoom = clamp(v, 0.7, 2.8)
    if (zoom === 1) offX = offY = 0

    request()
  }
  function hit(x, y) {
    const r = canvas.getBoundingClientRect()
    ndc.set(((x - r.x) / r.width) * 2 - 1, 1 - ((y - r.y) / r.height) * 2)
    ray.setFromCamera(ndc, camera)
    const hits = ray.intersectObject(root, true)
    for (const h of hits) {
      let o = h.object,
        vis = true,
        k
      while (o) {
        if (!o.visible) vis = false
        if ('key' in o.userData) k = o.userData.key
        o = o.parent
      }
      if (!vis) continue
      return k
    }
  }
  let drag = null
  const fingers = new Map()
  const gap = () => {
    const [a, b] = [...fingers.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 && e.button !== 1) return
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (fingers.size > 1) {
      drag = { pinch: gap(), zoom }
      return
    }
    drag = {
      x: e.clientX,
      y: e.clientY,
      yaw,
      pitch,
      offX,
      offY,
      pan: e.shiftKey || e.button === 1,
      moved: false,
    }
  }
  canvas.onpointermove = (e) => {
    if (!drag || !fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (drag.pinch) {
      if (fingers.size > 1) setZoom((drag.zoom * gap()) / drag.pinch)
      return
    }
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (Math.hypot(dx, dy) > 4) drag.moved = true
    if (drag.pan) {
      offX = clamp(drag.offX - dx / canvas.clientHeight, -1.2, 1.2)
      offY = clamp(drag.offY + dy / canvas.clientHeight, -1, 1)
    } else {
      yaw = drag.yaw - dx * 0.009
      pitch = clamp(drag.pitch + dy * 0.008, -0.25, 1.45)
    }
    request()
  }
  canvas.onpointerup = (e) => {
    if (drag && !drag.pinch && !drag.moved) {
      const n = hit(e.clientX, e.clientY)
      if (n !== undefined) onPick(n)
    }
    fingers.delete(e.pointerId)
    drag = null
  }
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    fingers.delete(e.pointerId)
    if (!fingers.size) drag = null
  }
  canvas.onwheel = (e) => {
    if (!container.closest('.full-mode')) return
    e.preventDefault()
    setZoom(zoom * (e.deltaY < 0 ? 1.1 : 0.91))
  }
  canvas.onkeydown = (e) => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', '+', '-', '=', 'Home'].includes(e.key)) return
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Home') reset()
    else if (e.key === 'ArrowLeft') yaw -= 0.15
    else if (e.key === 'ArrowRight') yaw += 0.15
    else if (e.key === 'ArrowUp') pitch = Math.min(1.45, pitch + 0.1)
    else if (e.key === 'ArrowDown') pitch = Math.max(-0.25, pitch - 0.1)
    else setZoom(zoom + (e.key === '-' ? -0.2 : 0.2))
    request()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  return {
    labels(value) {
      labelsEnabled = value
      request()
    },
    show(key, n, r) {
      active = true
      isolated = false
      load(key)
      explode = r
      select(n)
      reset()
      resize()
    },
    dispose() {
      if (disposed) return
      disposed = true
      active = false
      observer.disconnect()
      clearTimeout(labelTimer)
      hitSurface.dispose()
      for (const mat of idMaterials.values()) mat.dispose()
      const mats = new Set(Object.values(M))
      for (const item of memo.values())
        item.root.traverse((o) => {
          if (o.isMesh) {
            o.geometry.dispose()
            const v = o.userData.original
            for (const m of Array.isArray(v) ? v : [v]) mats.add(m)
          }
        })
      for (const m of mats) {
        m.map?.dispose()
        m.dispose()
      }
      floor.geometry.dispose()
      floor.material.dispose()
      sun.shadow.dispose()
      studio.dispose()
      memo.clear()
      renderer.dispose()
      canvas.remove()
    },
    isolate(n) {
      if (isolated === n) return
      isolated = n
      select(-1)
      offX = offY = 0
      setZoom(1)
    },
    fraction(r) {
      explode = r
      request()
    },
    select,
    reset,
    zoom(d) {
      setZoom(zoom + d)
    },

    front() {
      yaw = 0
      pitch = 0.03
      offX = offY = 0
      setZoom(1)
    },
  }
}
