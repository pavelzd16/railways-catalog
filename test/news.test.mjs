import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { archive, findNews, newsDate, newsUrl, newsImage, selectNews, months } from '../src/entities/news/archive.ts'
import { isKnownPath, rendersOnServer } from '../src/shared/seo/route-data.ts'
import { getMetadata } from '../src/shared/seo/metadata.ts'

const page = { siteUrl: 'https://prorelsa.ru', ssr: true, status: 200 }
test('Каждая выжимка дополняет заголовок и полностью помещается в описание новости', () => {
  for (const n of archive) {
    const text = n.lead.trim()
    assert.ok(text && text !== n.title && !n.body.includes(text), n.slug)
    const sentences = new Intl.Segmenter('ru', { granularity: 'sentence' }).segment(text)
    assert.ok([...sentences].length <= 2, n.slug)
    assert.equal(getMetadata(newsUrl(n), page).description, text, n.slug)
  }
})
test('Архив и отдельные новости доступны по уникальным адресам, неизвестная новость даёт 404', () => {
  assert.ok(isKnownPath('/novosti'))
  assert.equal(new Set(archive.map(newsUrl)).size, archive.length)
  for (const n of archive) {
    const path = newsUrl(n)
    assert.match(path, /^\/novosti\/[a-z0-9-]+$/)
    assert.equal(findNews(path), n)
    assert.ok(isKnownPath(path) && rendersOnServer(path))
    assert.ok(!isKnownPath(path + '/test'))
    const meta = getMetadata(path, { ...page, url: path })
    assert.equal(meta.canonical, page.siteUrl + path)
    assert.equal(meta.image, page.siteUrl + newsImage(n))
    const story = meta.jsonLd.find(ld => ld['@type'] === 'NewsArticle')
    assert.equal(story.isBasedOn.datePublished, n.date)
    assert.equal(story.isBasedOn.url, n.source)
    assert.equal(story.datePublished, undefined)
    assert.match(n.source, /^https:\/\//)
    if (n.related) assert.ok(isKnownPath(n.related[1]))
  }
  assert.equal(isKnownPath('/novosti/no-page'), false)
  const list = getMetadata('/novosti?month=2026-10', {...page, url:'/novosti'})
  assert.equal(list.canonical, page.siteUrl + '/novosti')
  assert.equal(list.jsonLd[0].mainEntity.itemListElement.length, archive.length)
})
test('Сортировка соответствует источникам, дата публикации может отличаться от начала действия', () => {
  const snapshot = archive.filter(n => n.date >= '2026-06-13' && n.date <= '2026-12-13')
  assert.ok(snapshot.length >= 14)
  for (let m = 6; m <= 12; m++) assert.ok(months.includes('2026-' + String(m).padStart(2, '0')))
  assert.ok(archive.every((n, i) => !i || n.date <= archive[i-1].date))
  for (const n of snapshot) assert.equal(new Date(n.date).toISOString().slice(0, 10), n.date)
  assert.equal(newsDate(selectNews('СП 314.1325800.2017','2026-12','Нормативы')[0].date), '2 декабря 2026')
  assert.ok(selectNews('СП 314','2026-12','Краны').some(n => n.art === 'kranput'))
  assert.ok(selectNews('34664-2020','','').some(n => n.slug === 'gost-34664-2026'))
  assert.ok(selectNews('чита 3,2','2026-10','Краны').some(n => n.art === 'chita'))
  assert.deepEqual(selectNews('чита','2026-10','Трамвай'), [])
  assert.deepEqual(selectNews('','',''), archive)
})
test('Новостям соответствуют разные иллюстрации WebP в двух разрешениях', () => {
  assert.equal(new Set(archive.map(n => n.art)).size, archive.length)
  const contents = new Set()
  for (const n of archive) for (const small of [true,false]) {
    const f = readFileSync(new URL('../public' + newsImage(n, small), import.meta.url))
    assert.equal(f.toString('ascii', 8, 12), 'WEBP')
    assert.ok(f.length > 10000)
    assert.ok(n.alt.length > 15)
    contents.add(f.toString('base64'))
  }
  assert.equal(contents.size, archive.length * 2)
})
