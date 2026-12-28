import { test } from 'node:test'
import assert from 'node:assert/strict'
import { plainText, formatSpec, jsonForHtml, paragraphs } from '../src/shared/lib/plain-text.ts'
import { getMetadata } from '../src/shared/seo/metadata.ts'
import { pageMeta, catalogMeta } from '../src/shared/seo/meta-traer.ts'
import { productMeta } from '../src/shared/seo/meta-tovary.ts'
import { buildProductFaq } from '../src/shared/lib/product-faq.ts'
import { detailRoute, productPath, rendersOnServer, isUnknownCatalogSelection, catalogPath, catalogSelection, legacyCatalogRedirect, isKnownPath } from '../src/shared/seo/route-data.ts'
import { siteOrigin, hostRedirect, publicRequestUrl } from '../src/renderer/site-origin.ts'
import { apiOriginList, fetchFromApi } from '../src/renderer/api-fetch.ts'

test('legacy HTML units become safe readable text without changing units', () => {
  assert.equal(formatSpec('0,25', 'м<sup>3</sup>'), '0,25 м³')
  assert.equal(plainText('м&lt;sup&gt;2&lt;/sup&gt; &amp; &nbsp;'), 'м² &')
  assert.equal(plainText('<script>alert(1)</script><b>15</b>&nbsp;мм'), '15 мм')
  assert.equal(plainText('x < 5'), 'x < 5')
  assert.equal(plainText('&#99999999;'), '')
})
test('JSON serialization cannot terminate the containing script', () => {
  const value = { description: '</script><script>alert(1)</script>\u2028&' }
  const json = jsonForHtml(value)
  assert.ok(!json.includes('<') && !json.includes('&'))
  assert.deepEqual(JSON.parse(json), value)
})
test('product metadata is unique, self canonical and uses the configured domain', () => {
  const product = { slug: 'bolt', title: 'Болт М22', gost: 'ГОСТ 16017', images: [], categorySlug: 'fasteners', description: 'Закладной болт' }
  const url = productPath(product)
  const data = { url, siteUrl: 'https://catalog.example', status: 200, ssr: true, product }
  const meta = getMetadata(url + '?utm_source=test', data)
  assert.equal(meta.canonical, 'https://catalog.example/catalog/fasteners/product/bolt')
  assert.match(meta.title, /Болт М22/)
  assert.match(meta.description, /^Болт М22\. /)
  assert.deepEqual(detailRoute(url), { kind: 'product', slug: 'bolt' })
})
test('404 pages omit canonical and stay out of the index', () => {
  for (const url of ['/catalog/fasteners/product/missing', '/documents']) {
    const meta = getMetadata(url, { url, siteUrl: 'https://catalog.example', status: 404, ssr: true })
    assert.equal(meta.canonical, null)
    assert.match(meta.robots, /^noindex/)
  }
})
test('public navigation clears noindex and stale service metadata', () => {
  const data = { url: '/', siteUrl: 'https://catalog.example', status: 200, ssr: false }
  assert.match(getMetadata('/cart', data).robots, /noindex/)
  assert.match(getMetadata('/about', data).robots, /^index/)
  assert.notEqual(getMetadata('/about', data).title, getMetadata('/contacts', data).title)
  assert.deepEqual(getMetadata('/about', data).jsonLd, [])
})

