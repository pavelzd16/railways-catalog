import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial,
  MirroredRepeatWrapping, SRGBColorSpace,
} from 'three'

// Кэшируем только пиксели. У каждой сцены свои текстуры и материалы.
type Pattern = (x: number, y: number, random: number) => number
const pixels = new Map<Pattern, Uint8Array>()

function texture(pattern: Pattern, w: number, h: number, rgb: number[]) {
  let data = pixels.get(pattern)
  if (!data) {
    const bytes = new Uint8ClampedArray(w * h * 4)
    let seed = 127
    for (let i = 0; i < w * h; i++) {
      seed = Math.imul(1664525, seed) + 1013904223 >>> 0
      const light = pattern((i % w) / w, Math.floor(i / w) / h, seed / 4294967296)
      for (let c = 0; c < 3; c++) bytes[4 * i + c] = rgb[c] * light
      bytes[4 * i + 3] = 255
    }
    data = new Uint8Array(bytes.buffer)
    pixels.set(pattern, data)
  }

  const map = new DataTexture(data, w, h)
  map.wrapS = map.wrapT = MirroredRepeatWrapping
  map.colorSpace = SRGBColorSpace
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// Продольные волокна огибают сучки. Поперечный спил имеет свой рисунок колец.
function grain(u: number, v: number, random: number) {
  const x = (u - 0.41) * 4
  const y = v - 0.37
  const r = Math.hypot(x, y)
  const bend = 0.8 * y * Math.exp(-r * r * 95)
  const fibre = v + bend + 0.006 * Math.sin(u * 9 + v * 11) + 0.0014 * Math.sin(u * 19 + 27 * v)
  const latewood = Math.sin(fibre * 270 + 4 * Math.sin(fibre * 24 + 3 * u))
  const streak = Math.sin(fibre * 853 + 1.7 * Math.sin(fibre * 77 + u * 13))
  const knot = Math.exp(-r * r * 1300) * (0.6 + 0.4 * Math.sin(r * 530))
  return 1.03 + 0.12 * Math.sin(fibre * 21 + u * 3) + 0.065 * Math.sin(fibre * 135)
    + 0.1 * streak - 0.21 * Math.max(0, latewood) ** 8 - knot + 0.25 * (random - 0.5)
}

function rings(u: number, v: number, random: number) {
  const x = u - 0.45
  const y = v - 0.41
  const angle = Math.atan2(y, x)
  const r = Math.hypot(x, y) * (1 + 0.021 * Math.sin(5 * angle) + 0.015 * Math.sin(9 * angle))
  const ring = Math.sin(412 * r + 2.3 * Math.sin(54 * r) + 1.2 * Math.sin(90 * r))
  const rays = Math.sin(137 * angle + 4 * Math.sin(21 * angle))
  return 1.08 - 0.18 * r + 0.05 * rays - 0.36 * Math.max(0, ring) ** 4 + 0.44 * (random - 0.5)
}

// Смешиваем пятна цементного камня и зёрна заполнителя на разных масштабах.
function mottling(x: number, y: number) {
  const a = Math.floor(x), b = Math.floor(y)
  const u = x - a, v = y - b
  function spot(i: number, j: number) {
    const n = Math.sin(i * 19.7 + j * 63.8) * 29561.43
    return n - Math.floor(n) - 0.5
  }
  return (1 - v) * ((1 - u) * spot(a, b) + u * spot(a + 1, b))
    + v * ((1 - u) * spot(a, b + 1) + u * spot(a + 1, b + 1))
}

function aggregate(x: number, y: number, random: number) {
  const clouds = 0.16 * mottling(9 * x, 9 * y) + 0.17 * mottling(42 * x, 42 * y)
  const grains = 0.23 * mottling(154 * x, 154 * y)
  const pores = random < 0.016 ? 0.41 : 0
  return 1 + clouds + grains + 0.32 * (random - 0.5) - pores
}

export function concreteMaterial() {
  const map = texture(aggregate, 512, 512, [132, 131, 126])
  return new MeshStandardMaterial({
    map, bumpMap: map, bumpScale: 0.004, vertexColors: true, roughness: 0.95,
  })
}

export function timberMaterials(variant: number) {
  const color = [0xffffff, 0xddd4cb, 0xf2f2ef, 0xebddd6, 0xfff8ea][variant]
  const end = texture(rings, 256, 256, [88, 63, 47])
  const side = texture(grain, 1024, 256, [69, 49, 37])
  end.offset.set(0.083 * variant, 0.051 * variant)
  side.offset.set(0.31 * variant, 0.23 * variant)
  return [end, side].map(map => new MeshStandardMaterial({
    color, map, bumpMap: map, bumpScale: 0.002, roughness: 0.81,
  }))
}
