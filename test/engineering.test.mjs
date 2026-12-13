import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { paths } from '../scripts/engineering-sitemap.mjs'
import { guides, assemblies, guidePath, guideLink, picture, alternatives, productExample } from '../src/features/connections/guide.ts'
import { estimate,initialInputs,requestText } from '../src/features/connections/estimate.ts'
import { profiles, hasModel } from '../src/entities/drawings/library.ts'
import { drawings } from '../src/entities/drawings/data.ts'
import { clips, clipSlug } from '../src/entities/drawings/crane-mounts.ts'
import { getMetadata } from '../src/shared/seo/metadata.ts'
import { isKnownPath, rendersOnServer, productPath } from '../src/shared/seo/route-data.ts'
import { findFastener } from '../src/pages/catalog/model/crane-fastener-markings.ts'
import products from '../src/pages/catalog/model/crane-reference-products.json' with {type:'json'}
const siteUrl='https://prorelsa.ru'
const meta=path=>getMetadata(path,{siteUrl,status:200,ssr:true})

test('Узлы, чертежи и справочные товары входят в карту по основным адресам',()=>{
  assert.equal(new Set(paths).size,paths.length)
  for(const path of paths) {
    assert.ok(isKnownPath(path) && rendersOnServer(path),path)
    assert.doesNotMatch(path,/[?#]/)
  }
  assert.ok(paths.includes(guidePath))
  assert.equal(guides.length,17)
  assert.equal(new Set(guides.map(g=>meta(g.path).title)).size,guides.length)
  for(const g of guides) {
    assert.ok(paths.includes(g.path))
    assert.ok(meta(g.path).title.includes(g.d.code))
    for (const c of g.options) {
      const m=meta(guideLink(g,c))
      assert.match(m.robots,/^index,/)
      assert.equal(m.canonical,siteUrl+g.path)
    }
  }
  assert.equal(isKnownPath(guidePath+'/kr000'),false)
  assert.match(guides.find(g=>g.d.code==='A65').summary,/болтовые/)
  for(const p of products) assert.ok(paths.includes(productPath(p)))
})

test('Фотографии и условие монтажа относятся к одной и той же маркировке в техлисте',()=>{
  for (const clip of clips) {
    const example=productExample(clipSlug(clip))
    assert.equal(example.clip,clip)
    const p=products.find(product=>product.slug===clipSlug(clip))
    assert.ok(p)
    assert.equal(getMetadata(productPath(p),{siteUrl,status:200,ssr:true,product:p}).image,siteUrl+picture(example.id,'assembly'))
  }
  for(const c of assemblies.filter(c=>c.kind==='clip')) {
    const source=findFastener(c.clip.brand,c.clip.code)
    const condition=(c.withPad?'with':'without')+(c.nose?' '+c.nose:'')
    assert.ok(source.tables.some(t=>t.groups[condition]?.includes(c.rail)),c.id)
  }
})

test('Полноразмерные WebP доступны для всех моделей, листов подкладок и вариантов узлов',()=>{
  function check(id,view) {
    const bytes=readFileSync('public'+picture(id,view))
    assert.equal(bytes.toString('ascii',8,12),'WEBP')
    assert.ok(bytes.length>8000,id)
  }
  for(const d of drawings.filter(hasModel)) {
    for(const s of d.family?d.sheets.slice(0,1):d.sheets) {
      check(s.id,'iso')
      check(s.id,'side')
      if(d.parts) check(s.id,'parts')
    }
  }
  for(const c of assemblies) {
    check(c.id,'assembly')
    check(c.id,'parts')
  }
})

test('Количество узлов учитывает обе границы, длина переводится в целые миллиметры',()=>{
  const c=assemblies.find(c=>c.id==='planki-kr70-1')
  const calc=(length,pitch='600',lines='2')=>estimate(c,{...initialInputs,length,pitch,lines},true)
  assert.equal(calc('12').total,42)
  assert.equal(calc('12,001').total,44)
  assert.equal(calc('0.1','200','1').total,2)
  assert.equal(calc('0.3','100','1').total,4)
  assert.equal(calc('12.5').rows.find(r=>r.id==='nut').total,352)
  assert.match(requestText(calc('12.5')),/Упорная планка У1 — 88 шт/)
  for(const bad of ['0','','1.1234','-1','1e3','1/2','0,000']) assert.equal(calc(bad),undefined)
  assert.equal(calc('1','0'),undefined)
  assert.equal(calc('1','200','1.5'),undefined)
  assert.equal(calc('999999','1','100'),undefined)
})

test('Стыки, прокладки и скрепления считают по разным единицам',()=>{
  for(const c of assemblies) {
    const e=estimate(c,{...initialInputs,count:'3'},false)
    assert.equal(e.total,3)
    assert.ok(e.rows.every(r=>r.total===r.count*3 && !['rail','beam','sleeper','pad'].includes(r.id)))
    if(c.kind==='joint') assert.equal(e.rows.find(r=>r.id==='bolts').total,c.holes*3)
    if(c.kind==='clip' && c.withPad) {
      assert.match(e.notes[0],/отдельно/)
      assert.match(estimate(c,{...initialInputs,length:'12,5',pitch:'500'},true).notes[0],/25 м/)
    }
  }
})
test('Сравнение подбирает противоположную группу и сохраняет честные отклонения',()=>{
  const kr=profiles.find(d=>d.code==='КР70')
  const [first]=alternatives(kr)
  assert.equal(first.p.code,'QU70')
  assert.deepEqual(first.delta,[0,0,0])
  assert.match(first.link,/view=overlay/)
  assert.equal(alternatives(first.p)[0].p,kr)
  assert.deepEqual(alternatives(profiles.find(d=>d.code==='Р65')),[])
})
