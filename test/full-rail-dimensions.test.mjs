import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {profiles,weldedSheet,filePath} from '../src/entities/drawings/library.ts'
import {productSheets} from '../src/entities/drawings/bindings.ts'
import {dimensions} from '../scripts/atlas/values.mjs'

test('Полный векторный лист и PDF доступны для каждого профиля и сварного варианта',()=>{
 for(const profile of profiles){
  for(const sheet of [profile.sheets[0],weldedSheet(profile)].filter(Boolean)){
   assert.equal(filePath(sheet.id,'glb'),'/drawings/'+sheet.id+'.glb')
   const read=ext=>{
    assert.equal(filePath(sheet.id,ext),'/drawings/full/'+sheet.id+'.'+ext)
    return readFileSync(new URL('../public'+filePath(sheet.id,ext),import.meta.url))
   }
   const svg=read('svg').toString()
   assert.ok(svg.includes(profile.code)&&svg.includes('#ПроРельс'),sheet.id)
   assert.doesNotMatch(svg,/NaN|undefined|<script|href="https?:/)
   assert.equal(read('pdf').subarray(0,5).toString(),'%PDF-')
   if (sheet.id.endsWith('-svarka')) assert.doesNotMatch(svg,/Болтовой стык|Ось отверстий|отверстиями Ø/i)
   const cells = [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map(m=>m[1])
   const expected = dimensions(profile,sheet)
   if(profile.code.startsWith('РП')){
    const labels=['Высота рельса','Ширина головки','Ширина подошвы','Толщина шейки','Высота шейки','Высота пера']
    labels.forEach((key,i)=>{
     assert.ok(cells.includes(key))
     assert.equal(cells[cells.indexOf(key)+1],expected[i][1],sheet.id+' '+key)
    })
    assert.ok(cells.some(v=>v.endsWith(String(profile.mass).replace('.',',')+' кг/м')))
   }else{
    const pairs = [...svg.matchAll(/<g class="pair">([\s\S]*?)<\/g>/g)]
      .map(m=>[...m[1].matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map(v=>v[1]))
    assert.deepEqual(pairs,expected.map(([k,v])=>[k,typeof v==='number'?String(v).replace('.',','):v]),sheet.id)
   }
   for(const prefix of ['Высота рельса','Ширина головки','Ширина подошвы','Толщина шейки']){
    const value=sheet.rows.find(([name])=>name.startsWith(prefix))?.[1]
    assert.ok(value && cells.includes(value),sheet.id+' '+prefix)
   }
  }
 }
})
test('Карточки Т58 и Т62 проверяются по типу профиля в спецификации',()=>{
 for(const [sku,value] of [['TM-0131','РТ58'],['TM-0132','РТ62']]){
  const item={sku,condition:'new',gost:'ГОСТ Р 55941-2014',specs:[{label:'Тип по ГОСТ Р 55941-2014',value}]}
  assert.equal(productSheets(item)[0].drawing.code,value)
  assert.deepEqual(productSheets({...item,specs:[]}),[])
 }
})
