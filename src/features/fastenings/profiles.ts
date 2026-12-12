// На странице чертежей и в модели один и тот же контур. Масштаб исходного SVG произвольный.
export function readContour(svg: string, height: number) {
  const path = svg.match(/<path\s+d="M([0-9.,\s]+)Z"/)?.[1]
  if (!path) throw new Error('В чертеже нет контура профиля')
  const points = path
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split(',').map(Number))
  if (points.length < 30 || points.some((p) => p.length !== 2 || !p.every(Number.isFinite)))
    throw new Error('Повреждён контур рельса')
  const x = points.map((p) => p[0]),
    y = points.map((p) => p[1])
  const axis = (Math.min(...x) + Math.max(...x)) / 2
  const bottom = Math.max(...y),
    scale = height / (bottom - Math.min(...y))
  return points.map(([u, v]) => [(u - axis) * scale, (bottom - v) * scale])
}

async function load(id: number, h: number) {
  const res = await fetch('/drawings/rels-r' + id + '-kontur.svg')
  if (!res.ok) throw new Error('Контур временно недоступен')
  return readContour(await res.text(), h)
}

export async function profiles() {
  const [light, heavy] = await Promise.all([load(50, 152), load(65, 180)])
  return { 50: light, 65: heavy }
}
