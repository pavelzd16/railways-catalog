// node scripts/international-rails.mjs && node scripts/drawing-files.mjs --international
import { writeFile } from 'node:fs/promises'
import { railSpecs, mm, toeHeight } from '../src/entities/drawings/international.ts'
import { section } from './rail-section.mjs'

const fmt = x => +x.toFixed(2)
function draw(p, foot) {
  const { h, b, k, s, series, f1 } = p
  const din = series === 'A'
  const cr = series === 'CR'
  const qu = series === 'QU'
  const spec = section(p)
  const scale = foot ? 786 / (b / 2) : Math.min(646 / b, 474 / h)
  const origin = foot ? 172 : 536
  const base = foot ? 602 : din ? Math.round(440 + h * scale / 2) : 680
  const X = x => fmt(origin + x * scale)
  const Y = y => fmt(base - y * scale)
  const pos = ([x, y]) => X(x) + ',' + Y(y)
  const radius = r => 'R' + mm(r)
  const edge = din ? p.f3 : f1 - p.slope * b / 2
  const load = din ? s / 2 : 0
  const name = p.code + ' · ' + (foot ? 'Подошва' : 'Поперечное сечение')
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="840" viewBox="0 0 1120 840" role="img">
<title>${name} · ${p.standard}</title>
<defs>
<pattern id="sectionFill" width="13" height="13" patternUnits="userSpaceOnUse"><rect width="13" height="13" fill="#eff6fa"/><path d="M0 13L13 0" stroke="#b2cddb" stroke-width="1"/></pattern>
<marker id="tip" orient="auto-start-reverse" markerWidth="10" markerHeight="7" refX="9" refY="3.5"><path d="M0 0L10 3.5L0 7Z" fill="#365568"/></marker>
</defs>
<rect width="1120" height="840" fill="white"/>
<style>text{font-family:Arial,sans-serif;fill:#143750;font-size:23px;font-weight:bold;paint-order:stroke;stroke:white;stroke-width:6px;stroke-linejoin:round}.sub{fill:#4a697c;font-size:19px;font-weight:400}.title{font-size:30px}
.dim,.ext,.axis,.lead{stroke:#365568;fill:none;stroke-width:1.35}.dim{marker-start:url(#tip);marker-end:url(#tip)}.ext{stroke:#7893a3;stroke-width:1.2}.axis{stroke:#cc5d2f;stroke-dasharray:20 6 3 6}.lead{marker-end:url(#tip)}</style>`]
  function label(x, y, value, anchor = 'middle', cls = '', rotate = 0) {
    out.push(`<text class="${cls}" text-anchor="${anchor}" transform="translate(${fmt(x)} ${fmt(y)}) rotate(${rotate})">${value}</text>`)
  }
  function line(x, y, u, v, cls = 'ext') {
    out.push(`<path class="${cls}" d="M${fmt(x)},${fmt(y)}L${fmt(u)},${fmt(v)}"/>`)
  }
  function horizontal(a, c, y, fromA, fromB, value) {
    const l = X(a), r = X(c)
    line(l, Y(fromA), l, y + Math.sign(y - Y(fromA)) * 8)
    line(r, Y(fromB), r, y + Math.sign(y - Y(fromB)) * 8)
    line(l, y, r, y, 'dim')
    label((l + r) / 2, y - 10, value)
  }
  function vertical(a, c, x, fromA, fromB, value, toLeft = false) {
    const u = Y(a), v = Y(c)
    const end = x + (toLeft ? -8 : 8)
    line(X(fromA), u, end, u)
    line(X(fromB), v, end, v)
    line(x, u, x, v, 'dim')
    if (u - v < String(value).length * 13 + 28) {
      line(x, v, x, v - 38)
      label(x - 9, v - 10, value, 'start', '', -90)
    } else label(x - 9, (u + v) / 2, value, 'middle', '', -90)
  }
  function leader([x, y], tx, ty, title, left = false) {
    const dx = left ? 1 : -1
    const width = title.length * 13 + 4
    line(tx, ty, tx + dx * width, ty)
    line(tx + dx * width, ty, X(x), Y(y), 'lead')
    label(tx, ty - 8, title, left ? 'start' : 'end')
  }
  label(40, 54, name, 'start', 'title')
  label(1080, 51, p.standard + '   ·   мм', 'end', 'sub')
  line(40, 80, 1080, 80)
  line(40, 774, 1080, 774)
  label(40, 812, foot ? 'Правая половина профиля' : 'Крановый рельс', 'start', 'sub')
  label(1080, 812, din ? 'Размеры до скругления кромок' : '≈ Расчёт по наклону полки', 'end', 'sub')
  const outline = points => out.push(`<path d="M${points.map(pos).join('L')}Z" fill="url(#sectionFill)" stroke="#12374d" stroke-width="3.8" stroke-linejoin="round"/>`)
  if (foot) {
    const cut = Math.min(421 / scale, spec.webY)
    const start = spec.points.findIndex(([, y]) => y <= cut)
    const [x0, y0] = spec.points[start - 1]
    const [x1, y1] = spec.points[start]
    const x = x0 + (x1 - x0) * (cut - y0) / (y1 - y0)
    outline([[0, cut], [x, cut], ...spec.points.slice(start)])
    line(origin, Y(cut) - 42, origin, base + 14, 'axis')
    line(X(s / 2), Y(cut), X(s / 2), base)
    if (p.b2) {
      line(X(s / 2), Y(f1), X(p.b2 / 2), Y(p.f2))
      line(X(p.b2 / 2), Y(p.f2), X(b / 2), Y(edge))
      const split = X(p.b2 / 2)
      line(split, Y(p.f2), split, Y(p.f2) - 47)
      label(split, Y(p.f2) - 58, mm(p.f2))
      line(split, Y(p.f2), split, base, 'dim')
      horizontal(0, p.b2 / 2, 716, 0, 0, mm(p.b2 / 2))
    } else {
      line(X(load), Y(f1), X(b / 2), Y(edge))
      if (!din) leader([b * .355, f1 - p.slope * b * .355], 858, 298, cr ? p.alpha + '°' : '1:4')
    }
    if (!p.b2) horizontal(0, b / 2, 716, 0, 0, mm(b / 2))
    horizontal(s / 2, b / 2, 660, 0, 0, mm((b - s) / 2))
    horizontal(0, s / 2, 660, 0, 0, mm(s / 2))
    vertical(0, f1, 84, 0, load, mm(f1), true)
    vertical(0, edge, 1055, b / 2, b / 2, toeHeight(p))
    if (!qu) {
      leader(spec.toe, 995, Y(edge) - 77, radius(p.toe))
      leader(spec.base, X(spec.base[0]) + 123, Math.max(130, Y(spec.base[1]) - 105), radius(p.lower))
      if (din) leader([b / 2 - .45, .45], 834, 562, 'R1,5', true)
    }
  } else {
    outline([...spec.points, ...spec.points.slice(1, -1).reverse().map(([x, y]) => [-x, y])])
    const z = Y(h)
    const reference = din ? p.h3 : qu ? 0 : p.h2 - p.slope * k / 2
    const twoWidths = cr && p.width !== k
    line(origin, z - 24, origin, base + 25, 'axis')
    horizontal(-k / 2, k / 2, z - (twoWidths ? 82 : 56), h - reference, h - reference, mm(k))
    if (twoWidths) horizontal(-p.width / 2, p.width / 2, z - 32, h, h, mm(p.width))
    vertical(0, h, 107, -b / 2, 0, mm(h), true)
    horizontal(-b / 2, b / 2, base + (p.b2 ? 110 : 66), 0, 0, mm(b))
    horizontal(-s / 2, s / 2, Y(spec.webY), spec.webY, spec.webY, mm(s))
    if (din) {
      vertical(h - p.h3, h, 903, k / 2, 0, mm(p.h3))
      vertical(h - p.h2, h, 990, s / 2, k / 2, mm(p.h2))
      line(X(s / 2), Y(h - p.h2), X(k / 2), Y(h - p.h3))
      if (p.b2) {
        vertical(0, p.f2, 963, p.b2 / 2, p.b2 / 2, mm(p.f2))
        horizontal(-p.b2 / 2, p.b2 / 2, base + 56, p.f2, p.f2, mm(p.b2))
      }
    } else if (cr) {
      line(origin, Y(h - p.h2), X(k / 2), Y(h - reference))
      vertical(h - p.h2, h, 1008, 0, 0, mm(p.h2))
      leader([s / 4, f1 - p.slope * s / 4], 847, Y(f1) - 65, p.alpha + '°')
    } else {
      line(X(s / 2) + 10, Y(p.center), 998, Y(p.center), 'axis')
      label(983, Y(p.center) - 13, 'Центр тяжести', 'end', 'sub')
      vertical(0, p.center, 1018, b / 2, s / 2, mm(p.center))
      leader([b * .37, f1 - p.slope * b * .37], 884, Y(f1) - 54, '1:4')
    }
    if (!qu) {
      leader([-spec.top[0], spec.top[1]], 169, z + 38, radius(p.top), true)
      leader([-spec.head[0], spec.head[1]], 169, Y(spec.head[1]) + (din ? 20 : 26), radius(p.lip), true)
      leader(spec.neck, din ? 853 : 906, Y(spec.neck[1]) + (din ? 25 : 39), radius(p.upper))
      if (p.web) leader([-spec.webPoint[0], spec.webPoint[1]], 184, Y(spec.webPoint[1]) + 13, radius(p.web), true)
      if (p.crown && p.code !== 'CR175') leader([k * .16, h - (k * .16) ** 2 / (2 * p.crown)], din ? 870 : 892, z + 40, radius(p.crown))
    }
    if (!din) line(origin, Y(f1), X(b / 2), Y(edge))
    vertical(0, f1, 173, -b / 2, -load, mm(f1), true)
    vertical(0, edge, din ? 1049 : 930, b / 2, b / 2, toeHeight(p))
  }
  return out.join('\n') + '\n</svg>\n'
}

for (const p of railSpecs) {
  const file = 'public/drawings/rels-' + p.code.toLowerCase()
  await writeFile(file + '.svg', draw(p, false))
  await writeFile(file + '-podoshva.svg', draw(p, true))
}
