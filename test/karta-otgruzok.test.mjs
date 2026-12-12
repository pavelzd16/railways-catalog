import { test } from 'node:test'
import assert from 'node:assert/strict'
import { REGIONY, SKLADY, srokDostavki } from '../src/widgets/shipment-map/model/goroda.ts'
import { GORODA_NA_KARTE, MARSHRUTY, MIN_PERIOD, RAZMER, TOCHKI_SKLADOV, VSE_GORODA } from '../src/widgets/shipment-map/model/marshruty.ts'
import { OZERA, REKI, SUSHA } from '../src/widgets/shipment-map/model/kontury.ts'

const MILLIONNIKI = ['Москва', 'Санкт-Петербург', 'Новосибирск', 'Екатеринбург', 'Казань', 'Красноярск', 'Нижний Новгород', 'Челябинск', 'Уфа', 'Самара', 'Ростов-на-Дону', 'Краснодар', 'Омск', 'Воронеж', 'Пермь', 'Волгоград']

test('shipment map includes cities with 500k+ residents and keeps the existing destinations', () => {
  const nazvaniya = VSE_GORODA.map((g) => g.nazvanie)
  const dobavleny = [
    'Саратов', 'Тюмень', 'Тольятти', 'Махачкала', 'Барнаул', 'Ижевск', 'Хабаровск',
    'Ульяновск', 'Иркутск', 'Владивосток', 'Ярославль', 'Ставрополь', 'Севастополь',
    'Набережные Челны', 'Томск', 'Балашиха', 'Кемерово', 'Оренбург', 'Новокузнецк',
    'Рязань', 'Актобе', 'Алматы', 'Караганда', 'Шымкент',
  ]
  for (const gorod of [...MILLIONNIKI, ...dobavleny, 'Смоленск', 'Брянск', 'Астрахань', 'Астана']) {
    assert.ok(nazvaniya.includes(gorod), gorod)
  }
  assert.deepEqual(SKLADY.map((s) => s.nazvanie), ['Зеленодольск', 'Екатеринбург'])
  assert.equal(new Set(nazvaniya).size, nazvaniya.length)
  for (const region of REGIONY) assert.ok(region.goroda.length > 0, region.nazvanie)
})

test('both warehouses have routes except for local deliveries and a nearby destination', () => {
  for (const gorod of VSE_GORODA) {
    for (const sklad of SKLADY) {
      const id = `${sklad.id}-${gorod.id}`
      const ryadom = ['zelenodolsk-kazan', 'ekaterinburg-ekaterinburg'].includes(id)
      assert.equal(MARSHRUTY.some((m) => m.id === id), !ryadom, id)
    }
  }
  assert.equal(new Set(MARSHRUTY.map((m) => m.id)).size, MARSHRUTY.length)
})

test('road times round both ends of the 700–800 km/day range up', () => {
  for (const [km, srok] of [
    [42, '1 день'], [700, '1 день'], [701, '1–2 дня'], [800, '1–2 дня'],
    [801, '2 дня'], [1400, '2 дня'], [1401, '2–3 дня'], [1600, '2–3 дня'],
    [1601, '3 дня'], [2801, '4–5 дней'], [7978, '10–12 дней'],
  ]) assert.equal(srokDostavki(km), srok, String(km))
})

test('travel times use the correct distance for each warehouse', () => {
  for (const gorod of VSE_GORODA) {
    for (const { id } of SKLADY) {
      const km = gorod.km[id]
      if (id === gorod.id) {
        assert.equal(km, 0)
        assert.equal(srokDostavki(km), 'уточним')
      } else {
        assert.ok(Number.isInteger(km) && km > 0, gorod.id)
        assert.match(srokDostavki(km), /^\d+(–\d+)? (день|дня|дней)$/, gorod.id)
      }
    }
  }
  const sroki = (id) => SKLADY.map((s) => srokDostavki(VSE_GORODA.find((g) => g.id === id).km[s.id]))
  assert.deepEqual(sroki('novosibirsk'), ['4 дня', '2–3 дня'])
  assert.deepEqual(sroki('vladivostok'), ['10–12 дней', '9–11 дней'])
  assert.deepEqual(sroki('almaty'), ['4–5 дней', '3–4 дня'])
  assert.deepEqual(sroki('kazan'), ['1 день', '2 дня'])
  assert.deepEqual(sroki('ekaterinburg'), ['2 дня', 'уточним'])
})

test('warehouses and city points fit the frame with room for labels', () => {
  for (const t of [...TOCHKI_SKLADOV, ...GORODA_NA_KARTE]) {
    const imya = 'sklad' in t ? t.sklad.nazvanie : t.gorod.nazvanie
    assert.ok(t.x > 60 && t.x < RAZMER.shirina - 60, `${imya} x=${t.x}`)
    assert.ok(t.y > 40 && t.y < RAZMER.vysota - 40, `${imya} y=${t.y}`)
  }
})

test('each route is an arc from its warehouse, farther cities take longer', () => {
  for (const m of MARSHRUTY) {
    const sklad = TOCHKI_SKLADOV.find((t) => t.sklad.id === m.sklad.id)
    assert.ok(m.put.startsWith(`M${sklad.x} ${sklad.y}Q`), m.id)
    assert.ok(m.put.endsWith(` ${m.x} ${m.y}`), m.id)
    assert.ok(m.period >= MIN_PERIOD, m.id)
  }
  const po = (id) => MARSHRUTY.find((m) => m.id === id)
  assert.ok(po('zelenodolsk-novosibirsk').period > po('zelenodolsk-moskva').period)
  assert.ok(po('zelenodolsk-novosibirsk').period > po('ekaterinburg-novosibirsk').period)
})

test('map outlines were generated for the current frame', () => {
  for (const put of [SUSHA, OZERA, REKI]) assert.match(put, /^M[\d.-]+ [\d.-]+L/)
})
