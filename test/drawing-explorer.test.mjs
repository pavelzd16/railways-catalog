import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { drawings } from '../src/entities/drawings/data.ts'
import { profiles, searchDrawings, weldedSheet } from '../src/entities/drawings/library.ts'
import { modelCount, thumbnail, matchesSize, modelSizes, railMass } from '../src/entities/drawings/explore.ts'

test('поиск по размерам различает точное совпадение, диапазон и кириллицу', () => {
  const match = input => drawings.filter(d => matchesSize(d, new URLSearchParams(input))).map(d=>d.code)
  assert.deepEqual(match('h=180&b=150&k=74,59'),['Р65','РП65'])
  assert.deepEqual(match('h=180&b=150&k=74.59'),['Р65','РП65'])
  assert.deepEqual(match('h=180&b=150&tol=1'),['Р65','РП65','РТ58','РТ62'])
  assert.deepEqual(match('h=180мм'),[])
  assert.deepEqual(match('k=-1'),[])
  assert.deepEqual(match('tol=3'),drawings.map(d=>d.code))
  assert.equal(searchDrawings('KB-65','Подкладки')[0].code,'КБ-65')
  assert.equal(searchDrawings('RT62','Профили')[0].code,'РТ62')
  assert.equal(searchDrawings('Р65 51685','Профили')[0].code,'Р65')
})

test('на каждое исполнение есть превью и лист, у сечений единый масштаб', () => {
  const assets = drawings.flatMap(d => d.family ? [d.slug] : d.sheets.map(s => s.id))
  assert.equal(modelCount(drawings),79)
  for(const id of [...assets,'hero']) {
    const file = readFileSync('public'+thumbnail(id))
    assert.equal(file.toString('ascii',8,12),'WEBP')
  }
  for(const d of profiles) {
    const svg=readFileSync('public/drawings/views/'+d.slug+'-section.svg','utf8')
    assert.match(svg,/viewBox="-180 -300 360 300"/)
    assert.doesNotMatch(svg,/NaN|Infinity|<image|<script/)
    assert.ok(railMass(d)>0)
    const size=modelSizes(d,d.sheets[0])
    assert.equal(size.vertical,d.sheets[0].rows[0][1])
    assert.equal(size.horizontal,d.sheets[0].rows[2][1])
  }
  const variants = drawings.map(weldedSheet).filter(Boolean)
  assert.equal(drawings.flatMap(d=>d.sheets).length + variants.length,106)
  for (const sheet of variants) {
    assert.ok(sheet.more.every(([label])=>!label.includes('отверсти')))
    assert.doesNotMatch(readFileSync('public/drawings/'+sheet.id+'.svg','utf8'),/data-layer="holes"/)
  }
})
