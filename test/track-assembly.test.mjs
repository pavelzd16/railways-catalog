import { test } from 'node:test'
import assert from 'node:assert/strict'
import { trackItems } from '../src/entities/track3d/catalog.ts'
import { layout } from '../src/entities/track3d/layout.ts'
import { assembly } from '../src/entities/track3d/assembly.ts'
import { viewpoints } from '../src/entities/track3d/views.ts'

const kits = trackItems.filter(item => item.family !== 'turnout')
const turnouts = trackItems.filter(item => item.family === 'turnout')

test('Для каждого нового артикула заданы ракурсы и опоры под всеми рельсами', () => {
  assert.equal(kits.length, 17)
  assert.equal(turnouts.length, 49)
  assert.throws(() => layout({ ...kits[0], condition: 'used' }))
  for (const item of trackItems) {
    const data = layout(item)
    const views = viewpoints(data).map(v => v.id)
    assert.equal(views[0], data.isKit ? 'wood' : data.p.layout === 'diamond' ? 'frog' : 'blade')
    assert.ok(views.includes('all'))
    assert.ok(Number.isFinite(data.frogZ))
    if (!data.isKit) {
      assert.equal(views.includes('blade'), data.p.layout !== 'diamond')
      assert.equal(views.includes('frog'), data.p.layout !== 'trap')
      assert.ok(views.includes('fastener'))
    }
    for (const row of data.rows) {
      assert.ok(row.seats.length && row.x > 0 && row.x < data.p.length)
      for (const seat of row.seats) {
        assert.ok(row.length/2 - Math.abs(seat - row.z) > .25, item.sku)
      }
    }
  }
})

test('Укладка деревянных и железобетонных брусьев, поэтапная сборка и снятие рельсов', () => {
  for (const item of kits) {
    const data = layout(item)
    const model = assembly(data)
    const [deck, metal] = model.root.children
    const pieces = deck.children.slice(0, data.rows.length)
    assert.equal(metal.visible, false)
    model.lay(.5, true)
    assert.equal(pieces.filter(b => b.visible).length, 1)
    assert.ok(pieces[0].position.y > model.ground)
    model.lay(data.rows.length, false)
    assert.ok(pieces.every(b => b.visible && b.position.y === model.ground))
    const stages = metal.children.filter(part => part.isGroup)
    assert.equal(stages.length, data.steps.length)
    stages.forEach((stage, i) => {
      assert.ok(stage.children.length, item.sku + ' ' + data.steps[i])
      model.placeSteel(i + .5)
      assert.equal(stages.filter(part => part.visible).length, i + 1)
      assert.ok(stage.position.y > 0)
    })
    model.placeSteel(stages.length)
    assert.ok(metal.visible && stages.every(part => part.position.y === 0))
    model.placeSteel(0)
    assert.ok(!metal.visible && pieces.every(b => b.visible))
    model.finish()
  }
})

test('Особые исполнения сохраняют различия при просмотре', () => {
  const get = sku => layout(trackItems.find(item => item.sku === sku))
  assert.equal(get('TM-0093').rows.length, 170)
  assert.equal(get('TM-0100').thickness, .16)
  assert.equal(get('TM-0099').rows.at(-1).length, 5.25)
  assert.equal(get('TM-0924').rows.length, 1)
  assert.equal(get('TM-0923').steps.length, 4)
  assert.equal(get('TM-0255').p.layout, 'slip')
  assert.equal(get('TM-0268').rows[0].x, get('TM-0268').rows[1].x)
  assert.equal(get('TM-0274').plan.rails.filter(r => r.part === 'stub').length, 4)
})
