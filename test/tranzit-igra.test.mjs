import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DNI,
  NEDELYA,
  SUTKI,
  HZ,
  novayaIgra,
  shag,
  upravlyat,
  imyaIgroka,
  mnozhitel,
  rezultat,
  pregrada,
} from '../src/widgets/shipment-map/model/igra.ts'

const proehat = (g, n) => {
  for (let i = 0; i < n; i++) shag(g)
}
const vzyat = (g, vid, polosa = 1) => {
  g.plan = [{ km: g.km, polosa, vid }]
  shag(g)
}

test('seven days of 1500 km, with a reachable clear lane in every row', () => {
  assert.equal(SUTKI, 1500)
  assert.equal(NEDELYA, 10500)
  for (const seed of [0, 1, 7, 111, 2003, 9999, 4294967295]) {
    const g = novayaIgra(seed)
    const days = [g.den]
    let prev = 1
    for (const km of new Set(g.plan.map((p) => p.km))) {
      const row = g.plan.filter((p) => p.km === km)
      const good = row.find((p) => !pregrada(p.vid))
      assert.ok(good && Math.abs(good.polosa - prev) <= 1)
      assert.equal(new Set(row.map((p) => p.polosa)).size, row.length)
      while (g.km < km && !g.konec) {
        if (g.cel !== good.polosa) upravlyat(g, g.cel < good.polosa ? 'pravo' : 'levo')
        shag(g, (s) => {
          if (s === 'etap') days.push(g.den)
        })
      }
      prev = good.polosa
    }
    while (g.km < NEDELYA && !g.konec) shag(g)
    assert.equal(g.zhizni, 3)
    assert.ok(g.km >= NEDELYA && !g.konec)
    assert.equal(g.den, 0)
    assert.equal(g.plan[0].vid, 'kofe')
    assert.deepEqual(
      days.map((d) => DNI[d]),
      ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'],
    )
    assert.ok(rezultat(g) > NEDELYA)
    g.plan = [{ km: g.km, polosa: Math.round(g.polosa), vid: 'avto' }]
    Object.assign(g, { zhizni: 1, krylya: 0, schit: false, zashchita: 0 })
    shag(g)
    assert.equal(g.konec, true)
    const final = rezultat(g)
    proehat(g, 90)
    assert.equal(rezultat(g), final)
  }
})

test('Monday coffee is in the centre and doubles coins for five seconds', () => {
  const g = novayaIgra(3)
  assert.equal(g.plan[0].vid, 'kofe')
  assert.equal(g.plan[0].polosa, 1)
  while (!g.kofe) shag(g)
  assert.equal(g.den, 0)
  assert.equal(g.kofe, HZ * 5)
  assert.equal(mnozhitel(g), 2)
  assert.ok(g.gaz)
  const before = g.ochki
  vzyat(g, 'moneta')
  assert.equal(g.ochki - before, 100)
  proehat(g, HZ * 5)
  assert.equal(g.kofe, 0)
  assert.equal(mnozhitel(g), 1)
})

test('jumps need recharging, flight clears obstacles and shield absorbs one crash', () => {
  const g = novayaIgra(8)
  g.plan = []
  upravlyat(g, 'pryzhok')
  proehat(g, 27)
  vzyat(g, 'furgon')
  assert.equal(g.prolety, 1)
  proehat(g, 60)
  upravlyat(g, 'pryzhok')
  assert.equal(g.pryzhok, 0)
  vzyat(g, 'krylya')
  vzyat(g, 'konusy')
  assert.equal(g.prolety, 2)
  assert.equal(g.zhizni, 3)
  proehat(g, 301)
  vzyat(g, 'schit')
  vzyat(g, 'avto')
  assert.equal(g.zhizni, 3)
  assert.equal(g.schit, false)
  proehat(g, 75)
  vzyat(g, 'barier')
  assert.equal(g.zhizni, 2)
  vzyat(g, 'remont')
  assert.equal(g.zhizni, 3)
})

test('braking cancels turbo, magnet reaches other lanes, steering stays within bounds', () => {
  const g = novayaIgra(5)
  vzyat(g, 'nitro')
  proehat(g, 110)
  assert.ok(g.skorost > 30)
  upravlyat(g, 'tormoz')
  proehat(g, 30)
  assert.equal(g.nitro, 0)
  assert.ok(g.skorost < 10)
  upravlyat(g, 'gaz')
  proehat(g, 60)
  assert.ok(g.skorost > 20)
  vzyat(g, 'magnit')
  vzyat(g, 'moneta', 2)
  assert.equal(g.monety, 1)
  vzyat(g, 'maslo')
  assert.equal(g.zhizni, 3)
  assert.ok(g.tormoz > 0)
  for (let i = 0; i < 5; i++) upravlyat(g, 'levo')
  proehat(g, 20)
  assert.equal(g.polosa, 0)
  for (let i = 0; i < 5; i++) upravlyat(g, 'pravo')
  proehat(g, 30)
  assert.equal(g.polosa, 2)
})

test('display names are short, no HTML, links or phone numbers', () => {
  assert.equal(imyaIgroka('  Анна  Р65 '), 'Анна Р65')
  for (const name of [
    '',
    ' ',
    '<script>',
    'bad.site',
    '88001234567',
    'Андрей123456789',
    'A',
    'Имя с очень большой длиной',
  ])
    assert.equal(imyaIgroka(name), '')
})

test('a passive run matches server replay v2', () => {
  const g = novayaIgra(42)
  proehat(g, 6000)
  assert.deepEqual([g.kadr, g.zhizni, Math.floor(g.km), rezultat(g)], [1579, 0, 3073, 3898])
})
