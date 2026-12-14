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

const europeanProfiles = profiles.filter(p => p.series === 'S' || p.series === 'UIC')

test('S и UIC — номинальные размеры, масса, поиск по маркировке и профиль сечения', () => {
  const expected = [
    ['S20', 'S 20', 100, 44, 82, 10, 19.84],
    ['S24', 'S-24', 115, 53, 90, 10, 24.43],
    ['S30', '30E1', 108, 60.3, 108, 12.3, 30.03],
    ['S31', 'S 31', 125, 56, 106, 12, 31.57],
    ['S33', '33 Е1', 134, 58, 105, 11, 33.47],
    ['S41A', 'S41 A', 138, 67, 125, 12, 41.24],
    ['S49', '49E1', 149, 67, 125, 14, 49.39],
    ['UIC54', '54 Е1', 159, 70, 140, 16, 54.77],
  ]
  assert.deepEqual(europeanProfiles.map(p => p.code), expected.map(([code]) => code))
  for (const [code, query, h, k, b, s, mass] of expected) {
    const d = railDrawing(code)
    assert.deepEqual(searchDrawings(query, 'Профили'), [d])
    assert.equal(d.mass, mass)
    assert.deepEqual(d.sheets[0].rows.slice(0, 4).map(([,v]) => v), [h,k,b,s].map(mm))
    const spec = specialSpecs.find(p => p.code === code)
    const marks = {}
    const points = sSection(spec, marks)
    if (spec.span) assert.equal((marks.joint[0]*2).toFixed(1), String(spec.span))
    let area = 0
    let moment = 0
    for (let i = 1; i < points.length; i++) {
      const [x,y] = points[i-1], [u,v] = points[i]
      assert.ok(v <= y + 1e-6 && u >= -1e-6 && u <= b / 2 + 1e-6, code)
      area += u*y - x*v
      moment += (y+v)*(u*y - x*v)/3
    }
    if (code === 'S31') {
      // Контроль опубликованной массы и расхождения с реконструкцией по номинальным размерам.
      assert.equal((area * .00785).toFixed(2), '31.29')
      assert.match(d.sheets[0].note, /31,57.*31,29/)
      assert.match(d.sheets[3].note, /62,1 мм.*62 мм/)
    } else {
      assert.ok(Math.abs(area * .00785 / mass - 1) < .005, code)
      if (spec.neutral) assert.ok(Math.abs(moment / area - spec.neutral) < .02, code)
    }
    const svg = readFileSync('public/drawings/' + d.slug + '.svg', 'utf8')
    assert.doesNotMatch(svg, /NaN|Infinity|Wirth|voestalpine|ArcelorMittal/)
    for (const v of [h,k,b,s,spec.depth,spec.foot]) assert.ok(svg.includes('>' + mm(v) + '</text>'))
  }
  assert.equal(railDrawing('41E1 (S41-R10)').code, 'S41A')
  assert.equal(railDrawing('41E1 (S41A/10)').code, 'S41A')
  assert.equal(railDrawing('S41'), undefined)
  assert.equal(railDrawing('40E1 (S41-R14)'), undefined)
  assert.equal(railDrawing('54E1 (UIC54)'), railDrawing('UIC54'))
  assert.deepEqual(searchDrawings('UIC 54', 'Профили'), [railDrawing('UIC54')])
  for (const other of ['S54','54E2','54E3','UIC54 E']) {
    assert.equal(railDrawing(other), undefined)
    assert.deepEqual(searchDrawings(other, 'Профили'), [])
  }
})

test('S и UIC — выноски на профиле, головке, подошве и шейке соответствуют таблицам', () => {
  for (const d of europeanProfiles) {
    const ids = [d.slug, d.slug+'-golovka', d.slug+'-podoshva']
    if (!['S20','S24'].includes(d.code)) ids.push(d.slug+'-sheyka')
    assert.deepEqual(d.sheets.map(s => s.id), ids)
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
  assert.deepEqual(values('S31',3), ['12','62,1','7','10','32,8','52,5'])
  assert.deepEqual(values('UIC54',3), ['16','75,13','8','16','22','508','508','76,2','25,4','46','69,9'])
  assert.ok(values('UIC54',1).includes('20,024') && values('UIC54',1).includes('1:20'))
  assert.ok(values('S31',1).includes('60') && values('S31',2).includes('20'))
  assert.ok(values('S49',1).includes('15,267') && values('S49',1).includes('1:17,2'))
  assert.ok(values('S41A',2).includes('1:11,32') && values('S33',2).includes('1:13,67'))
  assert.ok(values('S24',2).includes('8,5') && values('S24',2).includes('13'))
  assert.ok(!railDrawing('S20').sheets[2].rows.some(([key]) => key.startsWith('Высота у края')))
})

test('65 обозначений связаны с 399 прижимами и 22 прокладками без потери условий', () => {
  assert.equal(railFitProfiles.filter(p => railDrawing(p.label)).length, 65)
  for (const label of ['MRS87', 'MRS87A', 'MRS87A (PRI85R)', 'BS 105 A']) assert.equal(railDrawing(label), undefined)
  const items = new Set()
  for (const d of profiles.filter(p => railDrawing(p.code))) {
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
  assert.equal([...items].filter(i => i.type !== 'pad').length, 399)
  assert.equal([...items].filter(i => i.type === 'pad').length, 22)
})

test('ссылки в таблицах и список у чертежа согласованы для каждой строки техлиста', () => {
  const counts = { КР70:14, КР80:12, КР100:18, КР120:15, КР140:3, Р43:22 }
  for (const [label, count] of Object.entries(counts)) {
    const d = railDrawing(label)
    assert.equal(d.code, label)
    assert.equal(drawingFittings(d).length, count)
  }
  assert.equal(railDrawing('КР-70'), railDrawing('KP70'))
  assert.notEqual(railDrawing('QU70'), railDrawing('KP70'))
  assert.equal(railDrawing('GX40 (ASCE80)'), railDrawing('ASCE80'))
  assert.equal(railDrawing('ASCE85 (GX42)'), railDrawing('ASCE85'))
  for (const label of ['GX42','Р24','P38','P50','P65','P75','KP70A']) assert.equal(railDrawing(label), undefined)
  const reverse = new Map(profiles.map(d => [d, drawingFittings(d)]))
  let total = 0, disputed = 0
  for (const { label, items } of railFitProfiles) {
    const d = railDrawing(label)
    if (!d) continue
    for (const [item, docs] of items) {
      const link = railDrawing(label, docs.keys())
      const found = reverse.get(d).some(row => row.item === item && row.sources.some(s => s.label === label))
      assert.equal(found, Boolean(link), label + ' ' + item.code)
      if (link) total++
      else if (d.series) disputed++
    }
  }
  assert.equal(total, 1962)
  assert.equal(disputed, 29)
})
