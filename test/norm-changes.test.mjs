import test from 'node:test'
import assert from 'node:assert/strict'
import { changesFor, transitionFor, moscowDay, changeTopics, changeGroups } from '../src/entities/normativ/lib/norm-changes.ts'

test('Сверка за 12 июня – 12 декабря 2026 года: уникальность, даты и источник', () => {
  const events = changesFor()
  assert.equal(events.length, 73)
  assert.equal(new Set(events.map((e) => e.path)).size, 73)
  assert.equal(events.filter((e) => e.recorded < e.effective).length, 40)
  for(const e of events) {
    assert.match(e.path, /^\/(gost|sp)\/(changes)?details\/[0-9a-f-]{36}$/)
    assert(e.recorded >= '2026-06-12' && e.recorded <= '2026-12-12')
    assert(e.effective >= e.recorded)
    assert(e.reference && e.name)
  }
  assert.equal(changeTopics.reduce((n,t) => n + changesFor('', '', t).length, 0), events.length)
  assert.equal(changeGroups.reduce((n,g) => n + changesFor('', g).length, 0), events.length)
})
test('Поиск по старой редакции, приказу, теме и поправке', () => {
  assert.equal(changesFor('ГОСТ7370–2015')[0].code,'ГОСТ 7370-2025')
  assert.equal(changesFor('19281-2014')[0].code,'ГОСТ 19281-2025')
  assert.equal(changesFor('1787-ст','Отмены','Путь и материалы').length,4)
  assert.equal(changesFor('7370', 'Поправки и изменения').length,1)
  assert.equal(changesFor('7370', 'Отмены').length,0)
  assert.equal(changesFor('59428')[0].kind, 'Отмена приказа')
})
test('Граница дня по Москве. Поправки не означают отмену',()=>{
  assert.equal(moscowDay(Date.parse('2027-01-31T20:59:59Z')), '2027-01-31')
  assert.equal(moscowDay(Date.parse('2027-01-31T21:00:00Z')), '2027-02-01')
  for(const code of ['799-73','8141-56','8142-89','8144-73']){
    const e=transitionFor('ГОСТ '+code)
    assert.equal(e.date,'2027-02-01')
    assert.equal(e.replacement,'')
  }
  assert.equal(transitionFor('ГОСТ 34664-2020').replacement,'ГОСТ 34664-2026')
  assert.equal(transitionFor('ГОСТ 20022.5-93').date,'2027-07-01')
  assert.equal(transitionFor('ГОСТ 7370-2025'),null)
  assert.equal(transitionFor('СП 314.1325800.2017'),null)
})
