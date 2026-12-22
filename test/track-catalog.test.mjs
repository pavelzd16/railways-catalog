import test from 'node:test'
import assert from 'node:assert/strict'
import * as catalog from '../src/entities/track3d/catalog.ts'

test('3D — полный список новых брусьев и переводов по срезу 22.12.2026', () => {
  const groups = [
    ['wood', 'brus-perevodnoj', '0093 0094 0095 0096 0097 0098 0099 0100 0101 0102 0103 0104 0924'],
    ['concrete', 'brus-zhelezobetonnyj', '0111 0114 0126 0923'],
    ['turnout', 'strelochnye-perevody-r24-r33', '0246 0248 0249 0251 0260 0892'],
    ['turnout', 'strelochnye-perevody-r50', '0244 0253 0255 0256 0258 0284 0899'],
    ['turnout', 'strelochnye-perevody-r65', '0243 0247 0252 0254 0259 0261 0262 0263 0264 0265 0267 0268 0269 0270 0271 0272 0273 0274 0275 0276 0277 0278 0279 0280 0281 0282 0283 0288 0897 0898'],
    ['turnout', 'perekrestnye-perevody-sezdy-peresecheniya', '0257 0266 0289 0903'],
    ['turnout', 'sbrasyvayushchie-strelki', '0250 0728'],
  ]
  assert.equal(catalog.trackItems.length, 66)
  for (const [family, slug, numbers] of groups) {
    const actual = catalog.trackItems.filter(item =>
      item.family === family && item.condition === 'new' && item.subcategorySlug === slug)
    assert.deepEqual(actual.map(item => item.sku).sort(), numbers.split(' ').map(n => 'TM-' + n))
  }
})

test('3D — требуется точное совпадение нового товара, группы и исполнения', () => {
  const wood = {
    sku: 'TM-0093', title: 'Брус переводной А1, тип 1 (Р65, 1/22)',
    condition: 'new', subcategorySlug: 'brus-perevodnoj', categorySlug: 'zhd-shpaly',
  }
  const changes = [
    { condition: 'used' }, { condition: 'service' }, { condition: undefined },
    { title: wood.title + ', старогодный' }, { title: wood.title + ' б/у' },
    { title: 'Брус переводной А1, тип 2 (Р65, 1/22)' },
    { subcategorySlug: 'brus-zhelezobetonnyj' }, { subcategorySlug: undefined },
    { categorySlug: 'strelochnye-perevody' }, { sku: 'TM-0000' }, { sku: 'TM-0924' },
  ]
  assert.equal(catalog.trackItem(wood)?.family, 'wood')
  for (const change of changes) assert.equal(catalog.trackItem({ ...wood, ...change }), undefined)
  for (const item of catalog.trackItems) assert.deepEqual(catalog.trackItem(item), item)
})
