import { test } from 'node:test'
import assert from 'node:assert/strict'
import { directions, productionPath, findProduction, productionUrl } from '../src/entities/production/directions.ts'
import { guides } from '../src/entities/service/model/guide.ts'
import { isKnownPath, rendersOnServer, detailRoute } from '../src/shared/seo/route-data.ts'
import { getMetadata } from '../src/shared/seo/metadata.ts'

const siteUrl = 'https://prorelsa.ru'
const meta = (url, status = 200) => getMetadata(url, { url, siteUrl, status, ssr: true })

test('Раздел производства содержит восемь направлений с собственными адресами и заголовками', () => {
  const paths = directions.map(productionUrl)
  assert.equal(new Set(paths).size, 8)
  const collection = meta(productionPath).jsonLd.find(row => row['@type'] === 'CollectionPage')
  assert.deepEqual(collection.mainEntity.itemListElement.map(row => row.url), paths.map(path => siteUrl + path))
  const titles = new Set()
  for (const path of [productionPath, ...paths]) {
    assert.ok(isKnownPath(path) && rendersOnServer(path))
    assert.equal(detailRoute(path), null)
    const result = meta(path + '?utm_source=test')
    assert.equal(result.canonical, siteUrl + path)
    assert.match(result.robots, /^index/)
    assert.match(result.title, /ПроРельс/)
    titles.add(result.title)
    if (path !== productionPath) {
      const item = findProduction(path)
      assert.equal(result.description, item.summary)
      assert.equal(result.image, siteUrl + item.image)
      assert.equal(result.jsonLd.find(s => s['@type'] === 'Service').name, item.title)
    }
  }
  assert.equal(titles.size, 9)
  for (const path of [productionPath + '/missing', paths[0] + '/missing']) {
    assert.equal(isKnownPath(path), false)
    assert.equal(meta(path, 404).canonical, null)
  }
})

test('У каждого направления есть исходные данные для заявки и примеры из каталога или услуг', () => {
  for (const item of directions) {
    assert.match(item.key, /^[a-z0-9-]+$/)
    assert.match(item.image, /^\/(uploads|photo)\//)
    assert.equal(item.ask.length, 3)
    assert.ok(item.sample.length && item.hint.length)
    assert.ok(item.examples.length >= 3)
    for (const entry of [...item.examples, item.related]) {
      assert.match(entry.url, /^\/(services|catalog|chertezhi)(\/|$)/)
      assert.ok(isKnownPath(entry.url), entry.url)
      if (entry.url.startsWith('/services/')) assert.ok(guides.some(g => '/services/' + g.slug === entry.url))
      if (entry.sku) {
        assert.match(entry.sku, /^TM-\d+$/)
        assert.equal(detailRoute(entry.url)?.kind, 'product')
        assert.match(entry.image, /^\/uploads\//)
      }
    }
  }
})
