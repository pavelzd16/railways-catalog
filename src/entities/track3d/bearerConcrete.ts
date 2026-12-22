import { ExtrudeGeometry, Float32BufferAttribute, Group, Mesh, Path, Shape } from 'three'
import { concreteMaterial } from './bearerTextures.ts'
import type { TrackDesign } from './types.ts'

// Примеры нескольких длин из серий 2628, 2215 и 1740 (ОСТ 32.134-99, прил. Б).
// В карточках нет номера проекта перевода. Раскладка сокращена для обзора.
export const sets = {
  'TM-0111': { mark: '1/6', lengths: [3, 3.22, 3.48, 3.78, 4.1, 4.46, 4.8, 5.18, 5.36] },
  'TM-0114': { mark: '1/9', lengths: [3, 3.1, 3.3, 3.5, 3.7, 4, 4.3, 4.6, 4.9, 5.2, 5.4] },
  'TM-0126': { mark: '1/11', lengths: [3, 3.1, 3.2, 3.3, 3.5, 3.7, 3.9, 4.1, 4.4, 4.7, 4.9, 5.1, 5.3, 5.4] },
  'TM-0923': { mark: '2884', lengths: [2.7, 2.7, 2.9, 3, 3, 2.9, 2.7, 2.7] },
}

type Beam = { length: number; seats: number[]; offset: number }

function layout({ mark, lengths }: { mark: string; lengths: number[] }): Beam[] {
  return lengths.map((length, i) => {
    if (mark === '2884') {
      // На сбрасывающей стрелке нет длинного ряда под расходящиеся пути.
      const offset = 2.7 - length
      return { length, offset, seats: [0.55 - offset, 2.15 - offset + 0.015 * i] }
    }

    const spread = length - 2.7
    const seats = [0.55, 2.15 + spread]
    if (spread > 0.5) {
      seats.push(2.15)
      if (Math.abs(spread - 1.6) > 0.48) seats.push(0.55 + spread)
    }
    // Для симметричного перевода 1/6 брусья расходятся в обе стороны.
    return { length, seats: seats.sort((a, b) => a - b), offset: mark === '1/6' ? -spread / 2 : 0 }
  })
}

const level = 0.185

// Трапециевидный корпус, углубления и парные отверстия площадок типа I.
// Форма по мотивам рис. 4 ГОСТ 32942-2022, координаты закладных условны.
function cast(shape: Shape, height: number, base: number, halfWidth: number, bevel: number) {
  const geometry = new ExtrudeGeometry(shape, {
    depth: height - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
    bevelOffset: -bevel, bevelSegments: 2, curveSegments: 8,
  }).rotateX(-Math.PI / 2).translate(0, base + bevel, 0)
  const { position, normal, uv } = geometry.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const bore = base === 0 && Math.abs(z) < 0.055 && Math.abs(normal.getY(i)) < 0.99
    const shade = bore ? 0.045 + 0.4 * (y / level) ** 10 : 0.76 + y
    colors.push(shade, shade, shade)
    if (Math.abs(z) > halfWidth - 0.02) position.setZ(i, z - Math.sign(z) * (y - base) * 0.115)
    const u = Math.abs(normal.getX(i)) > 0.7 ? z : x
    const v = Math.abs(normal.getY(i)) > 0.7 ? z : y
    uv.setXY(i, u * 1.5, v * 1.5)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function rectangle(start: number, end: number, halfWidth: number) {
  return new Shape().moveTo(start, -halfWidth).lineTo(end, -halfWidth)
    .lineTo(end, halfWidth).lineTo(start, halfWidth).closePath()
}

export function concrete(rows: Beam[], installed = false) {
  const group = new Group()
  const material = concreteMaterial()
  rows.forEach(({ length, seats, offset }, i) => {
    const beam = new Group()
    const base = rectangle(0, length, 0.15)
    // Installed holes are covered by plates. Keep full bores for the individual part.
    for (const seat of (installed ? [] : seats)) {
      for (const delta of [-0.155, 0.155]) {
        base.holes.push(new Path().absarc(seat + delta, 0, 0.023, 0, 2 * Math.PI, true))
      }
    }
    beam.add(new Mesh(cast(base, level, 0, 0.15, 0.008), material))
    // Бетонные упоры над плоскостью подрельсовых площадок.
    let start = 0.01
    const gap = installed ? .228 : .21
    for (const end of [...seats.map(x => x - gap), length - 0.01]) {
      if (end > start + 0.04) {
        const shoulder = rectangle(start, end, 0.12)
        beam.add(new Mesh(cast(shoulder, 0.025, level, 0.12, 0.006), material))
      }
      start = end + gap * 2
    }
    beam.position.set(offset, 0, i * 0.46)
    group.add(beam)
  })
  group.traverse(part => {
    part.castShadow = part.receiveShadow = true
  })
  return group
}

export function concreteDesign(sku: string): TrackDesign {
  const set = sets[sku as keyof typeof sets]
  if (!set) throw new Error('Нет модели для ' + sku)
  const rows = layout(set)
  const derail = set.mark === '2884'
  return {
    facts: derail
      ? [['Проект', '2884'], ['Назначение', 'Сбрасывающая стрелка'], ['Материал', 'Железобетон']]
      : [['Рельс', 'Р65'], ['Марка крестовины', set.mark], ['Материал', 'Железобетон']],
    note: 'Показана часть комплекта. Длины, сечение и места крепления условны. Точные данные указаны в эпюре проекта.',
    views: [
      {
        title: 'Раскладка',
        description: derail ? 'Брусья разной длины для сбрасывающей стрелки проекта 2884.'
          : set.mark === '1/6' ? 'Пример симметричного перевода. Длина брусьев растёт в обе стороны от оси.'
          : 'Пример одностороннего перевода. Чем дальше расходятся пути, тем длиннее брусья.',
        camera: [0.55, 1.4, 1], build: () => concrete(rows),
      },
      {
        title: 'Один брус', description: 'Подрельсовые площадки с парными отверстиями для крепления.',
        camera: [1.12, 0.91, 1.45], build: () => concrete([rows[Math.floor(rows.length / 2)]]),
      },
      {
        title: 'Площадка', description: 'Фрагмент у торца. Видны упорные кромки и два отверстия под закладные болты.',
        camera: [-0.79, 1.14, 1.25], build: () => concrete([{ length: 0.85, offset: 0, seats: [0.55] }]),
      },
    ],
  }
}
