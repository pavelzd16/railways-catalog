import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fastenings, atlasPath, fasteningAt, fasteningForSku } from '../src/features/fastenings/registry.ts'
import { composition, totalPrice } from '../src/features/fastenings/composition.ts'
import { productLinks } from '../src/features/fastenings/products.ts'
import { readContour } from '../src/features/fastenings/profiles.ts'
import { isKnownPath, rendersOnServer } from '../src/shared/seo/route-data.ts'
import { getMetadata } from '../src/shared/seo/metadata.ts'

test('Атлас — известные адреса, карточки, заголовки и изображения', () => {
  const siteUrl = 'https://prorelsa.ru'
  const pages = new Set()
  for (const f of fastenings) {
    const path = atlasPath(f)
    assert.equal(fasteningAt(path), f)
    assert.equal(fasteningForSku('TM-' + f.target), f)
    assert.ok(isKnownPath(path) && rendersOnServer(path))
    const meta = getMetadata(path, { url: path, siteUrl, status: 200, ssr: true })
    assert.equal(meta.canonical, siteUrl + path)
    assert.ok(meta.title.includes(f.name))
    pages.add(meta.title)
    for (const suffix of ['', '-parts']) {
      const file = readFileSync('public/atlas/' + f.slug + suffix + '.webp')
      assert.equal(file.toString('ascii', 8, 12), 'WEBP')
    }
    const parts = composition(f)
    assert.equal(parts.length, new Set(parts.map((p) => p.key)).size)
    assert.ok(parts.some((p) => p.key === f.focus))
    for (const p of parts) {
      if (p.sku) assert.match(productLinks[p.sku], /^\/catalog\/.+\/product\/.+/)
    }
    assert.ok(productLinks[f.target])
  }
  assert.equal(pages.size, 9)
  assert.equal(isKnownPath('/atlas/absent'), false)
  assert.equal(isKnownPath('/atlas/kd-65/sub'), false)
  assert.equal(fasteningForSku('TM-0890').slug, 'kb-65')
  assert.equal(fasteningForSku('TM-0039'), undefined)
})
test('Цены на подкладки не используются как стоимость узла, рельс исключён из количества', () => {
  for (const f of fastenings) {
    const details = composition(f)
    assert.equal(details.find((p) => p.key === 11).count, 0)
    if (f.family === 'КД') {
      assert.equal(f.sale, 'подкладка')
      assert.equal(details.find((p) => p.key === 7).count, 4)
    }
    if (f.family === 'КБ')
      assert.equal(
        details.reduce((x, p) => x + p.count, 0),
        21,
      )
  }
  assert.equal(totalPrice(12.3, 3), 36.9)
  for (const n of [0, 1.5, NaN, Infinity, -5, 100000]) assert.equal(totalPrice(12, n), null)
  assert.equal(totalPrice(null, 1), null)
})
test('В 3D используются профили Р50 и Р65 из чертежей сайта', () => {
  for (const [id, h, w] of [
    [50, 152, 132],
    [65, 180, 150],
  ]) {
    const points = readContour(readFileSync('public/drawings/rels-r' + id + '-kontur.svg', 'utf8'), h)
    assert.equal(Math.max(...points.map((p) => p[1])), h)
    assert.ok(Math.abs(Math.max(...points.map((p) => p[0])) * 2 - w) < 0.02)
  }
  assert.throws(() => readContour('<html>404</html>', 180))
})
