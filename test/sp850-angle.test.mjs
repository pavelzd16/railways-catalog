import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { galleryImages, gallerySheets } from '../src/entities/drawings/railReferences.ts'
import { filePath } from '../src/entities/drawings/library.ts'
import { railCover, storefrontImages } from '../src/shared/lib/rail-covers.ts'

const p = { sku: 'TM-0746', condition: 'new', title: 'Уголок контррельсовый СП850',
  images: ['/uploads/eb96d5dc-c0ce-4778-8c1a-769b26850827.webp','/uploads/old.png'],
  specs: [{ label: 'Тип', value: 'СП850' }] }
const read = path => readFile(new URL('../public' + path, import.meta.url))
const load = async id => {
  const b = await read(filePath(id, 'glb'))
  return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')
}

test('TM-0746 — четыре вида, привязка чертежа к типу, прежние фото и приоритет редактора', async () => {
  const [view] = gallerySheets(p)
  assert.equal(view.sheet.id,'sp850-angle')
  assert.deepEqual(gallerySheets({...p,specs:[]}),[])
  assert.deepEqual(gallerySheets({...p,sku:'TM-0928'}),[])
  const added = ['', '-2-profile', '-3-assembly', '-4-section'].map(s=>'/rail-covers/TM-0746'+s+'.webp')
  assert.deepEqual(galleryImages(p,view), [...added,...p.images])
  assert.deepEqual(storefrontImages(p), galleryImages(p,view))
  for (const path of [...added,railCover(p,true)]) assert.equal((await read(path)).toString('ascii',8,12),'WEBP')
  const changed = {...p,images:['/uploads/new.png',...p.images]}
  assert.deepEqual(galleryImages(changed,view),changed.images)
  const svg = (await read(filePath(view.sheet.id))).toString()
  assert.match(svg,/TM-0746/)
  assert.doesNotMatch(svg,/TM-0928/)
  assert.equal((await read(filePath(view.sheet.id,'pdf'))).toString('ascii',0,5),'%PDF-')
  const {scene} = await load(view.sheet.id)
  assert.deepEqual(new Box3().setFromObject(scene).getSize(new Vector3()).toArray().map(n=>Math.round(n*1000)),[72,93,238])
})

test('Узел СП850 — уголок опускается к упору, ходовой рельс остаётся неподвижным', async () => {
  const {scene,animations}=await load('sp850-r65')
  const mixer=new AnimationMixer(scene)
  mixer.clipAction(animations[0]).play()
  const byId=id=>scene.getObjectByName(id)
  const box=id=>new Box3().setFromObject(byId(id))
  const initial=box('R65')
  assert.equal(byId('SP850').userData.part,'SP850')
  assert.deepEqual(byId('SP850').userData.explode,[0,.086,0])
  for (const time of [0,1.5,3,4.5,5.99]){
    mixer.setTime(time)
    assert.ok(box('R65').equals(initial))
    assert.ok(box('SP850').min.x>initial.max.x)
    if(time===3) assert.ok(Math.abs(byId('SP850').position.y)<1e-6)
    else assert.ok(byId('SP850').position.y>0)
  }
})
