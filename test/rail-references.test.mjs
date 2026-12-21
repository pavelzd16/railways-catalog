import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gallerySheets, galleryImages } from '../src/entities/drawings/railReferences.ts'
import { filePath } from '../src/entities/drawings/library.ts'
import { productSheets } from '../src/entities/drawings/bindings.ts'

test('Справочные листы не подменяют данные о партии и проверяются по типу рельса', () => {
  for (const [sku, code] of Object.entries({
    '0842':'Р18','0843':'Р24','0844':'Р43','0510':'Р50','0509':'Р65',
    '0039':'Р65','0020':'Р50','0893':'Р50','0894':'Р65','0840':'Р65','0129':'РТ62','0130':'РТ62',
  })) {
    const item = { sku:'TM-'+sku, specs:[{label:'Тип рельса',value:code}] }
    assert.deepEqual(productSheets(item), [])
    const [view] = gallerySheets(item)
    assert.equal(view.drawing.code,code)
    assert.ok(view.reference)
    assert.deepEqual(gallerySheets({...item,specs:[{label:'Тип',value:'РП65'}]}),[])
  }
})

test('У Р33 TM-0018 свой лист и своя масса, замена касается только старой схемы', () => {
  const item = { sku:'TM-0018', condition:'new', gost:'ТУ 14-2Р-383-2004',
    images:['/photo.jpg','/uploads/805db5a3-e538-42b6-b231-727b61bec6e9.png','/other.png'],
    specs:Object.entries({'Тип рельса':'Р-33','Высота':'128 мм','Ширина':'110 мм','Ширина головки':'60 мм',
      'Толщина шейки':'12 мм','Высота шейки':'71 мм','Высота пера подошвы':'12 мм','Масса 1 м':'33,57 кг'}).map(([label,value])=>({label,value})) }
  const [view] = gallerySheets(item)
  assert.equal(view.sheet.id,'rels-r33-tm0018')
  assert.deepEqual(galleryImages(item, view),['/photo.jpg','/other.png'])
  assert.deepEqual(galleryImages(item),item.images)
  assert.deepEqual(gallerySheets({...item,specs:item.specs.slice(0,-1)}),[])
  const read = ext => readFileSync(new URL('../public'+filePath(view.sheet.id,ext),import.meta.url))
  assert.match(read('svg').toString(),/33,57/)
  assert.equal(read('pdf').subarray(0,5).toString(),'%PDF-')
})