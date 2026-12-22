import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { AnimationMixer } from 'three'
import { rt62Profile, railCover, storefrontImages } from '../src/shared/lib/rail-covers.ts'
import { galleryImages } from '../src/entities/drawings/railReferences.ts'
import { profileDescription } from '../src/shared/lib/profile-description.ts'

const sources = {
  'TM-0853': '/uploads/c282643f-cd83-4609-a910-f963a28f953d.jpg',
  'TM-0854': '/uploads/7f29de82-331b-4a0c-962c-416d0344b826.jpg',
}
const asset = path => readFile(new URL('../public' + path, import.meta.url))

test('РТ62 — четыре вида перед исходниками, без подмены нового фото редактора', async () => {
  for (const [sku, first] of Object.entries(sources)) {
    const product = { sku, images: [first, '/uploads/other.png'] }
    const views = ['', '-2-profile', '-3-separated', '-4-section'].map(suffix => '/rail-covers/' + sku + suffix + '.webp')
    assert.equal(rt62Profile(product), sku)
    assert.deepEqual(galleryImages(product), [...views, first, '/uploads/other.png'])
    assert.deepEqual(storefrontImages(product), galleryImages(product))
    assert.equal(railCover(product, true), '/rail-covers/small/' + sku + '.webp')
    for (const path of [...views, railCover(product, true)]) {
      assert.equal((await asset(path)).toString('ascii', 8, 12), 'WEBP')
    }
    const edited = { sku, images: ['/uploads/new.png', first] }
    assert.equal(rt62Profile(edited), undefined)
    assert.deepEqual(galleryImages(edited), edited.images)
  }
})

test('РТ62 — колейный и межколейный профили сходятся с разных сторон неподвижного рельса', async () => {
  const b = await asset('/drawings/rt62-profiles.glb')
  const { scene, animations } = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')
  assert.deepEqual(scene.children.map(c => c.name), ['RT62', ...Object.keys(sources)])
  const mixer = new AnimationMixer(scene)
  mixer.clipAction(animations[0]).play()
  const positions = t => {
    mixer.setTime(t)
    return scene.children.map(c => Math.round(c.position.x * 1000) || 0)
  }
  assert.deepEqual(positions(0), [0, 103, -103])
  assert.deepEqual(positions(3), [0, 0, 0])
  assert.deepEqual(positions(5.99), [0, 103, -103])
})

test('Жёлоб свободен, правка привязана к прежней фразе и конкретному профилю', () => {
  const description = 'Колейный прирельсовый профиль укладывается с внутренней стороны трамвайного рельса РТ-62 — в жёлоб, по которому идёт гребень колеса.'
  assert.match(profileDescription({ sku: 'TM-0853', description }), /Жёлоб остаётся свободным/)
  assert.equal(profileDescription({ sku: 'TM-0854', description }), description)
  assert.equal(profileDescription({ sku: 'TM-0853', description: 'Новый текст' }), 'Новый текст')
})