test('words for site search never reach meta tags or structured data', () => {
  const product = { slug: 'bolt', title: 'Болт М22', gost: 'ГОСТ 16017', images: [], categorySlug: 'fasteners', description: 'Описание на странице' }
  const url = productPath(product)
  const data = { url, siteUrl: 'https://catalog.example', status: 200, ssr: true, product }
  const plain = getMetadata(url, data)
  for (const descriptionTags of [undefined, null, '', 'болд балт м-22 м22 крепеж', '<b>М22</b> &quot;ГОСТ&quot;']) {
    const meta = getMetadata(url, { ...data, product: { ...product, descriptionTags } })
    assert.deepEqual(meta, plain)
    assert.match(meta.description, /^Болт М22\. Материалы ВСП в каталоге ПроРельс/)
    assert.ok(!JSON.stringify(meta).includes('болд'))
  }
})
test('category pagination has its own canonical; filter variants remain out of the index', () => {
  const data = { url: '/catalog', siteUrl: 'https://catalog.example', status: 200, ssr: false, categories: [{ slug: 'rails', name: 'Рельсы', description: 'Железнодорожные рельсы разных профилей', subcategories: [] }] }
  const meta = getMetadata('/catalog/rails?page=2', data)
  assert.equal(meta.canonical, 'https://catalog.example/catalog/rails?page=2')
  assert.match(meta.title, /страница 2/)
  assert.match(meta.robots, /^index/)
  assert.match(getMetadata('/catalog?search=rails', data).robots, /noindex/)
  for (const url of ['/catalog/rails?search=Р65', '/catalog/rails?sort=newest', '/catalog/rails?gost=7173', '/catalog/rails?attribute_type=r65', '/catalog/rails?category=rails']) {
    const variant = getMetadata(url, data)
    assert.match(variant.robots, /noindex/, url)
    assert.equal(variant.canonical, 'https://catalog.example/catalog/rails', url)
  }
})
test('sections live on static addresses; old ?category= addresses are moved there with a 301', () => {
  assert.equal(catalogPath(), '/catalog')
  assert.equal(catalogPath('rails'), '/catalog/rails')
  assert.equal(catalogPath('rails', 'r-65'), '/catalog/rails/r-65')
  assert.equal(catalogPath('', 'r-65'), '/catalog')
  assert.deepEqual(catalogSelection('/catalog'), { categorySlug: undefined, subcategorySlug: undefined })
  assert.deepEqual(catalogSelection('/catalog/rails'), { categorySlug: 'rails', subcategorySlug: undefined })
  assert.deepEqual(catalogSelection('/catalog/rails/r-65'), { categorySlug: 'rails', subcategorySlug: 'r-65' })
  for (const path of ['/catalog/rails/r-65/product/r65', '/catalog/rails/product/r65', '/catalogue', '/services/x', '/catalog/%E0'])
    assert.equal(catalogSelection(path), null, path)
  const legacy = (url) => { const parsed = new URL(url, 'https://x'); return legacyCatalogRedirect(parsed.pathname, parsed.searchParams) }
  assert.equal(legacy('/catalog?category=rails'), '/catalog/rails')
  assert.equal(legacy('/catalog?category=rails&subcategory=r-65'), '/catalog/rails/r-65')
  assert.equal(legacy('/catalog?category=rails&subcategory=r-65&page=3&search=%D1%80'), '/catalog/rails/r-65?page=3&search=%D1%80')
  assert.equal(legacy('/catalog?category=rails&subcategory='), '/catalog/rails')
  for (const url of ['/catalog', '/catalog?search=x', '/catalog?category=', '/catalog/rails?category=bolts', '/about?category=rails'])
    assert.equal(legacy(url), null, url)
  const categories = [{ slug: 'rails', name: 'Рельсы', description: 'Описание', subcategories: [{ slug: 'r-65', name: 'Р65' }] }]
  const meta = getMetadata('/catalog/rails/r-65', { url: '/catalog/rails/r-65', siteUrl: 'https://catalog.example', status: 200, ssr: true, categories })
  assert.equal(meta.canonical, 'https://catalog.example/catalog/rails/r-65')
  assert.match(meta.robots, /^index/)
  assert.ok(isKnownPath('/catalog/rails') && isKnownPath('/catalog/rails/r-65'))
})
test('product descriptions keep their paragraphs', () => {
  assert.deepEqual(paragraphs('Первый абзац.\r\n\r\nВторой абзац.\n\n\nТретий'), ['Первый абзац.', 'Второй абзац.', 'Третий'])
  assert.deepEqual(paragraphs('Одна строка\nс переносом'), ['Одна строка с переносом'])
  assert.deepEqual(paragraphs('  \n\n  '), [])
  assert.deepEqual(paragraphs(null), [])
  assert.deepEqual(paragraphs('<b>15</b>&nbsp;мм\n\nдалее'), ['15 мм', 'далее'])
})

