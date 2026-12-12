import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Vector3, Raycaster } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { drawings } from '../src/entities/drawings/data.ts'
import { connectionsFor, initialPart } from '../src/features/connections/options.ts'
import { buildJoint } from '../src/features/connections/build.ts'

const examples = ['rels-r50', 'rels-r65', 'rels-r75'].flatMap(slug => connectionsFor(slug))
const joints = examples.filter(c => c.kind === 'joint')

test('Сочетания ограничены маркой рельса, сверлением и типом крепежа', () => {
  assert.equal(new Set(examples.map(c => c.id)).size, 14)
  assert.equal(joints.length, 5)
  assert.equal(drawings.filter(d => connectionsFor(d.slug).length > 0).length, 34)
  for (const slug of ['rels-r50', 'rels-r65']) {
    const list = connectionsFor(slug, true)
    assert.ok(list.length && list.every(c => c.kind === 'support'))
  }
  assert.deepEqual(connectionsFor('rels-r75').map(c => c.plate), ['nakladka-1r65', 'nakladka-2r65'])
  assert.deepEqual(connectionsFor('rels-kr140'), [])
  assert.deepEqual(connectionsFor('gaika-m22'), [])
  assert.deepEqual(connectionsFor('bolt-m24x150').map(c => c.rail), ['Р50'])
  assert.deepEqual(connectionsFor('nakladka-1r65').map(c => c.rail), ['Р65', 'Р75'])
  for (const d of drawings) {
    for (const c of connectionsFor(d.slug)) {
      assert.ok(c.parts.some(p => p.id === initialPart(c, d.slug)), d.slug)
      assert.ok(c.parts.every(p => p.count > 0))
    }
  }
})

async function glb(id) {
  const data = await readFile(new URL('../public/drawings/' + id + '.glb', import.meta.url))
  return (await new GLTFLoader().parseAsync(new Uint8Array(data).buffer, '')).scene
}

for (const c of joints) {
  test(c.title + ' — сквозные отверстия и расположение крепежа', async () => {
    const files = await Promise.all([c.end, c.plate, c.bolt, c.nut].map(glb))
    const root = buildJoint(c, ...files)
    const parts = id => root.children.filter(node => node.userData.part === id)
    root.updateMatrixWorld(true)
    for (const p of c.parts) assert.equal(parts(p.id).length, p.count, p.id)
    const sides = [...parts('rail'), ...parts('plates')]
    const end = new Box3().setFromObject(parts('rail')[0])
    assert.ok(end.max.x < 0 && end.max.x > -.01)
    assert.equal(Math.round(end.max.y * 1000), { Р50: 152, Р65: 180, Р75: 192 }[c.rail])
    for (const [i, bolt] of parts('bolts').entries()) {
      const centre = bolt.getWorldPosition(new Vector3())
      assert.equal(Math.sign(centre.z), i % 2 ? 1 : -1)
      for (const item of [parts('washers')[i], parts('nuts')[i]]) {
        const p = item.getWorldPosition(new Vector3())
        assert.equal(p.x, centre.x)
        assert.equal(p.y, centre.y)
        assert.equal(Math.sign(p.z), -Math.sign(centre.z))
      }
      // Проверяем сетки, а не только метаданные GLB.
      const radius = c.rail === 'Р50' ? .012 : .0135
      for (const [dx, dy] of [[0,0], [radius,0], [-radius,0], [0,radius], [0,-radius]]) {
        const ray = new Raycaster(new Vector3(centre.x + dx, centre.y + dy, .5), new Vector3(0,0,-1))
        assert.equal(ray.intersectObjects(sides, true).length, 0)
      }
    }
    const meta = files[1].children[0].children[0].userData
    meta.centresMm[0] += 5
    assert.throws(() => buildJoint(c, ...files), /Оси/)
  })
}
