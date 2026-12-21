import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {profiles,weldedSheet} from '../src/entities/drawings/library.ts'
import {productSheets} from '../src/entities/drawings/bindings.ts'
import {dimensions} from '../scripts/atlas/values.mjs'

test('Полный векторный лист и PDF доступны для каждого профиля и сварного варианта',()=>{
 for(const profile of profiles){
  for(const sheet of [profile.sheets[0],weldedSheet(profile)].filter(Boolean)){
   const read=ext=>readFileSync(new URL('../public/drawings/full/'+sheet.id+'.'+ext,import.meta.url))
   const svg=read('svg').toString()
   assert.ok(svg.includes(profile.code)&&svg.includes('#ПроРельс'),sheet.id)
   assert.doesNotMatch(svg,/NaN|undefined|<script|href="https?:/)
   assert.equal(read('pdf').subarray(0,5).toString(),'%PDF-')
   if (sheet.id.endsWith('-svarka')) assert.doesNotMatch(svg,/Болтовой стык|Ось отверстий|отверстиями Ø/i)
   if(!profile.code.startsWith('РП'))for(const [key,value] of dimensions(profile,sheet)){
    assert.ok(svg.includes(key),key)
    assert.ok(value!==undefined)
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