test('the retired tatrels.ru origin becomes traer.ru in canonical and social links', () => {
  for (const old of ['https://tatrels.ru', 'https://tatrels.ru/', 'http://tatrels.ru', 'https://www.tatrels.ru', 'https://www.traer.ru']) {
    assert.equal(siteOrigin(old), 'https://traer.ru')
  }
  assert.equal(siteOrigin('https://traer.ru'), 'https://traer.ru')
  assert.equal(siteOrigin('http://localhost:3000'), 'http://localhost:3000')
  assert.throws(() => siteOrigin('https://tatrels.ru/catalog'), /must be an HTTP\(S\) origin/)
  assert.throws(() => siteOrigin(undefined), /SITE_URL is required/)

  const service = { slug: 'rezka-rels', title: 'Резка рельсов', description: 'Режем рельсы.', image: '/uploads/rezka.jpg' }
  const url = '/services/rezka-rels'
  const meta = getMetadata(url, { url, siteUrl: siteOrigin('https://tatrels.ru'), status: 200, ssr: true, service })
  assert.equal(meta.canonical, 'https://traer.ru/services/rezka-rels')
  assert.equal(meta.image, 'https://traer.ru/uploads/rezka.jpg')
  assert.ok(!JSON.stringify(meta).includes('tatrels.ru/'))

  const home = getMetadata('/', { url: '/', siteUrl: siteOrigin('https://tatrels.ru'), status: 200, ssr: true })
  const organization = home.jsonLd.find((item) => item['@type'] === 'Organization')
  assert.equal(organization.url, 'https://traer.ru')
  assert.equal(organization.email, 'zakaz@prorelsa.ru')
  assert.deepEqual([organization.name, organization.alternateName, organization.legalName, organization.taxID], ['ИНВИА', undefined, 'ООО «ИНВИА»', '1648052000'], 'brand and legal entity are tied together')
  assert.equal(meta.jsonLd[0].provider.legalName, 'ООО «ИНВИА»')
  assert.ok(!JSON.stringify(home).includes('tatrels'))
})

test('SSR falls back to the public API origin when the configured one fails', async () => {
  assert.deepEqual(apiOriginList('http://api:3001', 'https://traer.ru', 'https://traer.ru'), ['http://api:3001', 'https://traer.ru'])
  const calls = []
  const fakeFetch = (responses) => async (url) => {
    calls.push(url)
    const next = responses.shift()
    if (next instanceof Error) throw next
    return new Response('{}', { status: next })
  }
  const origins = ['http://dead', 'https://traer.ru']

  const recovered = await fetchFromApi(origins, '/api/product/bolt', 1000, fakeFetch([new Error('ECONNREFUSED'), 200]))
  assert.equal(recovered.status, 200)
  assert.deepEqual(calls, ['http://dead/api/product/bolt', 'https://traer.ru/api/product/bolt'])

  calls.length = 0
  assert.equal((await fetchFromApi(origins, '/api/product/x', 1000, fakeFetch([502, 200]))).status, 200)
  assert.equal(calls.length, 2)

  calls.length = 0
  assert.equal((await fetchFromApi(origins, '/api/product/x', 1000, fakeFetch([404]))).status, 404)
  assert.equal(calls.length, 1, 'a real 404 must not be retried')

  assert.equal((await fetchFromApi(origins, '/api/product/x', 1000, fakeFetch([500, 503]))).status, 503)
  await assert.rejects(fetchFromApi(origins, '/api/product/x', 1000, fakeFetch([new Error('a'), new Error('b')])), /b/)
})

test('О компании: полные метатеги и постоянный адрес без параметров', () => {
  const siteUrl = 'https://prorelsa.ru'
  const url = '/about/?utm_source=test'
  const meta = getMetadata(url, { url, siteUrl, status: 200, ssr: true })
  assert.equal(meta.title, 'О компании ПроРельс | Материалы для железнодорожных и крановых путей')
  assert.equal(meta.description, 'Поставляем рельсы, шпалы и скрепления со складов в Зеленодольске и Екатеринбурге. Комплектуем заказы по ведомости и организуем доставку на объект.')
  assert.equal(meta.socialDescription, meta.description)
  assert.equal(meta.canonical, siteUrl + '/about')
})

