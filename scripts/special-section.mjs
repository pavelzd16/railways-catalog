import { readFile } from 'node:fs/promises'
import { section, sSection } from './rail-section.mjs'

// Координаты в мм от левой грани подошвы, высота от плоскости опирания.
// Ненормируемые сопряжения упрощены. Контур служит только для визуализации.
export function roundCorners(vertices) {
  const result = []
  for (const [i, [x, y, radius = 0]] of vertices.entries()) {
    if (!radius) { result.push([x, y]); continue }
    const cut = ([u, v]) => {
      const t = Math.min(.49, radius / Math.hypot(u - x, v - y))
      return [x + (u - x) * t, y + (v - y) * t]
    }
    const [a, b] = cut(vertices.at(i - 1))
    const [c, d] = cut(vertices[(i + 1) % vertices.length])
    for (let j = 0; j <= 10; j++) {
      const t = j / 10, u = 1 - t
      result.push([u*u*a + 2*u*t*x + t*t*c, u*u*b + 2*u*t*y + t*t*d])
    }
  }
  return result
}

export function railPoints(svg, h, b) {
  const path = svg.match(/<path d="([^"]+)" fill="url\(#sectionFill\)"/)?.[1]
  if (!path || /[^MLZ0-9.,\s-]/.test(path)) throw Error('Неподдерживаемый тип контура')
  const points = Array.from(path.matchAll(/([\d.-]+),([\d.-]+)/g), ([, x, y]) => [+x, +y])
  const xs = points.map(v => v[0]), ys = points.map(v => v[1])
  const l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), u = Math.max(...ys)
  if (Math.abs((u-t) / (r-l) - h/b) > .005) throw Error('Пропорции исходного сечения изменились')
  return points.map(([x, y]) => [(x-l)*b/(r-l), (u-y)*h/(u-t)])
}

export async function shapeFor(p) {
  const { h, b, k, s } = p
  if (p.type === 'industrial') {
    // Габариты и номинальные размеры этих трёх профилей совпадают с Р50, Р65 и Р75.
    const svg = await readFile('public/drawings/rels-' + p.id.replace('rp','r') + '.svg','utf8')
    return railPoints(svg, h, b)
  }
  if (p.type === 'european' || (p.type === 'foreign' && p.code !== 'CR100')) {
    const heavy = p.code === 'MRS125'
    const points = p.type === 'european' ? sSection(p) : section({ ...p, series: 'CR', crown: heavy ? 0 : 304.8,
      width: k, h2: p.depth, f1: p.foot, slope: Math.tan(p.angle * Math.PI / 180),
      top: heavy ? 6 : 7.94, lip: heavy ? 10 : 1.59, web: heavy ? 0 : 304.8,
      upper: heavy ? 32 : 6.35, lower: heavy ? 20 : 6.35, toe: heavy ? 10 : 1.59, bottom: heavy ? 2 : 1.59 }).points
    return [...points, ...points.slice(1,-1).reverse().map(([x,y])=>[-x,y])].map(([x,y])=>[x+b/2,y])
  }
  if (p.type === 'switch') {
    const x = p.short, u = x + s, c = 48
    const l = x + p.c - k, r = l + k
    const [drop,inner,at,outer] = {
      or50: [37.6,57.15,46.35,37.6], or65: [37.9,62.75,50.15,39.7], or75: [36.7,64.55,57.55,47.6],
    }[p.id]
    const f = p.floor
    return roundCorners([
      [0,0,5],[0,f-12,5],[x,f-(c-x)/4,11],[x,h-inner+(c-x)/4,13],
      [l,h-inner+(c-l)/4,3],[l,h-drop,1],[l+(drop-3)/3,h-2,7],[c-10,h-.1],[c,h],
      [c+10,h-.1],[r-1,h-2,13],[r,h-outer,4],[u,h-at+(u-c)/3.7,12],
      [u,f-(u-c)/7,16],[b,f-12,4],[b,0,4],
    ])
  }
  if (p.type === 'guard') {
    const small = p.id === 'rk50', x = 20, u = x+s, l = x-p.offset
    const neck = small ? 112 : 130, ledge = small ? 19 : 21
    return roundCorners([
      [0,0,7],[0,ledge,2],[x,ledge+5,12],[x,neck+2,29],
      [l+(small?0:4),neck+7.5,2],[l,h-42,1],[l,h-2,2],[l+2,h],[l+18,h-1.8,10],
      [u,neck,7],[u,ledge-1,15],[b,p.toe,1],[b,0,1],
    ])
  }
  if (p.type === 'tram') {
    const { rise, depth, groove, shift } = p
    const light = b === 150
    const axis = b / 2 + shift
    const j = axis + (light ? 15 : p.id === 'rt60e' ? 15.25 : 15.03)
    const l = j-k, lip = j+groove, r = l+p.total
    const toe = light ? 10.4 : 8, floor = light ? 19.78 : 17
    const lower = h - (light ? 61.9 : p.id === 'rt60e' ? 69.05 : 63)
    const upper = h - (light ? 39.4 : 41.2)
    return roundCorners([
      [0,0,2],[0,toe,3],[axis-s/2,floor,11],[axis-s/2,upper,9],[l,upper+(axis-l)/5,8],
      [l,h-1,10],[l+k*.45,h],[j-1,h-.7,8],[j+6,h-depth,15],
      [lip-9,h-depth,11],[lip-3,h-depth+9,8],[lip+3,h+rise,4],[r,h+rise,3],
      [r,lower+(r-axis)/5,24],[axis+s/2,lower,10],[axis+s/2,floor-1,11],
      [b,toe,4],[b,0,2],
    ])
  }
  // Переходы к шейке Р33 и CR100 показаны схематично.
  const half = p.type === 'mine'
    ? [[0,h],[k/2,h-2,10],[k/2,h-30,4],[s/2,h-36,10],[s/2,16,10],[b/2,p.toe,4],[b/2,0,2]]
    : [[0,h],[k/2,h-1.8,8],[k/2,h-42.9,10],[26,98,17],[s/2,83,9],
      [s/2,58,8],[25,32,14],[b/2,17,6],[b/2,0,2]]
  return roundCorners([...half,...half.slice(1).reverse().map(([x,y,r])=>[-x,y,r])]).map(([x,y])=>[x+b/2,y])
}
