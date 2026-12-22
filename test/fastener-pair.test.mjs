import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { galleryImages, gallerySheets } from '../src/entities/drawings/railReferences.ts'
import { mainSizes } from '../src/entities/drawings/explore.ts'
import { filePath } from '../src/entities/drawings/library.ts'
import { railCover } from '../src/shared/lib/rail-covers.ts'

const products = [
  {sku:'TM-0806',title:'Болт клеммный М22×75 ГОСТ 16016-2014',gost:'ГОСТ 16016-2014',
    images:['/uploads/a5fd9614-2e24-4c9b-b909-5d5105cb826f.png'], dims:[92,47,28], sizes:['М22','75','56','2,5']},
  {sku:'TM-0871',title:'Гайка М20 ГОСТ 5915-70',gost:'ГОСТ 5915-70',
    images:['/uploads/5960c03e-ecc8-4bbd-876d-8b516b3bcedd.png','/uploads/e82d7b9c-782f-46d4-be0c-4331af73f6ef.png'],
    dims:[30,18,34.64], sizes:['М20','30','18','2,5']},
]
const read = path => readFileSync(new URL('../public'+path,import.meta.url))
for (const entry of products) test('Виды и габариты изделия '+entry.sku, async () => {
  const product = { ...entry, condition:'new' }
  const [v]=gallerySheets(product)
  assert.ok(v.referenceModel)
  assert.deepEqual(gallerySheets({...product,gost:'ГОСТ 16017-79'}),[])
  assert.deepEqual(gallerySheets({...product,title:'Гайка М22'}),[])
  assert.deepEqual(galleryImages(product,v),[railCover(product),...entry.images.slice(0,-1)])
  assert.deepEqual(galleryImages(product),entry.images)
  assert.deepEqual(mainSizes(v.drawing,v.sheet).rows.map(r=>r[1]),entry.sizes)
  for(const small of [true,false])assert.equal(read(railCover(product,small)).toString('ascii',8,12),'WEBP')
  const id=v.sheet.id
  assert.ok(read(filePath(id)).toString().includes(entry.gost))
  assert.equal(read(filePath(id,'pdf')).toString('ascii',0,5),'%PDF-')
  const bytes=read(filePath(id,'glb'))
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  const dims=new Box3().setFromObject(scene).getSize(new Vector3()).toArray().map(x=>Number((x*1000).toFixed(2)))
  assert.deepEqual(dims,entry.dims)
})