test('meta from the table wins; templates in the same style cover what the table lacks', () => {
  const at = (url, extra = {}) => getMetadata(url, { url, siteUrl: 'https://traer.ru', status: 200, ssr: true, ...extra }, productMeta)
  assert.deepEqual([at('/about').title, at('/about').description], pageMeta['/about'])
  const service = { slug: 'rezka-rels', title: 'Резка рельсов', description: 'Режем рельсы.' }
  assert.deepEqual([at('/services/rezka-rels', { service }).title, at('/services/rezka-rels', { service }).description], pageMeta['/services/rezka-rels'])
  assert.equal(at('/services/novaya', { service: { ...service, slug: 'novaya' } }).title, 'Резка рельсов: услуга и расчёт стоимости | ПроРельс')

  const categories = [{ slug: 'zhd-shpaly', name: 'ЖД шпалы', description: 'Описание из базы', subcategories: [{ slug: 'derevyannye-shpaly', name: 'Деревянные шпалы' }, { slug: 'novaya', name: 'Новая категория' }] }]
  assert.equal(at('/catalog/zhd-shpaly', { categories }).title, catalogMeta['zhd-shpaly'][0])
  assert.equal(at('/catalog/zhd-shpaly/derevyannye-shpaly', { categories }).description, catalogMeta['zhd-shpaly/derevyannye-shpaly'][1])
  assert.equal(at('/catalog/zhd-shpaly?page=2', { categories }).title, catalogMeta['zhd-shpaly'][0].replace(/ \| ПроРельс$/, ' — страница 2 | ПроРельс'))
  assert.equal(at('/catalog/zhd-shpaly/novaya', { categories }).title, 'Новая категория: купить, цена | ПроРельс')

  const slug = Object.keys(productMeta)[0]
  const product = { slug, title: 'Название из базы', images: [], categorySlug: 'x', description: 'Текст карточки' }
  const own = at(productPath(product), { product })
  assert.deepEqual([own.title, own.description, own.socialDescription], [...productMeta[slug], productMeta[slug][1]])
  const fresh = { ...product, slug: 'novyj-tovar', title: 'Новый товар' }
  assert.equal(at(productPath(fresh), { product: fresh }).title, 'Новый товар: купить, цена | ПроРельс')
  assert.equal(at(productPath(product), { product: { ...product, descriptionTags: 'слова для поиска по сайту' } }).description, productMeta[slug][1], 'search words do not replace the table')
})
test('the table covers every public page and gives each page its own title', () => {
  for (const path of ['/', '/catalog', '/services', '/about', '/contacts', '/delivery', '/calculator', '/privacy']) assert.ok(pageMeta[path]?.[0] && pageMeta[path]?.[1], path)
  const titles = [...Object.values(pageMeta), ...Object.values(catalogMeta), ...Object.values(productMeta)].map(([title]) => title)
  assert.equal(new Set(titles).size, titles.length)
})
test('public pages are rendered on the server; cart and admin stay in the browser', () => {
  for (const path of ['/', '/catalog', '/services', '/about', '/contacts', '/delivery', '/price', '/privacy', '/catalog/rails/product/r65', '/services/rezka', '/missing']) assert.equal(rendersOnServer(path), true, path)
  for (const path of ['/cart', '/admin', '/admin/login', '/admin/products']) assert.equal(rendersOnServer(path), false, path)
  assert.equal(rendersOnServer('/administration'), true)
})
test('every product page carries Product markup: without a price the Offer says «Цена по запросу»', () => {
  const product = { sku: 'TM-0033', slug: 'bolt', title: 'Болт закладной М22х175', gost: 'ГОСТ 16017-79', condition: 'new', price: null, stock: 0, images: ['/uploads/bolt.jpg'], categorySlug: 'zhd-krepezh', subcategorySlug: 'bolty', category: { name: 'ЖД крепеж' }, subcategory: { name: 'Болты' }, description: 'Закладной болт крепит подкладку к шпале.', specs: [{ label: 'ГОСТ', value: '16017-79.' }, { label: 'Масса', value: '0,65', unit: 'кг' }, { label: 'Пусто', value: '' }] }
  const url = productPath(product)
  const markup = (value) => getMetadata(url, { url, siteUrl: 'https://traer.ru', status: 200, ssr: true, product: value }).jsonLd.find((item) => item['@type'] === 'Product')
  for (const value of [product, { ...product, price: 0 }]) {
    const onRequest = markup(value)
    assert.equal(onRequest.offers.price, undefined, 'no fake price')
    assert.deepEqual(onRequest.offers.priceSpecification, { '@type': 'PriceSpecification', priceCurrency: 'RUB', description: 'Цена по запросу' })
    assert.equal(onRequest.offers.priceCurrency, 'RUB')
    assert.equal(onRequest.offers.availability, 'https://schema.org/BackOrder')
  }
  assert.deepEqual(markup({ ...product, specs: [{ label: 'Марка', value: 'Gantrex' }] }).brand, { '@type': 'Brand', name: 'Gantrex' })
  assert.equal(markup(product).brand, undefined, 'no brand spec — no brand')
  const item = markup({ ...product, price: 1250, stock: 40 })
  assert.equal(item.name, 'Болт закладной М22х175')
  assert.equal(item.sku, 'TM-0033')
  assert.equal(item.url, 'https://traer.ru/catalog/zhd-krepezh/bolty/product/bolt')
  assert.deepEqual(item.image, ['https://traer.ru/uploads/bolt.jpg'])
  assert.equal(item.category, 'ЖД крепеж / Болты')
  assert.equal(item.itemCondition, 'https://schema.org/NewCondition')
  assert.deepEqual(item.additionalProperty.map((property) => [property.name, property.value, property.unitText]), [['ГОСТ', 'ГОСТ 16017-79', undefined], ['Масса', '0,65', 'кг']])
  const crumbs = getMetadata(url, { url, siteUrl: 'https://traer.ru', status: 200, ssr: true, product }).jsonLd.filter((entry) => entry['@type'] === 'BreadcrumbList')
  assert.equal(crumbs.length, 1)
  assert.deepEqual(crumbs[0].itemListElement.map((entry) => [entry.position, entry.name, entry.item]), [
    [1, 'Главная', 'https://traer.ru/'], [2, 'Каталог', 'https://traer.ru/catalog'], [3, 'ЖД крепеж', 'https://traer.ru/catalog/zhd-krepezh'],
    [4, 'Болты', 'https://traer.ru/catalog/zhd-krepezh/bolty'], [5, 'Болт закладной М22х175', 'https://traer.ru/catalog/zhd-krepezh/bolty/product/bolt'],
  ])

  const priced = markup({ ...product, price: 1250, stock: 40, images: [] })
  assert.deepEqual(priced.offers, { '@type': 'Offer', price: 1250, priceCurrency: 'RUB', availability: 'https://schema.org/InStock', url: item.url, itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: 'ИНВИА', legalName: 'ООО «ИНВИА»', taxID: '1648052000' } })
  assert.equal(priced.image, undefined)
  assert.equal(markup({ ...product, price: 900, stock: 0 }).offers.availability, 'https://schema.org/BackOrder')
})
test('www and the retired domain redirect to the same page on traer.ru; the main host keeps https in redirects', () => {
  const site = 'https://traer.ru'
  assert.equal(hostRedirect('http://www.traer.ru/catalog?category=rails&page=2', 'GET', site), 'https://traer.ru/catalog?category=rails&page=2')
  assert.equal(hostRedirect('http://tatrels.ru/catalog/zhd/product/bolt', 'HEAD', site), 'https://traer.ru/catalog/zhd/product/bolt')
  assert.equal(hostRedirect('http://www.tatrels.ru/', 'GET', site), 'https://traer.ru/')
  assert.equal(hostRedirect('http://traer.ru/catalog', 'GET', site), null)
  assert.equal(hostRedirect('http://www.traer.ru/api/request', 'POST', site), null, 'form posts are never redirected')
  assert.equal(hostRedirect('http://app:3000/catalog', 'GET', site), null, 'internal requests pass through')
  assert.equal(hostRedirect('http://tatrels.ru/', 'GET', 'http://localhost:3000'), null, 'old domain maps only to the real site')
  assert.equal(hostRedirect('http://www.localhost:3000/', 'GET', 'http://localhost:3000'), 'http://localhost:3000/')

  assert.equal(publicRequestUrl('http://traer.ru/catalog/?page=2', site), 'https://traer.ru/catalog/?page=2')
  assert.equal(publicRequestUrl('http://127.0.0.1:3011/catalog/', site), 'http://127.0.0.1:3011/catalog/')
  assert.equal(publicRequestUrl('http://localhost:3000/x', 'http://localhost:3000'), 'http://localhost:3000/x')
})

