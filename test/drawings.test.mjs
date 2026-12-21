import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { drawings } from '../src/entities/drawings/data.ts'
import { comparisonPair, categoryComparison, filePath, drawingPath, profiles, searchDrawings, findDrawing, measurement, preview } from '../src/entities/drawings/library.ts'
import { articleDrawings, normDrawings, calculatorDrawing, productSheets } from '../src/entities/drawings/bindings.ts'
import { RELSY, IZDELIYA } from '../src/features/kalkulyator/model/dannye.ts'
import { isKnownPath, rendersOnServer } from '../src/shared/seo/route-data.ts'
import { getMetadata } from '../src/shared/seo/metadata.ts'

const raw = path => readFileSync(new URL('../public' + path, import.meta.url))
const siteUrl = 'https://prorelsa.ru'
const offer = { sku: 'TM-0747', condition: 'new', title: 'Рельс Р65 ДТ350', gost: 'ГОСТ Р 51685-2022',
  specs: [{ label: 'Болтовые отверстия', value: 'без отверстий, под сварку' }] }

const sourcePath = (id, format = 'svg') => '/drawings/' + id + '.' + format

test('у раздела, сравнения и каждого чертежа есть серверная страница с уникальным адресом', () => {
  const paths = ['/chertezhi', '/chertezhi/sravnenie', ...drawings.map(drawingPath)]
  assert.equal(new Set(paths).size, paths.length)
  for (const path of paths) {
    assert.ok(isKnownPath(path) && rendersOnServer(path))
    const seo = getMetadata(path + '?vid=podoshva', { siteUrl, status: 200 })
    assert.equal(seo.canonical, siteUrl + path)
    assert.match(seo.robots, /^index,/)
    assert.doesNotMatch(seo.title, /не найден/)
    const d = findDrawing(path)
    if (d) {
      assert.ok(seo.title.includes(d.code))
      assert.equal(seo.jsonLd[0].contentUrl, siteUrl + filePath(d.slug))
    }
  }
  assert.equal(isKnownPath('/chertezhi/rels-r65k'), false)
  assert.equal(isKnownPath('/chertezhi/rels-r65/test'), false)
})

function checkWatermark(body) {
  assert.doesNotMatch(body, /<script|href=|onload=|<image\b/)
  assert.equal(body.match(/data-layer="watermark"/g)?.length, 1)
  const logo = body.match(/<g data-layer="watermark" aria-label="#ПроРельс"[^>]*>(.*?)<\/g>/)?.[1]
  assert.equal(logo?.match(/<path /g)?.length, 12)
  assert.doesNotMatch(body.replace('aria-label="#ПроРельс"', ''), /ПроРельс/)
}

test('на каждый вид есть самостоятельные SVG и PDF, знак встроен без внешних ссылок и скриптов', () => {
  for (const d of drawings) {
    assert.equal(d.sheets[0].id, d.slug)
    assert.match(raw(preview(d)).toString(), /<svg/)
    for (const s of d.sheets) {
      const body = raw(sourcePath(s.id)).toString()
      checkWatermark(body)
      assert.ok(body.includes(d.standard))
      assert.equal(raw(sourcePath(s.id, 'pdf')).subarray(0, 5).toString(), '%PDF-')
    }
  }
})

test('таблицы и схемы Р65 содержат размеры по стандарту и пометки о расчёте', () => {
  const d = findDrawing('/chertezhi/rels-r65')
  assert.equal(measurement(d, 'Ширина головки'), '74,59')
  const foot = d.sheets.find(s => s.label === 'Подошва')
  for (const value of ['11,25', '22,59', '≈44,47', '≈29,64']) {
    assert.ok(foot.rows.some(([,v]) => v === value))
    for (const s of [d.sheets[0], foot]) assert.ok(raw(sourcePath(s.id)).toString().includes(value))
  }
})

test('поиск понимает обозначения и транслитерацию, сравнение исключает дубли', () => {
  assert.equal(searchDrawings('M27x160', '')[0].slug, 'bolt-m27x160')
  assert.equal(searchDrawings('P-65', 'Профили')[0].slug, 'rels-r65')
  assert.equal(searchDrawings('КР 70', '')[0].slug, 'rels-kr70')
  assert.equal(searchDrawings('51685', 'Отверстия').length, 3)
  for (const input of ['a=rels-r50&b=rels-r50', 'a=bad&b=gaika-m27']) {
    const [a,b] = comparisonPair(new URLSearchParams(input))
    assert.ok(a !== b && profiles.includes(a) && profiles.includes(b))
  }
  assert.match(categoryComparison('zheleznodorozhnye-relsy','magistralnye-relsy'), /rels-r65&b=rels-r50/)
  assert.match(categoryComparison('kranovye-relsy','relsy-kranovye-kr-80'), /a=rels-kr80/)
  assert.match(categoryComparison('zheleznodorozhnye-relsy','tramvajnye-relsy'), /a=rels-rt58&b=rels-rt60e$/)
})

test('показываем только проверенные исполнения, без оси сверления под сварку', () => {
  for (const sku of ['TM-0747','TM-0748','TM-0749','TM-0750']) {
    const list = productSheets({ ...offer, sku })
    assert.equal(list.length, 2)
    assert.match(list[0].sheet.id, /-svarka$/)
    const welded = raw(sourcePath(list[0].sheet.id)).toString()
    assert.doesNotMatch(welded, /отверст|data-layer="holes"/i)
    checkWatermark(welded)
    assert.equal(raw(sourcePath(list[0].sheet.id,'pdf')).subarray(0, 5).toString(), '%PDF-')
  }
  const drill = { ...offer, sku: 'TM-0751', title: 'Рельс Р50 с болтовыми отверстиями',
    specs: [{ label: 'Болтовые отверстия', value: 'на концах, под болтовой стык' }] }
  assert.equal(productSheets(drill).at(-1).sheet.id, 'otverstiya-r50')
  for (const update of [{ sku: 'TM-0039' },{ sku: 'TM-0840' },{ condition: 'used' },{ specs: [] },
    { gost: 'ГОСТ Р 51685-2013 (заменён на ГОСТ Р 51685-2022)' }]) {
    assert.deepEqual(productSheets({ ...offer, ...update }), [])
  }
})

test('для калькулятора, ГОСТа и статьи учитываем редакцию и исполнение', () => {
  for (const d of drawings.filter(d => d.calculator)) {
    const item = [...RELSY,...IZDELIYA].find(r => r.id === d.calculator)
    assert.equal(item?.istochnik.doc, d.standard)
    assert.equal(calculatorDrawing(item.id), d)
  }
  assert.equal(calculatorDrawing('R65K'), undefined)
  assert.equal(calculatorDrawing('R43'), undefined)
  assert.equal(calculatorDrawing('g-m22-2'), undefined)
  assert.equal(normDrawings('gost-r-51685-2022', 'active').length, 6)
  assert.equal(normDrawings('gost-r-51685-2022', 'replaced').length, 0)
  assert.equal(articleDrawings('razmery-relsa-r65').length, 2)
  assert.equal(articleDrawings('relsy-r65-r50-r43-r24-r18').some(d => d.code==='Р43'), false)
  assert.deepEqual(articleDrawings('tramvajnye-relsy'), [])
})
