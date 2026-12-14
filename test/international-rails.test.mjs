import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { railSpecs, internationalDrawings, mm, toeHeight } from '../src/entities/drawings/international.ts'
import { profiles, searchDrawings, catalogLink, comparisonLink, measurement } from '../src/entities/drawings/library.ts'
import { railFitProfiles } from '../src/pages/catalog/model/crane-fastener-profile-fit.ts'
import { railDrawing, drawingFittings } from '../src/pages/catalog/model/rail-drawings.ts'
import { section, sSection } from '../scripts/rail-section.mjs'
import { specialSpecs } from '../src/entities/drawings/special.ts'

test('16 зарубежных профилей, поиск с разными алфавитами, серия сравнения и ссылки', () => {
  assert.equal(internationalDrawings.length, 16)
  for (const [q, code] of [['А-100', 'A100'], ['СR 104', 'CR104'], ['MRS 87B', 'CR175'], ['171 CR', 'CR171'], ['TR87', 'CR175']]) {
    assert.equal(searchDrawings(q, 'Профили')[0].code, code)
  }
  for (const d of internationalDrawings) {
    assert.equal(d.sheets.length, 2)
    assert.equal(d.sheets[1].id, d.slug + '-podoshva')
    assert.equal(catalogLink(d), '/catalog/elastichnye-krepleniya-podkranovyh-relsov#rail-tables')
    assert.ok(comparisonLink(d).includes('&b=rels-' + d.series.toLowerCase()))
    const p = railSpecs.find(spec => spec.code === d.code)
    assert.equal(measurement(d, 'Высота рельса'), mm(p.h))
    for (const sheet of d.sheets) {
      const file = readFileSync('public/drawings/' + sheet.id + '.svg', 'utf8')
      assert.doesNotMatch(file, /NaN|Infinity|Wirth|AGICO|<image|<script/)
      for (const value of [p.code, p.standard, '>' + toeHeight(p) + '</text>']) assert.ok(file.includes(value), sheet.id + ' ' + value)
    }
  }
})

test('сечения без обратных участков, габариты, контроль площади и центра тяжести QU', () => {
  for (const p of railSpecs) {
    const { points } = section(p)
    assert.equal(Math.max(...points.map(([x]) => x)) * 2, p.b)
    assert.ok(Math.abs(Math.max(...points.map(([, y]) => y)) - p.h) < 1e-6)
    let area = 0, moment = 0
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1]
      const [u, v] = points[i]
      assert.ok(v <= y + 1e-6 && u >= -1e-6, p.code)
      const part = u * y - x * v
      area += part
      moment += part * (y + v) / 3
    }
    // Масса в карточке берётся из таблицы. Интеграл служит только проверкой порядка величины.
    assert.ok(Math.abs(area * .00785 / p.mass - 1) < .01, p.code)
    if (p.series === 'QU') {
      assert.ok(Math.abs(area / 100 - p.area) < .01, p.code)
      assert.ok(Math.abs(moment / area - p.center) < .06, p.code)
    }
  }
})

test('серия S — номинальные размеры, масса, поиск по маркировке и профиль сечения', () => {
  const expected = [
    ['S20', 'S 20', 100, 44, 82, 10, 19.84],
    ['S24', 'S-24', 115, 53, 90, 10, 24.43],
    ['S30', '30E1', 108, 60.3, 108, 12.3, 30.03],
    ['S33', '33 Е1', 134, 58, 105, 11, 33.47],
    ['S41A', 'S41 A', 138, 67, 125, 12, 41.24],
    ['S49', '49E1', 149, 67, 125, 14, 49.39],
  ]
  assert.deepEqual(profiles.filter(p => p.series === 'S').map(p => p.code), expected.map(([code]) => code))
  for (const [code, query, h, k, b, s, mass] of expected) {
    const d = railDrawing(code)
    assert.deepEqual(searchDrawings(query, 'Профили'), [d])
    assert.equal(d.mass, mass)
    assert.deepEqual(d.sheets[0].rows.slice(0, 4).map(([,v]) => v), [h,k,b,s].map(mm))
    const spec = specialSpecs.find(p => p.code === code)
    const points = sSection(spec)
    let area = 0
    for (let i = 1; i < points.length; i++) {
      const [x,y] = points[i-1], [u,v] = points[i]
      assert.ok(v <= y + 1e-6 && u >= -1e-6 && u <= b / 2 + 1e-6, code)
      area += u*y - x*v
    }
    assert.ok(Math.abs(area * .00785 / mass - 1) < .005, code)
    const svg = readFileSync('public/drawings/' + d.slug + '.svg', 'utf8')
    assert.doesNotMatch(svg, /NaN|Infinity|Wirth|voestalpine|ArcelorMittal/)
    for (const v of [h,k,b,s,spec.depth,spec.foot]) assert.ok(svg.includes('>' + mm(v) + '</text>'))
  }
  assert.equal(railDrawing('41E1 (S41-R10)').code, 'S41A')
  assert.equal(railDrawing('41E1 (S41A/10)').code, 'S41A')
  assert.equal(railDrawing('S41'), undefined)
  assert.equal(railDrawing('40E1 (S41-R14)'), undefined)
})

