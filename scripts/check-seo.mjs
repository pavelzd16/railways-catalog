// Read-only smoke test of public SSR. Optional local origin, canonical origin and JSON report path.
import targets from './seo-targets.json' with { type: 'json' }
import { writeFile } from 'node:fs/promises'
import { setTimeout as pause } from 'node:timers/promises'

const origin = new URL(process.argv[2] || 'https://prorelsa.ru').origin
const canonical = new URL(process.argv[3] || origin).origin
async function read(path) {
  const response = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(20000) })
  if (response.status !== 200) throw Error(String(response.status))
  return response.text()
}
const sitemap = new Set([...((await read('/sitemap.xml')).matchAll(/<loc>(.*?)<\/loc>/g))].map(m => new URL(m[1]).pathname))
const products = [...sitemap].filter(p => p.includes('/product/'))
const reference = products.filter(p => p.startsWith('/catalog/elastichnye-krepleniya-podkranovyh-relsov/'))
console.log({ products: products.length, reference: reference.length, regular: products.length - reference.length })
const queue = ['/', '/catalog', ...targets.filter(p => !['/', '/catalog'].includes(p))]
const report = []
async function check(path) {
  const html = await read(path)
  const issues = []
  const check = (ok, issue) => { if (!ok) issues.push(issue) }
  const head = html.split('</head>')[0]
  const tag = re => head.match(re)?.[0] || ''
  const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
  check(sitemap.has(path), 'sitemap')
  check(/<title[^>]*>[^<]+<\/title>/i.test(head), 'title')
  check(/content="[^"]+"/.test(tag(/<meta [^>]*name="description"[^>]*>/i)), 'description')
  check(!/noindex/i.test(tag(/<meta [^>]*name="robots"[^>]*>/i)), 'noindex')
  check(tag(/<link [^>]*rel="canonical"[^>]*>/i).includes('href="' + canonical + path + '"'), 'canonical')
  check((body.match(/<h1\b/gi) || []).length === 1, 'h1')
  check(!/Загрузка (категорий|товаров)/i.test(body), 'loading')
  const links = new Set([...body.matchAll(/<a [^>]*href="([^"]*\/product\/[^"]+)"/g)].map(m => m[1]))
  if (path === '/' || path === '/catalog') check(links.size >= 2, 'product links')
  const ld = [...html.matchAll(/<script [^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].flatMap(m => JSON.parse(m[1]))
  if (path.includes('/product/')) {
    const product = ld.find(item => item['@type'] === 'Product')
    check(product?.sku && product.url === canonical + path, 'Product')
    const offer = product?.offers
    check(offer?.availability && offer.priceCurrency === 'RUB' && offer.url === canonical + path, 'Offer')
    check(ld.some(item => item['@type'] === 'BreadcrumbList'), 'BreadcrumbList')
    if (offer?.price != null) {
      const shown = body.replace(/<[^>]*>|&nbsp;|\s/g, '').replaceAll(',', '.')
      check(Number(offer.price) > 0 && shown.includes(String(offer.price)), 'visible price')
    } else check(offer?.priceSpecification?.description === 'Цена по запросу', 'price on request')
  } else if (path.startsWith('/catalog') && path !== '/catalog/relsy-r65') {
    const list = ld.find(item => item['@type'] === 'CollectionPage')?.mainEntity
    check(list?.['@type'] === 'ItemList' && list.itemListElement?.length > 0, 'ItemList')
    check(list?.itemListElement?.every(item => item.url.startsWith(canonical + '/') &&
      links.has(item.url.slice(canonical.length))), 'ItemList links')
  }
  return { path, links: links.size, schema: ld.map(v => v['@type']), issues }
}
async function worker() {
  while (queue.length) {
    const path = queue.shift()
    try { report.push(await check(path)) }
    catch (e) { report.push({ path, issues: [e.message] }) }
    await pause(350)
  }
}
await Promise.all([worker(), worker()])
const failed = report.filter(r => r.issues.length)
console.log({ targets: targets.length, checked: report.length, failed: failed.length })
for (const row of failed) console.log(row.path, row.issues.join(', '))
if (process.argv[4]) await writeFile(process.argv[4], JSON.stringify(report.sort((a,b) => a.path.localeCompare(b.path)), null, 2))
if (failed.length) process.exitCode = 1