test('moved product slugs lead straight to a current slug', async () => {
  const { PRODUCT_SLUG_MOVES, movedProductSlug } = await import('../src/shared/seo/product-slug-moves.ts')
  const olds = Object.keys(PRODUCT_SLUG_MOVES)
  const news = Object.values(PRODUCT_SLUG_MOVES)
  assert.equal(new Set(news).size, news.length)
  for (const slug of news) assert.equal(movedProductSlug(slug), undefined)
  assert.ok(olds.every((slug) => /^[a-z0-9-]+$/.test(slug)) && news.every((slug) => /^[a-z0-9-]+$/.test(slug)))
  assert.equal(movedProductSlug('bashmak-kolesosbrasyvayushchij-ksb-r'), 'bashmak-kolesosbrasyvayushchij-ksb-r-tm0376')
  assert.equal(movedProductSlug('__proto__'), undefined)
  assert.equal(movedProductSlug('bolt'), undefined)
})

test('product page carries FAQPage with the same questions and answers as the visible block; Product markup stays', () => {
  const product = { slug: 'r65', title: 'Железнодорожные рельсы Р-65', gost: 'ГОСТ Р 51685-2013', price: 98000, stock: 0, condition: 'new', images: [], categorySlug: 'zheleznodorozhnye-relsy', sku: 'TM-0039', description: 'Рельс', specs: [{ label: 'Метров в тонне', value: '15,4', unit: 'м' }] }
  const url = productPath(product)
  const meta = getMetadata(url, { url, siteUrl: 'https://catalog.example', status: 200, ssr: true, product })
  assert.deepEqual(meta.jsonLd.map((item) => item['@type']), ['Product', 'FAQPage', 'BreadcrumbList'])
  assert.deepEqual(getMetadata(url, { url, siteUrl: 'https://catalog.example', status: 200, ssr: true, product: { ...product, price: null } }).jsonLd.map((item) => item['@type']), ['Product', 'FAQPage', 'BreadcrumbList'], 'Product and FAQ stay without a price')
  const faq = meta.jsonLd[1]
  assert.equal(faq['@context'], 'https://schema.org')
  const visible = buildProductFaq(product)
  assert.deepEqual(faq.mainEntity, visible.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })))
  assert.ok(faq.mainEntity.length >= 4)
  assert.ok(!JSON.stringify(meta.jsonLd[0]).includes('Question'))
  assert.equal(getMetadata('/about', { url: '/about', siteUrl: 'https://catalog.example', status: 200, ssr: false }).jsonLd.length, 0)
})