test('серия S — выноски на профиле, головке и подошве соответствуют таблицам', () => {
  for (const d of profiles.filter(p => p.series === 'S')) {
    assert.deepEqual(d.sheets.map(s => s.id), [d.slug, d.slug+'-golovka', d.slug+'-podoshva'])
    const [main,head,foot] = d.sheets
    const [h,k,b,s,depth,base,gap] = main.rows.map(([,v]) => Number(v.replace(',','.')))
    assert.ok(Math.abs(h-depth-base-gap) < 1e-6)
    assert.deepEqual(foot.rows.slice(0,5).map(([,v])=>v), [b,base,b/2,s/2,(b-s)/2].map(mm))
    assert.deepEqual(head.rows.slice(0,2).map(([,v])=>v), [k,depth].map(mm))
    for (const sheet of d.sheets) {
      const svg = readFileSync('public/drawings/' + sheet.id + '.svg', 'utf8')
      assert.doesNotMatch(svg, /NaN|Infinity|Wirth|voestalpine|ArcelorMittal/)
      const labels = Array.from(svg.matchAll(/<text [^>]+>([^<]+)<\/text>/g), m => m[1].replace(/^R|^B = |\*$/g,''))
      for (const [name,value] of [...sheet.rows,...(sheet.more ?? [])]) {
        const index = labels.indexOf(value)
        assert.ok(index >= 0, sheet.id + ' ' + name + ' ' + value)
        labels.splice(index,1)
      }
    }
  }
  const values = (code,i) => railDrawing(code).sheets[i].rows.map(([,v]) => v)
  assert.ok(values('S49',1).includes('15,267') && values('S49',1).includes('1:17,2'))
  assert.ok(values('S41A',2).includes('1:11,32') && values('S33',2).includes('1:13,67'))
  assert.ok(values('S24',2).includes('8,5') && values('S24',2).includes('13'))
  assert.ok(!railDrawing('S20').sheets[2].rows.some(([key]) => key.startsWith('Высота у края')))
})

test('52 точные маркировки связаны с 394 прижимами и 21 прокладкой без потери условий', () => {
  assert.equal(railFitProfiles.filter(p => railDrawing(p.label)).length, 52)
  for (const label of ['MRS87', 'MRS87A', 'MRS87A (PRI85R)', 'BS 105 A']) assert.equal(railDrawing(label), undefined)
  const items = new Set()
  for (const d of profiles.filter(p => p.series)) {
    const rows = drawingFittings(d)
    assert.ok(rows.length)
    assert.equal(new Set(rows.map(r => r.item)).size, rows.length)
    for (const { item, sources } of rows) {
      items.add(item)
      if (d.series === 'QU') assert.notEqual(item.type, 'pad')
      for (const { label, doc, conditions } of sources) {
        assert.equal(railDrawing(label), d)
        const original = railFitProfiles.find(p => p.label === label).items.get(item).get(doc)
        assert.deepEqual([...original], conditions)
      }
    }
  }
  assert.equal([...items].filter(i => i.type !== 'pad').length, 394)
  assert.equal([...items].filter(i => i.type === 'pad').length, 21)
})
