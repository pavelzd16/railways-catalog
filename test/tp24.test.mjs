import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { galleryImages, gallerySheets } from '../src/entities/drawings/railReferences.ts'
import { filePath } from '../src/entities/drawings/library.ts'
import { railCover, storefrontImages } from '../src/shared/lib/rail-covers.ts'

const p = { sku: 'TM-0933', condition: 'new', title: 'Тяга поперечная трамвайная ТП-24',
  images: ['/uploads/d9c68470-99be-4054-89df-ebb6224dff25.jpg','/uploads/old.png'],
  specs: [{ label: 'Обозначение', value: 'ТП-24' }] }
const read = path => readFile(new URL('../public' + path, import.meta.url))
const load = async id => {
  const b = await read(filePath(id, 'glb'))
  return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')
}

test('TM-0933 — четыре вида, привязка чертежа к обозначению, прежние фото и приоритет редактора', async () => {
  const [view] = gallerySheets(p)
  assert.equal(view.sheet.id,'tp24')
  assert.deepEqual(gallerySheets({...p,specs:[]}),[])
  assert.deepEqual(gallerySheets({...p,sku:'TM-0928'}),[])
  const added = ['', '-2-end', '-3-track', '-4-joint'].map(s=>'/rail-covers/TM-0933'+s+'.webp')
  assert.deepEqual(galleryImages(p,view), [...added,...p.images])
  assert.deepEqual(storefrontImages(p), galleryImages(p,view))
  for (const path of [...added,railCover(p,true)]) assert.equal((await read(path)).toString('ascii',8,12),'WEBP')
  const changed = {...p,images:['/uploads/new.png',...p.images]}
  assert.deepEqual(galleryImages(changed,view),changed.images)
  const svg = (await read(filePath(view.sheet.id))).toString()
  assert.match(svg,/TM-0933/)
  assert.doesNotMatch(svg,/TM-0928/)
  assert.equal((await read(filePath(view.sheet.id,'pdf'))).toString('ascii',0,5),'%PDF-')
  assert.deepEqual(gallerySheets({...p,condition:'used'}),[])
  assert.deepEqual(gallerySheets({...p,title:'Тяга ТП-240'}),[])
  assert.deepEqual(gallerySheets({...p,specs:[{label:'Обозначение',value:'ТП-25'}]}),[])
})

test('ТП-24 — гайки и шайбы сходятся к обеим шейкам, стержень и рельсы неподвижны', async () => {
  const {scene} = await load('tp24')
  const byPart = id => scene.children.filter(n=>n.userData.part===id)
  assert.equal(byPart('rail').length,2)
  assert.equal(byPart('washer').length,4)
  assert.equal(byPart('nut').length,4)
  const bar = scene.getObjectByName('Bar')
  const size = new Box3().setFromObject(bar).getSize(new Vector3())
  assert.equal(Math.round(size.y*1000),24)
  for(const n of [...byPart('rail'),...byPart('tie')])assert.deepEqual(n.userData.explode,[0,0,0])
  for(let i=0;i<4;i++){
    const nut=scene.getObjectByName('Nut'+i)
    const washer=scene.getObjectByName('Washer'+i)
    const rail=scene.getObjectByName('Rail'+Math.floor(i/2))
    const sign=i%2?1:-1
    assert.equal(nut.userData.turns,sign*14)
    assert.equal(nut.userData.explode[0],sign*.042)
    assert.equal(Math.round((washer.position.x-rail.position.x)*1000),sign*9)
    assert.equal(Math.round((nut.position.x-washer.position.x)*10000),sign*125)
    assert.ok(sign*washer.userData.explode[0]>0 && sign*washer.userData.explode[0]<.042)
  }
})
