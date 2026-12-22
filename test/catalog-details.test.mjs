import { test } from 'node:test'
import assert from 'node:assert/strict'
import { publicSpecs } from '../src/shared/lib/public-specs.ts'
import { orderGroup, tierVolumes } from '../src/shared/lib/product-groups.ts'
import { catalogProductCount, withCraneReferenceCategory } from '../src/shared/lib/crane-reference-category.ts'
import { craneReferenceResults } from '../src/pages/catalog/model/crane-reference-products.ts'
import { references, destinations, linkDescription } from '../src/pages/catalog/model/description-links.ts'

test('счётчик всех материалов не включает справочник, числа по разделам совпадают с выдачей', () => {
  const reference = withCraneReferenceCategory([])[0]
  assert.equal(reference.productCount, craneReferenceResults({}).pagination.total)
  for (const sub of reference.subcategories) {
    assert.equal(sub.productCount, craneReferenceResults({subcategory: sub.slug}).pagination.total)
  }
  assert.equal(catalogProductCount(withCraneReferenceCategory([{ slug: 'rails', productCount: 30 }, {slug:'x',productCount: 1}])), 31)
  assert.equal(catalogProductCount([{slug:'x'},reference]), undefined)
})

test('служебные дубли объединяются без потери номеров и без изменения источника', () => {
  const rows = [
    {id:'1',label:'Исполнение',value:'2'},
    {id:'2',label:'Исполнение (по 1С)',value:'1 и 2'},
    {id:'3',label:'Пропитка',value:'по ГОСТ 20022.0-93'},
    {id:'4',label:'Пропитка (по 1C)',value:'по ГОСТ 20022.5-93'},
  ]
  assert.deepEqual(publicSpecs(rows), [
    {id:'1',label:'Исполнение',value:'1 и 2'},
    {id:'3',label:'Пропитка',value:'по ГОСТ 20022.0-93, ГОСТ 20022.5-93'},
  ])
  assert.equal(rows[0].value,'2')
  assert.equal(publicSpecs([{id:'1',label:'Исполнение',value:'литая'},{id:'2',label:'Исполнение (по 1С)',value:'литая, левая и правая'}])[0].value,'литая, левая и правая')
})

test('тоннаж зависит от единицы продажи, включая мелкие детали в разделе шпал', () => {
  const volumes = (categorySlug, value) => tierVolumes(orderGroup({categorySlug, specs: [{label:'Единица измерения',value}]}))
  for (const unit of ['шт','штука','шт или т','комплект','кг','метр',null]) {
    assert.equal(volumes('zhd-shpaly',unit), null)
  }
  assert.deepEqual(volumes('zheleznodorozhnye-relsy','тонна'),['от 10 т','от 15 т','от 20 т','от 40 т'])
  assert.deepEqual(volumes('zhd-krepezh','т'),['от 1 т','от 10 т','от 18 т','Вагон'])
})

test('ссылки только на карточки, только в согласованных фразах, без HTML', () => {
  for (const [id,[source]] of Object.entries(references)) {
    const sku = 'TM-' + id.padStart(4,'0')
    const parts = linkDescription(sku,'До. '+source+' После.')
    assert.ok(parts.some(p=>p.href),sku)
    assert.ok(parts.every(p=>!p.href || /^\/catalog\/[-a-z0-9/]+\/product\/[-a-z0-9]+$/.test(p.href)),sku)
    assert.ok(parts.every(p=>p.href!==destinations[id] || !p.href), sku)
    const result = parts.map(p=>p.text).join('')
    assert.match(result,/^До\. .+ После\.$/)
    assert.doesNotMatch(result,/\[\d+\||<a |соседн.*карточк/)
  }
  assert.deepEqual(linkDescription('TM-0889','Описание изменилось'),[{text:'Описание изменилось'}])
  assert.equal(linkDescription('TM-0889',references[889][0])[1].href,destinations[890])
})
