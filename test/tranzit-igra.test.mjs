import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DNI,
  NEDELYA,
  SUTKI,
  HZ,
  KM_NA_EDINICU,
  MAKS_SKOROST,
  PREGRADY,
  schitKofe,
  skorost,
  temp,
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
    Object.assign(g, { zhizni: 1, krylya: 0, schit: false, zashchita: 0, kofe: 0 })
    shag(g)
    assert.equal(g.konec, true)
    const final = rezultat(g)
    proehat(g, 90)
    assert.equal(rezultat(g), final)
  }
})

test('the speed multiplier rises continuously from the start to ×2 at 40 s and stays there', () => {
  const g = novayaIgra(21)
  g.plan = []
  assert.equal(temp(g), 1)
  for (let frame = 1; frame <= HZ * 40; frame++) {
    const previous = temp(g)
    shag(g)
    assert.ok(temp(g) > previous && temp(g) - previous < 0.001)
    if (frame === HZ * 20) assert.equal(temp(g), 1.5)
  }
  assert.equal(temp(g), 2)
  assert.equal(skorost(g), 34)
  proehat(g, 3 * HZ)
  assert.equal(skorost(g), 34)
})

test('Monday coffee doubles speed for exactly 30 s and keeps the five-second coin bonus', () => {
  const g = novayaIgra(3)
  assert.equal(g.plan[0].vid, 'kofe')
  assert.equal(g.plan[0].polosa, 1)
  while (!g.kofe) shag(g)
  assert.equal(g.den, 0)
  assert.equal(g.kofe, HZ * 30)
  assert.equal(schitKofe(g), HZ * 10)
  assert.equal(mnozhitel(g), 2)
  assert.equal(g.gaz, 0)
  const plain = novayaIgra(3)
  plain.plan = []
  proehat(plain, g.kadr)
  assert.equal(skorost(g), skorost(plain) * 2)
  const before = g.ochki
  vzyat(g, 'moneta')
  assert.equal(g.ochki - before, 100)
  proehat(g, HZ * 5 - 1)
  assert.equal(mnozhitel(g), 1)
  assert.equal(g.kofe, HZ * 25)
})

test('coffee shields against every hit for 10 s, saving the single-use shield for later', () => {
  const g = novayaIgra(2)
  vzyat(g, 'schit')
  vzyat(g, 'kofe')
  for (let i = 0; i < 10 * HZ; i++) vzyat(g, PREGRADY[i % PREGRADY.length])
  assert.equal(schitKofe(g), 0)
  assert.equal(g.kofe, 20 * HZ)
  assert.equal(g.zhizni, 3)
  assert.equal(g.udar + g.tormoz + g.zashchita, 0)
  assert.equal(g.schit, true)
  vzyat(g, 'avto')
  assert.equal(g.schit, false)
  proehat(g, 65)
  vzyat(g, 'barier')
  assert.equal(g.zhizni, 2)
})

test('coffee stacks with the ramp up to ×4, refreshes without stacking twice and expires on time', () => {
  const g = novayaIgra(51)
  // Empty stretch long enough to cross several game days without other pickups.
  g.plan = []
  g.weeks = 4
  proehat(g, 20 * HZ - 1)
  vzyat(g, 'kofe')
  assert.equal(temp(g), 3)
  proehat(g, 20 * HZ)
  assert.equal(temp(g), 4)
  assert.equal(skorost(g), 68)
  assert.equal(schitKofe(g), 0)
  vzyat(g, 'kofe')
  assert.equal(schitKofe(g), 10 * HZ)
  assert.equal(temp(g), 4)
  const start = g.km
  proehat(g, 30 * HZ - 1)
  assert.equal(skorost(g), 68)
  shag(g)
  assert.ok(Math.abs(g.km - start - 68 * KM_NA_EDINICU * 30) < 1e-6)
  assert.equal(g.kofe, 0)
  assert.equal(skorost(g), 34)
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
  assert.ok(skorost(g) > 30)
  upravlyat(g, 'tormoz')
  proehat(g, 30)
  assert.equal(g.nitro, 0)
  assert.ok(skorost(g) < 10)
  upravlyat(g, 'gaz')
  proehat(g, 60)
  assert.ok(skorost(g) > 20)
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

test('coffee, turbo and gas share a hard ×4 ceiling, with no delay when braking', () => {
  const g = novayaIgra(2)
  g.kadr = 40 * HZ
  g.plan = []
  proehat(g, HZ)
  assert.equal(skorost(g), 34)
  vzyat(g, 'kofe')
  assert.equal(MAKS_SKOROST, 68)
  assert.equal(skorost(g), MAKS_SKOROST)
  upravlyat(g, 'gaz')
  vzyat(g, 'nitro')
  for (let i = 0; i < 2 * HZ; i++) {
    const km = g.km
    shag(g)
    assert.equal(skorost(g), MAKS_SKOROST)
    assert.ok(g.km - km <= (MAKS_SKOROST * KM_NA_EDINICU) / HZ + 1e-8)
  }
  upravlyat(g, 'tormoz')
  shag(g)
  assert.ok(skorost(g) < MAKS_SKOROST)

  const turbo = novayaIgra(3)
  turbo.kadr = 40 * HZ
  vzyat(turbo, 'nitro')
  proehat(turbo, 2 * HZ)
  vzyat(turbo, 'kofe')
  assert.equal(skorost(turbo), MAKS_SKOROST)
  upravlyat(turbo, 'tormoz')
  shag(turbo)
  assert.ok(skorost(turbo) < MAKS_SKOROST)
})

test('at maximum speed a driver can wait 400 ms after each row and still change lanes', () => {
  for (const seed of [0, 1, 42, 500, 4294967295]) {
    const g = novayaIgra(seed)
    g.kadr = HZ * 40
    g.baza = MAKS_SKOROST / 2
    // Hold maximum speed, with no flight, shields or coffee steering assistance.
    while (g.km < 5 * NEDELYA) {
      const { km } = g.plan.find((p) => pregrada(p.vid) || (p.vid === 'kofe' && p.km > NEDELYA))
      const lane = g.plan.find((p) => p.km === km && !pregrada(p.vid)).polosa
      const start = g.kadr
      while (g.km < km) {
        if (g.kadr - start === HZ * 0.4 && g.cel !== lane) upravlyat(g, lane < g.cel ? 'levo' : 'pravo')
        Object.assign(g, { kofe: 0, nitro: 150, krylya: 0, schit: false })
        shag(g)
        assert.ok(!g.konec && !g.udar && !g.tormoz)
        assert.equal(skorost(g), MAKS_SKOROST)
      }
      assert.ok(g.kadr - start >= HZ * 0.6)
      assert.equal(g.polosa, lane)
      assert.equal(g.zhizni, 3)
    }
  }
})

test('a passive run matches server replay v4', () => {
  const g = novayaIgra(42)
  proehat(g, 6000)
  assert.deepEqual([g.kadr, g.zhizni, Math.floor(g.km), rezultat(g)], [1451, 0, 6608, 7983])
})
