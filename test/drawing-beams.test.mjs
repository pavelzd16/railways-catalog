import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Vector3, Raycaster } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { beamConnections, craneResult, clipFor } from '../src/features/connections/crane-options.ts'
import { buildBeam } from '../src/features/connections/beam.ts'
import { connectionsFor } from '../src/features/connections/options.ts'
import { searchDrawings } from '../src/entities/drawings/library.ts'

test('Планки У и П. Четыре сочетания, по два исполнения прижимной планки', () => {
  for (const [mark, stop, press, axis] of [[70,'У1','П1',95], [80,'У1','П2',100], [100,'У2','П1',110], [120,'У3','П1',120]]) {
    const matches = connectionsFor('rels-kr' + mark)
    assert.deepEqual(matches.map(c => c.version), [1,2])
    for (const c of matches) assert.deepEqual([c.pair.stop, c.pair.press, c.pair.axis], [stop, press, axis])
  }
  assert.deepEqual(searchDrawings('У-1', '').map(d => d.code), ['КР70','КР80'])
  assert.deepEqual(searchDrawings('П2', '').map(d => d.code), ['КР80'])
  assert.deepEqual(searchDrawings('У3 + П1', '').map(d => d.code), ['КР120'])
  assert.equal(craneResult('rels-kr100', 'У2').part, 'stop')
  assert.equal(craneResult('rels-a100', '1120/21/38').scene.clip.mount, 'welded')
})

test('Условия для эластичных прижимов совпадают с таблицами каталога', async () => {
  const { items } = JSON.parse(await readFile(new URL('../src/pages/catalog/model/crane-fastener-fit.json', import.meta.url)))
  assert.equal(new Set(beamConnections.map(c => c.id)).size, 70)
  assert.equal(new Set(beamConnections.map(c => c.slug)).size, 14)
  assert.equal(new Set(connectionsFor('rels-a100').map(c => c.clip.code)).size, 6)
  for (const c of beamConnections.filter(c => c.kind === 'clip')) {
    const item = items.find(row => row.code === c.clip.code && row.brand === c.clip.brand)
    const condition = (c.withPad ? 'with' : 'without') + (c.nose ? ' ' + c.nose : '')
    assert.ok(item.tables.some(t => t.groups[condition]?.includes(c.rail)), c.id)
    assert.equal(item.type, c.clip.mount)
  }
  assert.ok(!connectionsFor('rels-a100').some(c => c.clip.code === '1120/21/38' && c.withPad))
  assert.deepEqual(connectionsFor('rels-kr140'), [])
  assert.deepEqual(connectionsFor('rels-mrs125'), [])
})

test('Sinchold — четыре прижима A120, выбор вставки и ссылки для подбора', () => {
  const clips = beamConnections.filter(c => c.kind === 'clip' && c.clip.brand === 'Sinchold')
  assert.equal(clips.length, 35)
  assert.equal(new Set(clips.map(c => c.slug)).size, 7)
  const rail = clips.filter(c => c.rail === 'A120')
  assert.equal(rail.length, 8)
  for (const mount of ['bolted','welded']) {
    for (const bolts of [1,2]) {
      const pair = rail.filter(c => c.clip.mount === mount && c.clip.bolts === bolts)
      assert.deepEqual(pair.map(c => c.nose), ['H','S'])
      assert.equal(pair[0].parts.find(p => p.id === 'bolt').count, 2 * bolts)
    }
  }
  assert.equal(searchDrawings('Синшолд','').length, 7)
  assert.equal(searchDrawings('Sinchold 3224/15/45','').length, 4)
  assert.equal(craneResult('rels-a120','Sinchold').scene.clip.code,'3124/15/42')
  assert.equal(craneResult('rels-a120','9220/20/45').scene.clip.mount,'welded')
  assert.equal(clipFor('rels-a100','sinchold-9220-20-45','with').nose, 'Q')
  assert.equal(clipFor('rels-a100','sinchold-9220-20-45','without'), undefined)
})

test('Геометрия всех сборок. Сквозные пазы, комплектность и опора рельса', async () => {
  const cache = new Map()
  for (const c of beamConnections) {
    if (!cache.has(c.slug)) {
      const file = await readFile(new URL('../public/drawings/' + c.slug + '.glb', import.meta.url))
      cache.set(c.slug, (await new GLTFLoader().parseAsync(new Uint8Array(file).buffer, '')).scene)
    }
    const root = buildBeam(c, cache.get(c.slug).clone())
    root.updateMatrixWorld(true)
    const nodes = []
    root.traverse(node => { if (node.userData.part) nodes.push(node) })
    const parts = id => nodes.filter(p => p.userData.part === id)
    assert.deepEqual(new Set(nodes.map(n => n.userData.part)), new Set(c.parts.map(p => p.id)), c.id)
    const base = parts('beam')[0]
    const rail = new Box3().setFromObject(parts('rail')[0])
    const surface = new Box3().setFromObject(c.withPad ? parts('pad')[0] : base)
    assert.ok(Math.abs(rail.min.y - surface.max.y) < .00001, c.id)
    const fasteners = parts('bolt')
    const plate = c.kind === 'plates'
    assert.equal(fasteners.length, plate || c.clip.bolts === 2 ? 4 : 2)
    assert.equal(parts('nut').length, fasteners.length * (plate ? 2 : 1))
    const holes = plate ? [...parts('stop'), ...parts('press'), base] : [...parts('cap'), ...parts('base')]
    if (!plate && c.clip.mount === 'bolted') holes.push(base)
    for (const b of fasteners) {
      const p = b.children[1].getWorldPosition(new Vector3())
      if (plate) {
        assert.equal(Math.round(Math.abs(p.x)*1000), c.pair.axis)
        assert.equal(Math.round(Math.abs(p.z)*1000), 40)
      }
      const wide = !plate && c.clip.brand === 'Sinchold' && c.clip.mount === 'bolted'
      if (wide) {
        assert.equal(Math.round((Math.abs(p.x)-rail.max.x)*1000), 33)
        assert.equal(Math.round(Math.abs(p.z)*1000), c.clip.bolts === 2 ? 40 : 0)
      }
      const r = plate || wide ? .012 : .010
      for (const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]) {
        const ray = new Raycaster(new Vector3(p.x+dx,.5,p.z+dz), new Vector3(0,-1,0))
        assert.equal(ray.intersectObjects(holes, true).length, 0, c.id + ' — ось болта')
      }
    }
    if (!plate && c.clip.brand === 'Sinchold') {
      assert.equal(Math.round(rail.min.y*1000), c.withPad ? 7 : 0)
      if (c.clip.mount === 'welded') {
        for (const node of fasteners) assert.deepEqual(node.userData.explode, [0,0,0])
      } else {
        assert.equal(parts('washer').length, fasteners.length)
      }
    }
    for (const anchor of [...parts('base'), ...parts('stop')]) assert.deepEqual(anchor.userData.explode, [0,0,0])
    for (const mesh of nodes) assert.ok(!new Box3().setFromObject(mesh).isEmpty(), c.id)
  }
})