test('catalog address with a section or category missing from the database is a 404, not an empty catalog', () => {
  const categories = [{ slug: 'rails', subcategories: [{ slug: 'r-65' }] }, { slug: 'bolts', subcategories: [] }]
  const unknown = (path) => isUnknownCatalogSelection(catalogSelection(path), categories)
  for (const path of ['/catalog', '/catalog/rails', '/catalog/rails/r-65', '/catalog/bolts'])
    assert.equal(unknown(path), false, path)
  for (const path of ['/catalog/test', '/catalog/rails/test', '/catalog/bolts/r-65', '/catalog/RAILS'])
    assert.equal(unknown(path), true, path)
  const meta = getMetadata('/catalog/test', { url: '/catalog/test', siteUrl: 'https://catalog.example', status: 404, ssr: true, categories })
  assert.equal(meta.title, 'Страница не найдена | ПроРельс')
  assert.match(meta.robots, /noindex/)
})

test('articles list: title, canonical and noindex follow the catalog pagination rules', () => {
  const data = (url) => ({ url, siteUrl: 'https://catalog.example', status: 200, ssr: true })
  const first = getMetadata('/stati', data('/stati'))
  assert.equal(first.title, 'Статьи о материалах ВСП: рельсы, шпалы, стрелочные переводы | ПроРельс')
  assert.equal(first.canonical, 'https://catalog.example/stati')
  assert.match(first.robots, /^index/)
  assert.equal(first.jsonLd[0]['@type'], 'CollectionPage')
  const second = getMetadata('/stati?page=2&utm_source=x', data('/stati?page=2'))
  assert.equal(second.title, 'Статьи о материалах ВСП: рельсы, шпалы, стрелочные переводы — страница 2 | ПроРельс')
  assert.equal(second.canonical, 'https://catalog.example/stati?page=2')
  assert.match(second.robots, /^index/)
  assert.equal(getMetadata('/stati?page=1', data('/stati?page=1')).canonical, 'https://catalog.example/stati')
  assert.equal(getMetadata('/stati?page=abc', data('/stati?page=abc')).canonical, 'https://catalog.example/stati')
  assert.match(getMetadata('/stati?sort=x', data('/stati?sort=x')).robots, /noindex/)
  const missing = getMetadata('/stati?page=99', { ...data('/stati?page=99'), status: 404 })
  assert.equal(missing.title, 'Страница не найдена | ПроРельс')
  assert.match(missing.robots, /noindex/)
})

