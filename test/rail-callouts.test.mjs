import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {profiles} from '../src/entities/drawings/library.ts'
import {dimensions} from '../scripts/atlas/values.mjs'
import {leaders} from '../scripts/atlas/leaders.mjs'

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
    Р43:['5,7','32,8','28,7','35,5','R5'],
    Р24:['30,7','26,3','61,5','1:4,49','R3','R200','R150','6,75'],
    Р18:['24,2','20,9','51','1:1,804','1:3,8','R4','R80','4,25','36,1'],
    Р11:['19,4','17,25','45,5','1:2,78','R3,5','4','33,3'],
  }
  for(const [code,labels] of Object.entries(additions)){
    const d=profiles.find(p=>p.code===code), sheet=d.sheets[0]
    const overlay=leaders(d,read(sheet.id),dimensions(d,sheet))
    for(const label of labels)assert.ok(overlay.includes('>'+label+'<'),code+' '+label)
  }
})
test('Р33, спорные размеры и справочные параметры остаются раздельными',()=>{
  const svg=name=>read('full/rels-'+name)
  assert.match(svg('r33'),/33,48/)
  assert.match(svg('r33-tm0018'),/33,57/)
  for(const id of ['r33','r33-tm0018'])assert.doesNotMatch(svg(id),/>R\d/)
  assert.doesNotMatch(svg('r24'),/Первая ось от торца|Шаг овальных/)
  assert.match(svg('r18'),/Первая ось от торца\s+46,5 мм/)
  assert.match(svg('qu70'),/AGICO/)
  assert.doesNotMatch(svg('cr175'),/>R457/)
  assert.match(svg('kr70'),/>R400</)
  assert.match(svg('kr140'),/>R700</)
})