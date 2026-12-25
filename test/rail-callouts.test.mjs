import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {profiles} from '../src/entities/drawings/library.ts'
import {dimensions} from '../scripts/atlas/values.mjs'
import {leaders} from '../scripts/atlas/leaders.mjs'
import {r43Drilling} from '../scripts/atlas/r43.mjs'

const read=id=>readFileSync(new URL('../public/drawings/'+id+'.svg',import.meta.url),'utf8')
test('Проверка выносок всех семейств по исходным контурам и размерным таблицам',()=>{
  for(const d of profiles){
    const sheet=d.sheets[0], full=read('full/'+sheet.id)
    if(d.code.startsWith('РП')){
      assert.match(full,/Табл. 1, Б.1/)
      assert.match(full,/W низ/)
      continue
    }
    const rows=dimensions(d,sheet)
    const expected=leaders(d,read(sheet.id),rows)
    if(d.standard==='ГОСТ Р 51685-2022'){
      assert.ok(rows.some(([key])=>key.startsWith('W по низу')))
      continue
    }
    assert.ok(expected.length>0,d.code)
    assert.ok(full.includes(expected),d.code)
    assert.doesNotMatch(expected,/NaN|undefined|Infinity/)
  }
})
test('Дополнительные размеры нанесены на сечение отдельно от таблицы',()=>{
  const additions={
    Р43:['5,7','32,8','28,7','35,5','R5','68,5','62,5','46*','0,9*','13,9*','30,4*','18,6*','14*','20,8*','33,8*'],
    Р24:['30,7','26,3','61,5','1:4,49','R3','R200','R150','6,75'],
    Р18:['24,2','20,9','51','1:1,804','1:3,8','R4','R90','27,25*','4,25','36,1'],
    Р11:['19,4','17,25','45,5','1:2,78','R3,5','4','33,3'],
  }
  for(const [code,labels] of Object.entries(additions)){
    const d=profiles.find(p=>p.code===code), sheet=d.sheets[0]
    const overlay=leaders(d,read(sheet.id),dimensions(d,sheet))
    for(const label of labels)assert.ok(overlay.includes('>'+label+'<'),code+' '+label)
  }
})
test('Р43 — обе половины шейки и дополнительные размеры при радиусе R12',()=>{
  const section=read('full/rels-r43').split('>Параметр<')[0]
  assert.equal(section.match(/>35,5</g)?.length,2)
  assert.equal(section.match(/>R350</g)?.length,2)
  for(const size of ['39','11'])assert.ok(section.includes('>'+size+'<'))
  assert.match(section,/>R12</)
  assert.doesNotMatch(section,/>R10</)
  assert.match(section,/Справочные размеры/)
  for(const label of ['17,6*','16,9*','21,5*','1:6*','13*','16,5*','8,6*','3*','6,8*']){
    assert.ok(section.includes('>'+label+'<'),label)
  }
  assert.equal(section.match(/>13\*<\/text>/g)?.length,2)
  assert.match(section,/>Нейтральная ось</)
  assert.match(section,/>Ось отверстий</)
})
test('Р43 — один лист по ГОСТ 30165-94 с тремя круглыми отверстиями Ø29',()=>{
  const main=read('full/rels-r43')
  assert.match(main,/ГОСТ 30165-94/)
  assert.doesNotMatch(main,/7173|>R10<|овал|Ø(?!29)|NaN|undefined|<script/i)
  assert.ok(main.includes(r43Drilling()))
  assert.equal(r43Drilling().split(' r="14.5"').length-1,3)
  for(const label of ['Ø29','56','166','326','62,5'])assert.ok(r43Drilling().includes('>'+label+'<'),label)
  const pdf=readFileSync(new URL('../public/drawings/full/rels-r43.pdf',import.meta.url),'latin1')
  assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length,1)
})
test('Р33, спорные размеры и справочные параметры остаются раздельными',()=>{
  const svg=name=>read('full/rels-'+name)
  assert.match(svg('r33'),/33,48/)
  assert.match(svg('r33-tm0018'),/33,57/)
  for(const id of ['r33','r33-tm0018'])assert.doesNotMatch(svg(id),/>R\d/)
  assert.match(svg('r24'),/Первая ось от торца\s+46,5 мм/)
  assert.match(svg('r18'),/Первая ось от торца\s+46,5 мм/)
  assert.doesNotMatch(svg('qu70'),/AGICO/)
  assert.doesNotMatch(svg('cr175'),/>R457/)
  assert.match(svg('kr70'),/>R400</)
  assert.match(svg('kr140'),/>R700</)
})

test('Для каждого исполнения есть отдельный одностраничный лист с выносками',()=>{
  const ids=profiles.map(d=>d.sheets[0].id).filter(id=>id!=='rels-r43')
  ids.push('rels-r65-svarka','rels-r50-svarka','rels-r33-tm0018')
  assert.equal(new Set(ids).size,58)
  for(const id of ids){
    const sheet=read('full/'+id)
    assert.match(sheet,/class="supplement"/,id)
    assert.doesNotMatch(sheet,/NaN|undefined|Infinity|AGICO|Wirth Rail|ArcelorMittal|ЕВРАЗ/i,id)
    const pdf=readFileSync(new URL('../public/drawings/full/'+id+'.pdf',import.meta.url),'latin1')
    assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length,1,id)
  }
})

test('Привязки стыков, скругления и сечения специальных рельсов',()=>{
  const sheet=id=>read('full/rels-'+id)
  assert.match(sheet('r38'),/59,5/)
  assert.doesNotMatch(sheet('r38'),/>52,5</)
  for(const id of ['r8','r11','r18','r24']){
    const group=sheet(id).split('class="joint"')[1]
    assert.equal(group.match(/rx="32"/g)?.length,2)
  }
  assert.match(sheet('r8'),/R5 \/ R3/)
  assert.match(sheet('r24'),/Шаг\s+90 мм/)
  for(const id of ['rk50','rk65']){
    assert.match(sheet(id),/>R60</)
    assert.match(sheet(id),/>R32</)
    assert.match(sheet(id),/>10,5</)
  }
  for(const id of ['rt58','rt60e','rt62','rt62e']){
    for(const level of [9,10,14])assert.ok(sheet(id).includes('AB / BC / CD при h = '+level+'<'))
  }
})

test('Размеры I–XVIII на сечениях по приложению Ж, включая исполнение под сварку',()=>{
  for(const id of ['r50','r65','r75','r50-svarka','r65-svarka']){
    const p=profiles.find(p=>p.sheets[0].id==='rels-'+id.split('-')[0])
    const template=p.sheets.find(s=>s.id.endsWith('-shablony'))
    const figure=read('full/rels-'+id).split('>Параметр<')[0]
    const numbers=Array.from(figure.matchAll(/>(\d+(?:,\d+)?)<\/text>/g),m=>Number(m[1].replace(',','.')))
    for(const [key,value] of template.rows){
      // На сечении ширина I дана до четырёх знаков из приложения Г.
      assert.ok(numbers.some(n=>n.toFixed(2)===value.replace(',','.')),id+' '+key+' '+value)
    }
    assert.equal(figure.includes('Ось отверстий Ø'),!id.endsWith('-svarka'))
  }
})
