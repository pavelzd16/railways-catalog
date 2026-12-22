import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { railCover, storefrontImages } from '../src/shared/lib/rail-covers.ts'
import { gallerySheets, galleryImages } from '../src/entities/drawings/railReferences.ts'

test('Заставка предшествует фотографиям и уступает место новому выбору редактора', async () => {
  const product = { sku: 'TM-0020', images: ['/uploads/4b386c2f-fb86-4f08-85a5-f42a65b04e1d.jpg', '/other.jpg'], specs: [{ label: 'Тип рельса', value: 'Р50' }] }
  const [view] = gallerySheets(product)
  assert.ok(view.referenceModel)
  const images = galleryImages(product, view)
  assert.deepEqual(images, ['/rail-covers/TM-0020.webp', ...product.images])
  assert.equal(product.images.length, 2)
  for (const small of [true,false]) {
    const file = await readFile(new URL('../public'+railCover(product,small),import.meta.url))
    assert.equal(file.toString('ascii', 8, 12),'WEBP')
  }
  const changed = { ...product, images: ['/new.jpg', ...product.images] }
  assert.equal(storefrontImages(changed),changed.images)
  assert.equal(railCover({ ...product, sku:'TM-0510' }),undefined)
  assert.equal(railCover({ ...product, images:[] }),undefined)
})

test('У лежалого РТ62 доступна справочная модель, у старогодних рельсов сохранены прежние виды', () => {
  for (const [sku, code] of Object.entries({ '0842':'Р18', '0843':'Р24', '0844':'Р43', '0509':'Р65', '0510':'Р50', '0130':'РТ62' })) {
    const [view] = gallerySheets({ sku:'TM-'+sku, condition:'used', specs:[{label:'Тип', value:code}] })
    assert.equal(view.referenceModel,sku==='0130')
  }
})

test('Свой профиль Р33 TM-0018 соответствует размерам на листе', async () => {
  const bytes = await readFile(new URL('../public/drawings/rels-r33-tm0018.glb',import.meta.url))
  const {scene} = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  const box = new Box3().setFromObject(scene).getSize(new Vector3())
  assert.deepEqual(box.toArray().map(v=>Math.round(v*1000)),[110,128,250])
})
