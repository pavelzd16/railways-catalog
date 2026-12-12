import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { railSpecs, internationalDrawings, mm, toeHeight } from '../src/entities/drawings/international.ts'
import { profiles, searchDrawings, catalogLink, comparisonLink, measurement } from '../src/entities/drawings/library.ts'
import { railFitProfiles } from '../src/pages/catalog/model/crane-fastener-profile-fit.ts'
import { railDrawing, drawingFittings } from '../src/pages/catalog/model/rail-drawings.ts'
import { section } from '../scripts/rail-section.mjs'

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

test('39 точных маркировок связаны с 387 прижимами и 18 прокладками без потери условий', () => {
  assert.equal(railFitProfiles.filter(p => railDrawing(p.label)).length, 39)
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
  assert.equal([...items].filter(i => i.type !== 'pad').length, 387)
  assert.equal([...items].filter(i => i.type === 'pad').length, 18)
})
