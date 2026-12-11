import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fastenerItems, findFastener, fitDocuments, searchKey } from '../src/pages/catalog/model/crane-fastener-markings.ts'
import { itemRailProfiles, railFitProfiles } from '../src/pages/catalog/model/crane-fastener-profile-fit.ts'
import { findCraneReferenceProduct } from '../src/pages/catalog/model/crane-reference-products.ts'
import { fastenerTypes } from '../src/pages/catalog/model/crane-fastener-series.ts'

test('the public reference catalog has a card and text provenance for every marking', () => {
  for (const item of fastenerItems) {
    const product = findCraneReferenceProduct(item.slug)
    assert.ok(product, item.code)
    assert.equal(product.sku, item.code)
    assert.equal(product.subcategorySlug, fastenerTypes[item.type].slug)
    assert.equal(product.price, null)
    assert.deepEqual(product.images, [])
    assert.ok(item.tables.length)
    for (const { doc } of item.tables) {
      assert.equal(fitDocuments[doc].brand, item.brand)
    }
  }
  assert.doesNotMatch(JSON.stringify(fitDocuments), /https?:|\/uploads\/|\/fasteners-docs\/|\.pdf\b/i)
  const controls = ['FastenerSelectionTables', 'RailProfileMatches', 'ProductPage']
    .map(name => readFileSync(new URL(`../src/pages/catalog/ui/${name}.tsx`, import.meta.url), 'utf8')).join('\n')
  assert.doesNotMatch(controls, /fastener-ru-docs|PDF открыть|<iframe|\/api\/fastener-source/i)
})

test('Sinchold 9220/20/45 for A100 uses the supplied sheet and retains its mounting condition', () => {
  const item = findFastener('Sinchold', '9220/20/45')
  assert.ok(item)
  const a100 = railFitProfiles.find(entry => entry.key === searchKey('А100'))
  assert.ok(a100)
  const sources = [...a100.items.get(item)]
  assert.equal(sources.length, 1)
  assert.deepEqual([...sources[0][1]], ['with Q'])
  assert.match(fitDocuments[sources[0][0]].title, /с\. 2/)
})

test('MK3 has dimensional guidance without inferring any direct profile matches', () => {
  const item = findFastener('Sinchold', 'MK3')
  assert.ok(item)
  assert.deepEqual(itemRailProfiles(item), [])
  assert.match(findCraneReferenceProduct(item.slug).description, /на 5 мм меньше/)
})
