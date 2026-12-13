import { test } from 'node:test'
import assert from 'node:assert/strict'
import { craneAccessories, craneClips, clipSelection } from '../src/pages/catalog/model/crane-accessories.ts'

const rail = sku => ({ sku, categorySlug: 'kranovye-relsy', condition: 'new' })

test('у двух исполнений одного КР одни прижимы, у посторонних товаров нет подстановки по названию', () => {
  for (const [main, drilled, code, clamp, suffix] of [
    ['TM-0084', 'TM-0511', 'КР70', 'TM-0785', 'kr70-kr80'],
    ['TM-0088', 'TM-0777', 'КР80', 'TM-0785', 'kr70-kr80'],
    ['TM-0071', 'TM-0778', 'КР100', 'TM-0786', 'r50-r65-kr100'],
    ['TM-0081', 'TM-0779', 'КР120', 'TM-0787', 'r75-kr120'],
    ['TM-0106', 'TM-0780', 'КР140', 'TM-0788', 'kr140'],
  ]) {
    for (const sku of [main, drilled]) {
      const offer = craneAccessories(rail(sku))
      assert.equal(offer?.code, code)
      assert.deepEqual(offer.variants.map(item => item.sku), [main, drilled])
      assert.equal(offer.variants[1].href.endsWith('-s-otverstiyami'), true)
      assert.equal(offer.clamps[0].sku, 'TM-0835')
      assert.equal(offer.clamps[0].href, '/catalog/zhd-krepezh/planki-dlya-rels/product/planka-prizhimnaya-po-chertezhu-zakazchika')
      assert.equal(offer.clamps[1].sku, clamp)
      assert.equal(offer.clamps[1].href, '/catalog/kreplenie-kranovyh-relsov/prizhimy-privarnye-petushki/product/petushok-prizhim-privarnoj-' + suffix)
      assert.deepEqual(offer.joints.map(item => item.sku), code === 'КР70' ? ['TM-0513', 'TM-0687'] : [])
    }
  }
  assert.equal(craneAccessories(rail('TM-0106')).variants[0].href, '/catalog/kranovye-relsy/relsy-kranovye-kr-140/product/relsy-kr140-novye')
  assert.equal(craneAccessories({ ...rail('TM-0000'), title: 'КР70' }), null)
  assert.equal(craneAccessories({ ...rail('TM-0084'), condition: 'used' }), null)
  assert.equal(craneAccessories({ ...rail('TM-0084'), categorySlug: 'other' }), null)
})

test('эластичные прижимы по точной маркировке КР без прокладок и повторов из разных техлистов', () => {
  for (const [code, count] of [['КР70', 15], ['КР80', 12], ['КР100', 20], ['КР120', 17], ['КР140', 8]]) {
    const clips = craneClips(code)
    assert.equal(clips.length, count)
    assert.equal(new Set(clips.map(c => c.href)).size, count)
    for (const clip of clips) {
      assert.match(clip.href, /^\/catalog\/elastichnye-krepleniya-podkranovyh-relsov\/(boltovye|privarnye)-prizhimy\/product\//)
      assert.ok(clip.sources.every(s => s.label === code.replace('КР', 'KP')))
    }
  }
  assert.equal(craneClips('КР70')[0].name, 'BEKET 105/36/13')
  assert.equal(craneClips('КР70')[0].href, '/catalog/elastichnye-krepleniya-podkranovyh-relsov/privarnye-prizhimy/product/beket-beket-105-36-13')
  assert.deepEqual(craneClips('КР7'), [])
})

test('фильтры крепления и прокладки сохраняют профиль, уточняют упор и допускают пустой результат', () => {
  assert.deepEqual(craneClips('КР70', 'bolted').map(c => c.name), ['BEKET 415/38/14', 'BEKET 415/38/21'])
  assert.deepEqual(craneClips('КР70', 'bolted', 'without').map(c => c.name), ['BEKET 415/38/21'])
  assert.equal(craneClips('КР70', 'welded').length, 13)
  assert.equal(craneClips('КР70', '', 'with').length, 8)
  const sinchold = craneClips('КР120', 'bolted', 'with').find(c => c.name === 'Sinchold 3222/17/44')
  assert.deepEqual(sinchold.sources[0].conditions, ['with S'])
  assert.deepEqual(craneClips('КР7', 'welded', 'without'), [])
  assert.equal(craneClips('КР70').length, 15)
})

test('КР120 — сброс фильтра сохраняет прижим с прокладкой и позволяет убрать его одним нажатием', () => {
  const clip = mount => craneClips('КР120', '', mount).find(item => item.name === 'BEKET K16/39/18')
  const request = clipSelection('КР120', []).toggle(clip('with'))
  const selected = clipSelection('КР120', request)
  assert.equal(selected.includes(clip('')), true)
  assert.deepEqual(request, ['Эластичный прижим BEKET K16/39/18 для КР120 (с прокладкой)'])
  assert.deepEqual(selected.toggle(clip('')), [])
  assert.equal(selected.includes(clip('without')), false)
  assert.deepEqual(selected.toggle(clip('without')), ['Эластичный прижим BEKET K16/39/18 для КР120 (без прокладки)'])
})

test('конкретные эластичные прижимы заменяют запрос подбора, удаляются по одному и вместе, не затрагивая планку', () => {
  const plank = 'Планка (лапка) прижимная по чертежу заказчика (TM-0835)'
  const selection = rows => clipSelection('КР70', rows)
  const [a, b] = craneClips('КР70', 'bolted')
  const general = selection([plank]).toggle()
  assert.deepEqual(general, [plank, 'Подбор эластичного прижима для КР70 с учётом условий монтажа'])
  const first = selection(general).toggle(a)
  assert.deepEqual(first, [plank, 'Эластичный прижим BEKET 415/38/14 для КР70 (с прокладкой)'])
  const both = selection(first).toggle(b)
  assert.equal(selection(both).count, 2)
  assert.equal(selection(both).includes(b), true)
  assert.deepEqual(selection(both).toggle(b), first)
  assert.deepEqual(selection(both).toggle(), [plank])
  assert.deepEqual(selection(first).toggle(a), [plank])
  assert.deepEqual(selection(general).toggle(), [plank])
})
