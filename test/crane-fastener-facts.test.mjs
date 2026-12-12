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

test('Sinchold 9116/08/37 for S24 uses the supplier’s unpadded H configuration', () => {
  const clip = findFastener('Sinchold', '9116/08/37')
  const profile = railFitProfiles.find(entry => entry.key === searchKey('S24'))
  assert.ok(clip && profile)
  const sources = [...profile.items.get(clip)]
  assert.equal(sources.length, 1)
  assert.deepEqual([...sources[0][1]], ['without H'])
  assert.match(fitDocuments[sources[0][0]].title, /30\.11\.2026.*S24/)
})

test('Gantrex references for КР70 preserve the mounting and source for each part', () => {
  const clip = findFastener('Gantrex', '21/080/BQ')
  const pad = findFastener('Gantrex', 'MK6-RF-120')
  const kr70 = railFitProfiles.find(entry => entry.key === searchKey('КР-70'))
  const qu70 = railFitProfiles.find(entry => entry.key === searchKey('QU70'))
  assert.ok(clip && pad && kr70 && qu70)

  const clipSources = [...kr70.items.get(clip)]
  const padSources = [...kr70.items.get(pad)]
  assert.equal(clipSources.length, 1)
  assert.equal(padSources.length, 1)
  assert.deepEqual([...clipSources[0][1]], ['with'])
  assert.deepEqual([...padSources[0][1]], ['rail'])
  assert.match(fitDocuments[clipSources[0][0]].title, /РД 24\.090\.120-07.*табл\. Ц\.2/)
  assert.match(fitDocuments[padSources[0][0]].title, /РД 24\.090\.120-07.*табл\. Ц\.1/)
  assert.ok(!qu70.items.has(clip) && !qu70.items.has(pad))
})

test('MK3 has dimensional guidance without inferring any direct profile matches', () => {
  const item = findFastener('Sinchold', 'MK3')
  assert.ok(item)
  assert.deepEqual(itemRailProfiles(item), [])
  assert.match(findCraneReferenceProduct(item.slug).description, /на 5 мм меньше/)
})
