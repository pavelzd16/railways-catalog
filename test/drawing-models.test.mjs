import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { drawings } from '../src/entities/drawings/data.ts'
import { kits } from '../src/entities/drawings/assemblies.ts'
import { plateDrawings, plates, plateSlug } from '../src/entities/drawings/plates.ts'
import { hasModel, modelPath, measurement, profiles, searchDrawings } from '../src/entities/drawings/library.ts'
import { productSheets } from '../src/entities/drawings/bindings.ts'

const value = (d, key) => +measurement(d, key).replace(',', '.')
const close = (x, y, id) => assert.ok(Math.abs(x-y) < .02, id + ' ' + x + ' ≠ ' + y)
test('варианты подкладок и ссылки на точные маркировки изделий', () => {
  assert.equal(plateDrawings.length,14)
  assert.equal(plates.length,16)
  assert.equal(profiles.length,48)
  assert.deepEqual(searchDrawings('Д-43','Подкладки'),[])
  const kb = plateDrawings.find(d => d.code==='КБ-65')
  assert.deepEqual(kb.sheets.map(s => s.rows[1][1]),['140','138'])
  assert.equal(modelPath(kb,kb.sheets[1].id),'/chertezhi/podkladka-kb65?vid=3d&list=2')
  const mine = {condition:'new',gost:'ТУ 14-2Р-383-2004',title:'Рельс Р33'}
  assert.equal(productSheets({...mine,sku:'TM-0929'})[0]?.drawing.mass,33.48)
  assert.equal(productSheets({...mine,sku:'TM-0018'}).length,0)
  for(const k of kits) {
    const [main]=productSheets({sku:k.sku,condition:'new'})
    assert.equal(main.drawing.slug,k.slug)
    assert.ok(main.drawing.kitUrl.endsWith(k.product+'-na-uzel'))
    assert.ok(!main.drawing.norm)
  }
})

test('каждый GLB автономен и открывается, проверка габаритов в метрах и деталей сборок', async () => {
  const keys=new Set()
  for (const d of drawings.filter(hasModel)) {
    const ids=d.family?[d.slug]:d.sheets.map(s=>s.id)
    for (const id of ids) {
      assert.ok(!keys.has(id))
      keys.add(id)
      const bytes=await readFile('public/drawings/'+id+'.glb')
      assert.equal(bytes.toString('utf8',0,4),'glTF')
      assert.equal(bytes.readUInt32LE(8),bytes.length)
      const json=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
      assert.ok(!json.images && json.buffers.every(b=>!b.uri))
      const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'')
      const parts=new Set()
      scene.traverse(o=>{
        if(o.userData.part) {
          parts.add(o.userData.part)
          assert.ok(o.userData.explode.length===3 && o.userData.explode.every(Number.isFinite))
        }
        if(!o.isMesh)return
        for(const a of Object.values(o.geometry.attributes)) assert.ok(a.array.every(Number.isFinite),id)
        assert.ok(o.geometry.attributes.position.count>=3)
      })
      const size=new Box3().setFromObject(scene).getSize(new Vector3()).multiplyScalar(1000)
      assert.ok(size.toArray().every(n=>n>1 && n<=1000),id)
      if(d.family) {
        close(size.y,value(d,'Высота рельса')+(d.code==='РТ62'?4.2:0),id)
        const overhang=d.code==='РК50'?1:d.code==='РК65'?4:0
        close(size.x,value(d,'Ширина подошвы')+overhang,id)
      } else if(d.group==='Подкладки') {
        const p=plates.find(p=>plateSlug(p)===id)
        close(size.x,p.length,id)
        close(size.z,p.width,id)
      } else if(d.group==='Гайки') {
        close(size.z,value(d,'Размер под ключ'),id)
        close(size.y,value(d,'Высота гайки'),id)
      } else if(d.group==='Отверстия'||d.group==='Накладки') {
        const [body]=scene.children[0].children
        const {lengthMm,axisMm,centresMm,diameterMm,ovalWidthMm}=body.userData
        const at=(x,y)=>new Raycaster(new Vector3((x-lengthMm/2)/1000,y/1000,.3),new Vector3(0,0,-1)).intersectObject(body).length
        close(size.x,lengthMm,id)
        if(d.group==='Отверстия') assert.deepEqual(centresMm,d.sheets[0].rows.slice(3).map(([,s])=>+s))
        else {
          close(size.y,value(d,'Высота'),id)
          close(size.x,value(d,'Длина'),id)
          assert.equal(centresMm.length,value(d,'Всего отверстий'))
        }
        centresMm.forEach((x,i)=>{
          const width=i%2===0?ovalWidthMm:diameterMm
          assert.equal(at(x,axisMm),0,id)
          assert.equal(at(x+width/2-.2,axisMm),0,id)
          assert.ok(at(x+width/2+.2,axisMm)>0,id)
          assert.ok(at(x,axisMm+diameterMm/2+.2)>0,id)
        })
      } else if(d.parts)assert.deepEqual(parts,new Set(d.parts.map(([id])=>id)))
    }
  }
  assert.equal(keys.size,79)
})
