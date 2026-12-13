import { test } from 'node:test'
import assert from 'node:assert/strict'
import { detailRoute, isKnownPath, rendersOnServer } from '../src/shared/seo/route-data.ts'
import { getMetadata } from '../src/shared/seo/metadata.ts'

test('У поставок свой адрес и заголовок, отдельно от статей и условий доставки', () => {
  const siteUrl = 'https://prorelsa.ru'
  const page = url => getMetadata(url, { url, siteUrl, status: 200, ssr: true })
  assert.ok(isKnownPath('/postavki') && rendersOnServer('/postavki'))
  assert.equal(detailRoute('/postavki'), null)
  assert.equal(isKnownPath('/postavki/unknown'), false)
  const result = page('/postavki?utm_source=about')
  assert.equal(result.canonical, siteUrl + '/postavki')
  assert.match(result.title, /^Наши поставки .*ПроРельс$/)
  assert.match(result.robots, /^index/)
  assert.doesNotMatch(result.image, /warehouse/)
  assert.doesNotMatch(result.description, /фотограф/i)
  for (const path of ['/about', '/delivery', '/stati', '/proizvodstvo']) {
    assert.ok(isKnownPath(path))
    assert.notEqual(page(path).title, result.title)
  }
})
