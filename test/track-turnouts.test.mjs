import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { turnoutDesign } from '../src/entities/track3d/turnouts.ts'

const design = number => turnoutDesign({
  sku: 'TM-' + String(number).padStart(4, '0'),
  family: 'turnout', condition: 'new',
})

test('Узкая колея и спорные исполнения указаны в описании модели', () => {
  for (const [sku, gauge] of [[249, 600], [251, 900], [244, 750], [260, 750]]) {
    assert.ok(design(sku).facts.some(([, value]) => value === gauge + ' мм'))
  }
  for (const [sku, kind] of [[255, /перекрёстный/], [268, /съезд/], [274, /безостряковый/]]) {
    assert.match(design(sku).note, kind)
  }
  assert.throws(() => design(9999))
})

const bounds = model => new Box3().setFromObject(model)
const extent = model => bounds(model).getSize(new Vector3())
const full = number => design(number).views[0].build()

test('Марка, профиль, колея и симметрия видны в габаритах и расположении путей', () => {
  const narrow = extent(full(249))
  assert.ok(Math.abs(narrow.x - 7.027) < .02)
  assert.ok(narrow.z < extent(full(251)).z)
  assert.ok(narrow.y < extent(full(253)).y)
  assert.ok(extent(full(253)).y < extent(full(254)).y)
  assert.ok(extent(full(263)).x > extent(full(273)).x)
  const symmetric = bounds(full(253))
  assert.ok(Math.abs(symmetric.min.z + symmetric.max.z) < .03)
  const simple = bounds(full(271))
  assert.ok(simple.max.z > Math.abs(simple.min.z) * 2)
  assert.ok(extent(design(254).views[1].build()).x < 5)
})

function movingTips(view, sku) {
  const model = view.build()
  assert.ok(view.action, 'Нет переключения ' + sku)
  function sample(t) {
    view.action.apply(model, t)
    const points = []
    model.updateMatrixWorld()
    model.traverse(node => {
      if (!node.isMesh || node.isInstancedMesh || !node.visible) return
      points.push(node.getVertexPosition(0, new Vector3()).applyMatrix4(node.matrixWorld).z)
    })
    return points
  }
  const start = sample(0)
  const middle = sample(.5)
  const end = sample(1)
  assert.deepEqual(sample(.5), middle)
  assert.deepEqual(sample(0), start)
  return start.map((z, i) => [middle[i] - z, end[i] - z])
    .filter(([half, whole]) => Math.abs(whole) > .05 && Math.abs(half * 2 - whole) < .001)
}

test('В основном виде и крупно движутся оба остряка и тяга, переключение обратимо', () => {
  for (const sku of [254, 253, 249, 265]) {
    for (const view of design(sku).views.slice(0, 2)) {
      assert.ok(movingTips(view, sku).length >= 3)
    }
  }
})

test('Глухое пересечение неподвижно, перекрёстные конструкции и одиночный съезд различаются', () => {
  for (const sku of [257, 903]) {
    const views = design(sku).views
    assert.ok(views.length >= 2 && views.every(view => !view.action))
    assert.ok(extent(views[1].build()).x < 7)
  }
  for (const sku of [255, 289]) assert.ok(movingTips(design(sku).views[0], sku).length >= 6)
  assert.ok(Math.abs(extent(full(266)).x - 78.146) < .02)
  assert.ok(Math.abs(extent(full(268)).x - 74.673) < .02)
  assert.ok(extent(full(266)).z > extent(full(268)).z)
  for (const sku of [266, 268]) {
    assert.ok(extent(design(sku).views[1].build()).z < 4)
    assert.ok(movingTips(design(sku).views[1], sku).length >= 3)
  }
})

test('У съезда TM-0268 носики сердечников симметричны в обоих положениях и смещаются в разные стороны', () => {
  const view = design(268).views[0]
  const model = view.build()
  function tips(t) {
    view.action.apply(model, t)
    model.updateMatrixWorld()
    const points = model.getObjectsByProperty('name', 'nose').flatMap(mesh =>
      Array.from({ length: mesh.geometry.attributes.position.count }, (_, i) =>
        mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld)))
    // У двух сердечников съезда носики лежат на крайних сечениях по X.
    const { min, max } = new Box3().setFromPoints(points)
    return [min.x, max.x].map(x => new Box3().setFromPoints(points.filter(p => p.x === x)).getCenter(new Vector3()).z)
  }
  const [left, right] = tips(0)
  const [leftEnd, rightEnd] = tips(1)
  assert.ok(Math.abs(left + right) < .001, 'Исходное положение сердечников')
  assert.ok(Math.abs(leftEnd + rightEnd) < .001, 'Положение сердечников после переключения')
  assert.ok(Math.abs(leftEnd - left - .084) < .001)
  assert.ok(Math.abs(rightEnd - right + .084) < .001)
})

test('Все 49 проектов имеют конечную 3D-геометрию, у сбрасывающей стрелки один остряк', () => {
  for (const sku of [250, 728]) {
    const views = design(sku).views
    assert.ok(views.every(v => !v.title.includes('Крестовина')))
    assert.match(views[1].title, /Остряк$/)
    assert.ok(movingTips(views[1], sku).some(([, d]) => Math.abs(Math.abs(d) - .154) < .001))
  }
  assert.match(design(274).views[1].title, /Рельсы/)
  const ids = [...Array.from({ length: 42 }, (_, i) => 243 + i), 288, 289, 728, 892, 897, 898, 899, 903]
    .filter(n => n !== 245)
  assert.equal(ids.length, 49)
  for (const id of ids) {
    const { views } = design(id)
    assert.ok(views.length >= 2 && views.length <= 3)
    for (const view of views) {
      const group = view.build()
      const size = extent(group)
      assert.ok(size.toArray().every(n => Number.isFinite(n) && n > .1 && n < 100), id + ' ' + view.title)
      let meshes = 0
      group.traverse(part => {
        if (part.isMesh) {
          meshes++
          for (const v of part.geometry.attributes.position.array) {
            if (!Number.isFinite(v)) assert.fail('Некорректная вершина ' + id)
          }
        }
      })
      assert.ok(meshes >= 5 && meshes < 180)
    }
  }
})
