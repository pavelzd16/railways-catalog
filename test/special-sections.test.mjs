import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { galleryImages, gallerySheets } from '../src/entities/drawings/railReferences.ts'
import { filePath } from '../src/entities/drawings/library.ts'

const products = [
  { sku:'TM-0928', title:'Заготовки под контррельсовый уголок СП850', condition:'new',
    images:['/uploads/eacfa67b-d371-4bce-8124-00d604c6b01d.webp','/2.png'],
    specs:[{label:'Профиль',value:'уголок контррельсовый СП850'}] },
  { sku:'TM-0930', title:'Шина тормозная вагонного замедлителя, горячекатаная', condition:'new',
    images:['/uploads/12b4faf9-0649-4503-81d6-b0409296ac6c.jpg','/2.jpg','/3.png','/4.png'] },
]
test('Заготовка СП850 и тормозная шина имеют свои фото, справочный лист и модель', async () => {
  for (const [i,product] of products.entries()) {
    const [view] = gallerySheets(product)
    assert.ok(view.referenceModel && view.reference)
    assert.deepEqual(galleryImages(product,view),['/rail-covers/'+product.sku+'.webp', ...product.images])
    const load = ext => readFile(new URL('../public'+filePath(view.sheet.id,ext),import.meta.url))
    assert.ok((await load('svg')).toString().includes(product.sku))
    assert.equal((await load('pdf')).toString('ascii',0,5),'%PDF-')
    const glb = await load('glb')
    const {scene} = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
    const size = new Box3().setFromObject(scene).getSize(new Vector3())
    assert.deepEqual(size.toArray().map(n=>Math.round(1000*n)), i===0 ? [72,93,244] : [129,65,290])
  }
  assert.deepEqual(gallerySheets({...products[0],sku:'TM-0746'}),[])
  assert.deepEqual(gallerySheets({...products[0],specs:[]}),[])
  assert.deepEqual(gallerySheets({...products[1],title:'Другая шина'}),[])
})
