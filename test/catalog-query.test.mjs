import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalogQuery, productQueryString } from '../src/shared/lib/catalog-query.ts'
import { loadCatalogResults } from '../src/shared/lib/catalog-results.ts'
import { catalogCategoryOrder } from '../src/shared/lib/category-groups.ts'

test('catalog SSR and browser use the same bounded filters and API names', () => {
  const params = new URLSearchParams('page=2&limit=500&search=болт+м22&condition=used&sort=price-asc&stock=in-stock&attribute_Длина=25&utm_source=test')
  const query = catalogQuery(params, 'relsy', 'r65')
  assert.equal(query.page, 2); assert.equal(query.limit, 100)
  const api = new URLSearchParams(productQueryString(query))
  assert.equal(api.get('categorySlug'), 'relsy'); assert.equal(api.get('subcategorySlug'), 'r65')
  assert.equal(api.get('search'), 'болт м22'); assert.equal(api.get('attribute_Длина'), '25')
  assert.equal(api.has('utm_source'), false)
})
test('invalid and empty query values cannot send NaN, negative pages or unsupported enums to API', () => {
  const query = catalogQuery(new URLSearchParams('page=-1&limit=abc&condition=bad&stock=bad&sort=bad&priceMin=NaN&priceMax=-4'))
  assert.equal(query.page, 1); assert.equal(query.limit, 20); assert.equal(query.sort, 'name')
  assert.equal(query.priceMin, undefined); assert.equal(query.priceMax, undefined)
  assert.equal(query.condition, undefined); assert.equal(query.stock, undefined)
  assert.equal(catalogQuery(new URLSearchParams('priceMin=0')).priceMin, 0)
})

test('all materials follows the sidebar order on desktop and accepts an explicit alphabetical sort', () => {
  const categories = [
    { id: 'rail', slug: 'zheleznodorozhnye-relsy' },
    { id: 'crane', slug: 'kranovye-relsy' },
    { id: 'sleepers', slug: 'zhd-shpaly' },
    { id: 'fasteners', slug: 'zhd-krepezh' },
    { id: 'turnouts', slug: 'strelochnye-perevody' },
    { id: 'plates', slug: 'zhd-podkladki' },
  ]
  const order = catalogCategoryOrder(categories)
  const params = new URLSearchParams('page=2&stock=in-stock')
  const desktop = new URLSearchParams(productQueryString(catalogQuery(params, undefined, undefined, order)))
  assert.equal(desktop.get('sort'), 'category')
  assert.equal(desktop.get('categoryOrder'), 'rail,crane,sleepers,fasteners,plates,turnouts')
  assert.equal(desktop.get('page'), '2')
  assert.equal(desktop.get('stock'), 'in-stock')
  assert.equal(catalogQuery(params).sort, 'name')

  params.set('sort', 'name')
  const alphabetical = catalogQuery(params, undefined, undefined, order)
  assert.equal(alphabetical.sort, 'name')
  assert.equal(alphabetical.categoryOrder, undefined)
})

function productPage(items, { page = 1, limit = 20 }) {
  const total = items.length
  const totalPages = Math.ceil(total / limit)
  return {
    items: items.slice((page - 1) * limit, page * limit),
    pagination: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPreviousPage: page > 1 },
  }
}

test('a search with no matches in the section uses the same common filters in other sections', async () => {
  const query = catalogQuery(
    new URLSearchParams('search=накладка+переходная&stock=in-stock&gost=Р65&sort=price-asc&page=2&limit=1'),
    'prokladki',
  )
  const products = [
    { id: '1', categorySlug: 'nakladki' },
    { id: '2', categorySlug: 'nakladki' },
  ]
  const queries = []
  const results = await loadCatalogResults(query, async (params) => {
    queries.push(params)
    return productPage(params.category ? [] : products, params)
  })

  assert.equal(queries.length, 2)
  assert.deepEqual(queries[1], { ...query, category: undefined, attributes: undefined })
  assert.equal(results.otherSections, 'found')
  assert.deepEqual(results.response, productPage(products, query))
})

test('section-specific filters are dropped and products from the selected scope are excluded before pagination', async () => {
  const query = catalogQuery(
    new URLSearchParams('search=рельс&attribute_length=25&page=2&limit=1'),
    'rails',
    'r65',
  )
  const outside = [
    { id: 'r50', categorySlug: 'rails', subcategorySlug: 'r50' },
    { id: 'kr70', categorySlug: 'crane-rails', subcategorySlug: 'r65' },
  ]
  const matches = [
    ...Array.from({ length: 100 }, (_, id) => ({ id, categorySlug: 'rails', subcategorySlug: 'r65' })),
    ...outside,
  ]
  const results = await loadCatalogResults(query, async (params) => {
    if (params.category) return productPage([], params)
    assert.equal(params.subcategory, undefined)
    assert.equal(params.attributes, undefined)
    return productPage(matches, params)
  })

  assert.equal(results.otherSections, 'found')
  assert.deepEqual(results.response, productPage(outside, query))
})

test('other sections are fetched only for a scoped text search with zero matches', async () => {
  const product = { id: '1', categorySlug: 'rails' }
  for (const [query, items] of [
    [catalogQuery(new URLSearchParams('search=рельс')), []],
    [catalogQuery(new URLSearchParams('search=+++'), 'rails'), []],
    [catalogQuery(new URLSearchParams('search=рельс&page=2'), 'rails'), [product]],
  ]) {
    let requests = 0
    const results = await loadCatalogResults(query, async (params) => {
      requests++
      return productPage(items, params)
    })
    assert.equal(requests, 1)
    assert.deepEqual(results, { response: productPage(items, query) })
  }
})