test('article metadata: title with brand, Article/FAQPage markup without BreadcrumbList, no FAQPage without questions', () => {
  const base = { id: 1, slug: 'relsy-r65', title: 'Рельсы Р65 и Р50: как выбрать', description: 'Что учесть при выборе рельсов.', h1: 'Как выбрать рельсы', category: 'Рельсы', image: '/uploads/a.webp', publishedAt: '2026-10-01T00:00:00.000Z', updatedAt: '2026-10-05T00:00:00.000Z', readingMinutes: 5, published: true, products: [], services: [], related: [] }
  const faqBody = '<h2>Частые вопросы</h2><h3>Чем Р65 отличается от Р50?</h3><p>Массой метра.</p>'
  const siteUrl = 'https://catalog.example'
  const meta = getMetadata('/stati/relsy-r65', { url: '/stati/relsy-r65', siteUrl, status: 200, ssr: true, article: { ...base, body: faqBody } })
  assert.equal(meta.title, 'Рельсы Р65 и Р50: как выбрать | ПроРельс')
  assert.equal(meta.description, base.description)
  assert.equal(meta.canonical, `${siteUrl}/stati/relsy-r65`)
  assert.equal(meta.image, `${siteUrl}/uploads/a.webp`)
  assert.match(meta.robots, /^index/)
  const types = meta.jsonLd.map((item) => item['@type'])
  assert.deepEqual(types, ['Article', 'FAQPage'])
  assert.ok(!types.includes('BreadcrumbList'))
  assert.equal(meta.jsonLd[0].headline, 'Как выбрать рельсы')
  assert.equal(meta.jsonLd[0].datePublished, base.publishedAt)
  assert.equal(meta.jsonLd[0].dateModified, base.updatedAt)
  const branded = getMetadata('/stati/relsy-r65', { url: '/stati/relsy-r65', siteUrl, status: 200, ssr: true, article: { ...base, title: 'Рельсы | ПроРельс', body: '<p>Текст</p>' } })
  assert.equal(branded.title, 'Рельсы | ПроРельс')
  const midBrand = getMetadata('/stati/relsy-r65', { url: '/stati/relsy-r65', siteUrl, status: 200, ssr: true, article: { ...base, title: 'Паспорт поставщика #ПроРельс - реквизиты ООО «ИНВИА»', body: '<p>Текст</p>' } })
  assert.equal(midBrand.title, 'Паспорт поставщика #ПроРельс - реквизиты ООО «ИНВИА»')
  assert.ok(!branded.jsonLd.some((item) => item['@type'] === 'FAQPage'))
  const gone = getMetadata('/stati/nope', { url: '/stati/nope', siteUrl, status: 404, ssr: true })
  assert.equal(gone.title, 'Статья не найдена | ПроРельс')
  assert.match(gone.robots, /noindex/)
})
test('FAQ page is indexable and its FAQPage markup repeats the visible questions word for word', async () => {
  const { SITE_FAQ } = await import('../src/shared/lib/site-faq.ts')
  assert.ok(isKnownPath('/faq') && rendersOnServer('/faq'))
  const meta = getMetadata('/faq', { url: '/faq', siteUrl: 'https://catalog.example', status: 200, ssr: true })
  assert.equal(meta.canonical, 'https://catalog.example/faq')
  assert.match(meta.robots, /^index/)
  assert.ok(meta.title.endsWith('| ПроРельс'))
  const faq = meta.jsonLd.find((item) => item['@type'] === 'FAQPage')
  assert.deepEqual(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), SITE_FAQ.map((item) => [item.question, item.answer]))
  assert.equal(SITE_FAQ.length, 3)
  for (const item of SITE_FAQ) assert.ok(!/<|(^|[^а-яё])(мы|наш[а-яё]*|у нас)([^а-яё]|$)/i.test(item.answer), 'простой текст без HTML и без «мы/наш»')
})

