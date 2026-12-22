import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { gallerySheets, galleryImages } from '../src/entities/drawings/railReferences.ts'
import { mainSizes } from '../src/entities/drawings/explore.ts'
import { boltSections, filePath } from '../src/entities/drawings/library.ts'

const read = path => readFileSync(new URL('../public' + path, import.meta.url))
test('17 отдельных заставок, листов и моделей для болтов', async () => {
  const covers = new Set()
  for (const drawing of boltSections) {
    const { sku, slug, heading, standard, sheets: [sheet] } = drawing
    const product = { sku, title:heading, gost:standard, condition:'new' }
    assert.equal(gallerySheets(product)[0].drawing, drawing)
    assert.equal(gallerySheets({...product,title:'Болт М10×30'}).length,0)
    assert.equal(gallerySheets({...product,condition:'used'}).length,0)
    const svg = read(filePath(slug)).toString()
    assert.ok(svg.includes(drawing.code))
    assert.equal(read(filePath(slug,'pdf')).toString('ascii',0,5),'%PDF-')
    const rows = mainSizes(drawing,sheet).rows
    if (['TM-0807','TM-0809'].includes(sku)) {
      assert.equal(rows.length,2)
      assert.ok(svg.includes('чертёж изготовителя'))
      assert.doesNotMatch(svg,/b = |P = /)
    } else assert.equal(rows.length,4)
    for (const dir of ['','small/']) {
      const file=read('/rail-covers/'+dir+sku+'.webp')
      assert.equal(file.toString('ascii',8,12),'WEBP')
      covers.add(file.toString('base64'))
    }
    const glb=read(filePath(slug,'glb'))
    const {scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
    const size=new Box3().setFromObject(scene).getSize(new Vector3()).multiplyScalar(1000)
    const length=Number(rows[1][1])
    assert.ok(size.x > length && size.x < length*1.25,sku)
  }
  assert.equal(covers.size,34)
})

test('Убираем лишь старый лист, сохраняя исходные фото и приоритет новых загрузок', () => {
  const p={sku:'TM-0792', title:'Болт М16×70 ГОСТ 7798-70',gost:'ГОСТ 7798-70',condition:'new',
    images:["/uploads/143c091e-8229-4fcf-9b53-a32538a4dbce.png","/uploads/d3aff983-5e10-49d4-a6c7-d0dabdb7e626.png"]}
  const [view]=gallerySheets(p)
  assert.equal(view.referenceModel,true)
  const extra='/uploads/new.png'
  assert.deepEqual(galleryImages({...p,images:[...p.images,extra]},view),['/rail-covers/TM-0792.webp',p.images[0],extra])
  assert.deepEqual(galleryImages({...p,images:[extra,...p.images]},view),[extra,p.images[0]])
  assert.deepEqual(galleryImages(p),p.images)
})
