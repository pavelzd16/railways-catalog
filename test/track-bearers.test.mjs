import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { bearerDesign } from '../src/entities/track3d/bearers.ts'

function design(sku, family = 'wood') {
  const model = bearerDesign({
    sku, family, condition: 'new', title: 'Брус',
    subcategorySlug: family === 'wood' ? 'brus-perevodnoj' : 'brus-zhelezobetonnyj',
  })
  assert.ok(model.facts.length >= 2 && model.facts.length <= 5 && model.note)
  assert.ok(model.views.length >= 2 && model.views.length <= 3)
  return model
}

function dimensions(group) {
  const bounds = new Box3().setFromObject(group)
  assert.ok(!bounds.isEmpty())
  const size = bounds.getSize(new Vector3()).toArray()
  assert.ok(size.every(value => Number.isFinite(value) && value > 0))
  return size.map(value => Math.round(value * 1000))
}

const kits = [
  ['А1', 'TM-0093', 'TM-0094', 170, 5500],
  ['А2', 'TM-0095', 'TM-0096', 137, 5500],
  ['А3', 'TM-0097', 'TM-0098', 80, 5500],
  ['А4', 'TM-0099', 'TM-0100', 68, 5250],
  ['Б1', 'TM-0101', 'TM-0102', 75, 5500],
  ['Б2', 'TM-0103', 'TM-0104', 63, 5250],
]

test('В каждом штабеле фактическое число брусьев нужного типа, длины с шагом 250 мм', () => {
  for (const [name, first, second, count, longest] of kits) {
    for (const sku of [first, second]) {
      const model = design(sku)
      assert.ok(model.facts.flat().join(' ').includes(name))
      const stack = model.views[0].build()
      assert.equal(stack.children.length, count)
      const lengths = stack.children.map(piece => {
        const [length, height, width] = dimensions(piece)
        assert.deepEqual([height, width], sku === first ? [180, 260] : [160, 250])
        assert.equal(length % 250, 0)
        return length
      })
      assert.equal(Math.max(...lengths), longest)
      assert.equal(Math.min(...lengths), 3000)
      if (name === 'А4') assert.equal(lengths.filter(mm => mm === 3000).length, 17)
    }
  }
})

function inspect(view) {
  const group = view.build()
  assert.ok(group.isGroup && view.description && view.camera.every(Number.isFinite))
  const maps = new Set()
  group.traverse(object => {
    if (!object.isMesh) return
    const { position, uv } = object.geometry.attributes
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(uv.array.every(Number.isFinite))
    for (const material of [object.material].flat()) {
      if (material.map) maps.add(material.map)
    }
  })
  assert.ok(maps.size > 0, 'У материала должна быть фактура')
  return { size: dimensions(group), maps }
}

test('Древесина и торец видны отдельно, текстуры создаются заново при открытии', () => {
  for (const [, first, second] of kits) {
    for (const sku of [first, second]) {
      const [stack, single, detail] = design(sku).views
      const { maps } = inspect(stack)
      const beam = inspect(single)
      assert.deepEqual(beam.size, sku === first ? [3000, 180, 260] : [3000, 160, 250])
      assert.ok(beam.maps.size >= 2)
      const close = inspect(detail)
      assert.ok(close.size[0] < 1000)
      for (const map of inspect(single).maps) assert.ok(!beam.maps.has(map) && !maps.has(map))
    }
  }
})

test('Флюгарочный брус — отдельное изделие длиной 4,5 м для ручного перевода', () => {
  const model = design('TM-0924')
  assert.match(model.facts.flat().join(' '), /ручн/i)
  const [whole, detail] = model.views.map(inspect)
  assert.equal(whole.size[0], 4500)
  assert.ok(detail.size[0] < 1000)
  assert.match(model.note, /сечени/i)
})

test('Четыре железобетонных основания различаются раскладкой, показаны отдельный брус и площадка', () => {
  const layouts = new Set()
  for (const [sku, mark] of [['TM-0111', '1/6'], ['TM-0114', '1/9'], ['TM-0126', '1/11'], ['TM-0923', '2884']]) {
    const model = design(sku, 'concrete')
    assert.ok(model.facts.flat().includes(mark))
    assert.match(model.note, /условн/i)
    const [set, beam, detail] = model.views.map(inspect)
    layouts.add(set.size.join(','))
    assert.ok(set.size[2] > beam.size[2] * 5)
    assert.ok(beam.size[0] > 2000 && beam.size[0] < 6000)
    assert.ok(detail.size[0] < 1000)
  }
  assert.equal(layouts.size, 4)
})