// Аудит 11.11.2026: картинки без alt (карточки статей, миниатюры товара) и тяжёлый фон главной.
test('content images carry alt text; only the Metrika pixel stays empty', async () => {
  const { readdirSync, readFileSync, statSync } = await import('node:fs')
  const { join } = await import('node:path')
  const walk = dir => readdirSync(dir).flatMap(name => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : /\.tsx?$/.test(name) ? [path] : []
  })
  const offenders = walk('src')
    .filter(path => !path.includes('admin'))
    .flatMap(path => readFileSync(path, 'utf8').split('\n').filter(line => /alt=(""|\{''\}|\{""\})/.test(line) && !line.includes('mc.yandex.ru')).map(line => `${path}: ${line.trim()}`))
  assert.deepEqual(offenders, [])
})
test('home hero loads light WebP via <img>, not the 2048px JPEG as CSS background', async () => {
  const { readFileSync, statSync } = await import('node:fs')
  const hero = readFileSync('src/widgets/hero/ui/Hero.tsx', 'utf8')
  assert.ok(!hero.includes("bg-[url('/hero-fon.jpg')]"))
  assert.match(hero, /fetchPriority="high"/)
  for (const file of ['hero-fon-m.webp', 'hero-fon-1280.webp', 'hero-fon-1920.webp']) {
    assert.ok(hero.includes(`/${file}`), file)
    assert.ok(statSync(`public/${file}`).size < 150 * 1024, file)
  }
})

test('elastic fastener sections have their own title/description; catalog lists carry ItemList; atlas pages carry BreadcrumbList and ImageObject', () => {
  const siteUrl = 'https://prorelsa.ru'
  const category = { slug: 'elastichnye-krepleniya-podkranovyh-relsov', name: 'Эластичные крепления подкрановых рельсов', description: '', subcategories: [
    { slug: 'privarnye-prizhimy', name: 'Приварные прижимы' }, { slug: 'boltovye-prizhimy', name: 'Болтовые прижимы' }, { slug: 'podrelsovye-prokladki', name: 'Подрельсовые прокладки' }] }
  const metas = ['', '/privarnye-prizhimy', '/boltovye-prizhimy', '/podrelsovye-prokladki'].map((sub) => {
    const url = '/catalog/' + category.slug + sub
    return getMetadata(url, { url, siteUrl, status: 200, ssr: true, categories: [category] })
  })
  assert.equal(new Set(metas.map((meta) => meta.title)).size, 4)
  assert.equal(new Set(metas.map((meta) => meta.description)).size, 4)
  assert.ok(metas.every((meta) => /Gantrex/.test(meta.title) && meta.title.endsWith('| ПроРельс')))

  const items = [{ title: 'Болтовой прижим BEKET 101', slug: 'beket-beket-101', categorySlug: category.slug, subcategorySlug: 'boltovye-prizhimy' }]
  const url = '/catalog/' + category.slug + '?page=3'
  const listMeta = getMetadata(url, { url, siteUrl, status: 200, ssr: true, categories: [category], catalog: { key: '', response: { items, pagination: { page: 3, limit: 24, total: 527, totalPages: 22 } } } })
  const list = listMeta.jsonLd.find((entry) => entry['@type'] === 'CollectionPage').mainEntity
  assert.equal(list.numberOfItems, 527)
  assert.deepEqual(list.itemListElement[0], { '@type': 'ListItem', position: 49, name: 'Болтовой прижим BEKET 101', url: siteUrl + '/catalog/' + category.slug + '/boltovye-prizhimy/product/beket-beket-101' })

  const atlas = getMetadata('/atlas/ars-4', { url: '/atlas/ars-4', siteUrl, status: 200, ssr: true })
  const crumbs = atlas.jsonLd.find((entry) => entry['@type'] === 'BreadcrumbList')
  assert.deepEqual(crumbs.itemListElement.map((entry) => entry.name), ['Главная', 'Атлас скреплений', 'Скрепление АРС-4'])
  assert.deepEqual(atlas.jsonLd.filter((entry) => entry['@type'] === 'ImageObject').map((entry) => entry.contentUrl), [siteUrl + '/atlas/ars-4.webp', siteUrl + '/atlas/ars-4-parts.webp'])
  assert.deepEqual(getMetadata('/atlas', { url: '/atlas', siteUrl, status: 200, ssr: true }).jsonLd.find((entry) => entry['@type'] === 'BreadcrumbList').itemListElement.length, 2)
})
