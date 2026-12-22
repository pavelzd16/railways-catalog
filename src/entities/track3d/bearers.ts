import { ExtrudeGeometry, Group, Mesh, Shape } from 'three'
import { timberMaterials } from './bearerTextures.ts'
import { concreteDesign } from './bearerConcrete.ts'
import type { TrackDesign, TrackItem } from './types.ts'

// Число брусьев каждой длины от 3 м с шагом 0,25 м. А2–А4 — ГОСТ 8816-2014,
// табл. А.1. Обозначения А1/Б1/Б2 из каталога — прежняя таблица 2 ГОСТ 8816-70.
export const kits = [
  { name: 'А1', sku: ['TM-0093', 'TM-0094'], mark: 'Р65 · 1/22', counts: [16,39,21,16,14,12,10,10,11,10,11], legacy: true },
  { name: 'А2', sku: ['TM-0095', 'TM-0096'], mark: 'Р65 · 1/18', counts: [31,16,17,12,11,9,9,8,9,8,7] },
  { name: 'А3', sku: ['TM-0097', 'TM-0098'], mark: 'Р65 · 1/11', counts: [16,10,8,7,5,6,8,5,5,6,4] },
  { name: 'А4', sku: ['TM-0099', 'TM-0100'], mark: 'Р65 · 1/9', counts: [17,10,8,4,6,5,6,4,4,4] },
  { name: 'Б1', sku: ['TM-0101', 'TM-0102'], mark: 'Р50 · 1/11', counts: [16,8,7,8,4,6,7,5,5,6,3], legacy: true },
  { name: 'Б2', sku: ['TM-0103', 'TM-0104'], mark: 'Р43, Р50 · 1/9', counts: [17,7,7,5,3,4,7,4,5,4], legacy: true },
]

export function timber(lengths: number[], first: boolean, stack: boolean) {
  // Обрезной брус, вид А по таблице 1. У верхней пласти оставлен обзол.
  const height = first ? 0.18 : 0.16
  const half = first ? 0.13 : 0.125
  const top = first ? 0.1 : 0.0875
  const edge = first ? 0.13 : 0.12
  const section = new Shape()
    .moveTo(-half, 0).lineTo(half, 0).lineTo(half, edge)
    .quadraticCurveTo(half - 0.008, height - 0.018, top, height)
    .lineTo(-top, height)
    .quadraticCurveTo(-half + 0.008, height - 0.018, -half, edge)
    .closePath()

  const group = new Group()
  const columns = Math.ceil(Math.sqrt(lengths.length * 1.3))
  const materials = Array.from({ length: stack ? 5 : 1 }, (_, i) => timberMaterials(i))
  const shapes = new Map<number, ExtrudeGeometry>()
  lengths.forEach((length, i) => {
    let shape = shapes.get(length)
    if (!shape) {
      const bevel = 0.003
      shape = new ExtrudeGeometry(section, {
        depth: length - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
        bevelOffset: -bevel, bevelSegments: 2, curveSegments: 4,
      }).rotateY(Math.PI / 2).translate(bevel - length / 2, 0, 0)
      const { uv, position, normal } = shape.attributes
      const ends = shape.groups[0].count
      for (let j = 0; j < position.count; j++) {
        const x = position.getX(j), y = position.getY(j), z = position.getZ(j)
        if (j < ends) uv.setXY(j, z / 0.29 + 0.5, y / 0.29 + 0.19)
        else {
          const cross = Math.abs(normal.getY(j)) > 0.65 ? z + 0.13 : y + 0.26
          uv.setXY(j, (x + length / 2) / 2, cross / 0.5)
        }
      }
      shapes.set(length, shape)
    }
    const beam = new Mesh(shape, materials[(i * 3 + Math.floor(i / columns)) % materials.length])
    if (stack) beam.position.set((length - lengths[0]) / 2, Math.floor(i / columns) * height, (i % columns) * (2 * half + 0.009))
    beam.castShadow = beam.receiveShadow = true
    group.add(beam)
  })
  return group
}

function timberEnd(first: boolean): TrackDesign['views'][number] {
  return {
    title: 'Торец', description: 'Фрагмент бруса. На торце видны годичные кольца и сужение к верхней пласти.',
    camera: [2.4, 0.85, 0.95], build: () => timber([0.38], first, false),
  }
}

export function bearerDesign(item: TrackItem): TrackDesign {
  if (item.family === 'concrete') return concreteDesign(item.sku)
  if (item.sku === 'TM-0924') return {
    facts: [['Длина', '4,5 м'], ['Материал', 'Пропитанная древесина'], ['Назначение', 'Ручной переводной механизм']],
    note: 'Сечение показано условно. Механизм и крепёж на модели не показаны.',
    views: [
      {
        title: 'Флюгарочный брус', description: 'Удлинённый брус служит основанием для переводного механизма сбоку от пути.',
        camera: [1.65, 0.9, 1.15], build: () => timber([4.5], true, false),
      },
      timberEnd(true),
    ],
  }

  const kit = kits.find(k => k.sku.includes(item.sku))
  if (!kit) throw new Error('Нет модели для ' + item.sku)
  const first = kit.sku[0] === item.sku
  const lengths = kit.counts.flatMap((count, i) => Array<number>(count).fill(3 + 0.25 * i)).reverse()
  return {
    facts: [
      ['Комплект', kit.name], ['Перевод', kit.mark], ['Количество', lengths.length + ' шт.'],
      ['Тип', first ? '1' : '2'], ['Толщина', first ? '180 мм' : '160 мм'],
    ],
    note: kit.legacy
      ? 'Число брусьев по карточке. Длины показаны для примера по прежнему ГОСТ 8816-70. Точный состав зависит от проекта.'
      : 'Распределение длин по таблице А.1 ГОСТ 8816-2014. Показан один из вариантов сечения. Раскладка на пути зависит от проекта.',
    views: [
      {
        title: 'Комплект', description: 'Штабель по длине брусьев. Самые длинные находятся в нижнем ряду.',
        camera: [1, 0.73, 1.48], build: () => timber(lengths, first, true),
      },
      {
        title: 'Один брус', description: 'Пропитанная древесина. Пример бруса длиной 3 м.',
        camera: [1.32, 0.75, 1.34], build: () => timber([3], first, false),
      },
      timberEnd(first),
    ],
  }
}
