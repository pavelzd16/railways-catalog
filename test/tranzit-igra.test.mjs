import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DNI,
  NEDELYA,
  SUTKI,
  HZ,
  KM_NA_EDINICU,
  MAKS_SKOROST,
  MAKS_GAZ,
  KREYSERSKAYA,
  OBGON,
  PROBKA,
  PROEZD,
  POVOROT,
  ZVONOK,
  TRAFIK,
  VTOROY_RAZGON,
  predel,
  poziciya,
  stopSignaly,
  legkovaya,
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

test('one in three shield and wing pickups remains across weeks, including the opening row', () => {
  for (const seed of [0, 8, 42, 999, 0xffffffff]) {
    const g = novayaIgra(seed)
    let wings = 0,
      shields = 0
    for (let week = 0; week < 20; week++) {
      shields += g.plan.filter((p) => p.vid === 'schit').length
      assert.equal(shields, Math.floor(g.nomerSchitov / 3))
      wings += g.plan.filter((p) => p.vid === 'krylya').length
      assert.equal(wings, Math.floor(g.nomerKrylev / 3))
      if (!week) assert.equal(g.plan.find((p) => p.km === 101 * KM_NA_EDINICU && p.polosa === 1).vid, 'moneta')
      g.plan = []
      g.kadr = week < 4 ? TRAFIK : VTOROY_RAZGON + HZ * 40
      g.km = g.weeks * NEDELYA - SUTKI
      shag(g)
    }
    assert.ok(wings > 10 && shields > 10)
  }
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
  assert.equal(g.polosa, 2)
  for (let i = 0; i < 5; i++) upravlyat(g, 'pravo')
  proehat(g, 30)
  assert.equal(g.polosa, 0)
})

test('oil reverses only steering for exactly five seconds of driving', () => {
  const g = novayaIgra(8)
  vzyat(g, 'maslo')
  assert.equal(g.maslo, 5 * HZ)
  upravlyat(g, 'levo')
  assert.equal(g.cel, 2)
  upravlyat(g, 'gaz')
  assert.ok(g.gaz)
  upravlyat(g, 'tormoz')
  assert.ok(g.tormoz && !g.gaz)
  upravlyat(g, 'pryzhok')
  assert.ok(g.pryzhok)
  proehat(g, 5 * HZ - 1)
  assert.equal(g.maslo, 1)
  upravlyat(g, 'pravo')
  assert.equal(g.cel, 1)
  shag(g)
  assert.equal(g.maslo, 0)
  upravlyat(g, 'pravo')
  assert.equal(g.cel, 2)
  upravlyat(g, 'levo')
  assert.equal(g.cel, 1)
})

test('shield and flight avoid oil, a new unprotected skid restarts the timer', () => {
  for (const vid of ['schit', 'kofe', 'krylya', 'pryzhok']) {
    const g = novayaIgra(8)
    if (vid === 'pryzhok') {
      upravlyat(g, 'pryzhok')
      proehat(g, 28)
    } else vzyat(g, vid)
    vzyat(g, 'maslo')
    assert.equal(g.maslo, 0)
  }
  const g = novayaIgra(8)
  vzyat(g, 'maslo')
  proehat(g, 3 * HZ)
  vzyat(g, 'maslo')
  assert.equal(g.maslo, 5 * HZ)
  upravlyat(g, 'levo')
  assert.equal(g.cel, 2)
  assert.equal(g.zhizni, 3)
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

test('without manual throttle coffee and turbo share a hard ×4 ceiling, with no delay when braking', () => {
  const g = novayaIgra(2)
  g.kadr = 40 * HZ
  g.plan = []
  proehat(g, HZ)
  assert.equal(skorost(g), 34)
  vzyat(g, 'kofe')
  assert.equal(MAKS_SKOROST, 68)
  assert.equal(skorost(g), MAKS_SKOROST)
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
        if (g.kadr - start >= HZ * 0.4 && g.cel !== lane) upravlyat(g, lane < g.cel ? 'levo' : 'pravo')
        Object.assign(g, { kofe: 0, nitro: 150, krylya: 0, schit: false })
        if (g.manevr && g.kadr === g.manevr.start + 3 * HZ) upravlyat(g, 'pryzhok')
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

test('every two minutes a car comes up alongside, brakes in our lane, then takes the shoulder', () => {
  for (const lane of [0, 1, 2]) {
    const g = novayaIgra(7)
    g.plan = []
    g.weeks = 100
    g.polosa = g.cel = lane
    g.kadr = OBGON - 1
    assert.equal(legkovaya(g), null)
    shag(g)
    assert.equal(legkovaya(g).fraza, 'мне надо!')
    assert.equal(Math.abs(legkovaya(g).polosa - lane), 1)
    assert.ok(legkovaya(g).d < 0)
    proehat(g, 2.4 * HZ)
    assert.equal(legkovaya(g).polosa, lane)
    assert.ok(legkovaya(g).stop && legkovaya(g).d > 30)
    proehat(g, 1.2 * HZ)
    assert.equal(g.zhizni, 2)
    assert.equal(legkovaya(g).fraza, 'поеду отдохну')
    proehat(g, HZ)
    assert.ok([-1, 3].includes(legkovaya(g).polosa))
    proehat(g, 2 * HZ)
    assert.equal(g.zhizni, 2)
    assert.equal(legkovaya(g), null)
    g.kadr = 2 * OBGON - 6 * HZ - 1
    g.weeks = 1
    shag(g)
    assert.equal(legkovaya(g).fraza, 'мне надо!')
  }
})

test('braking, changing lane, flying and a coffee shield each avoid the passing car', () => {
  for (const action of ['tormoz', 'levo', 'pravo', 'pryzhok', 'kofe']) {
    const g = novayaIgra(33)
    g.kadr = OBGON - 1
    g.plan = []
    shag(g)
    proehat(g, 3 * HZ)
    if (action === 'kofe') vzyat(g, 'kofe')
    else upravlyat(g, action)
    proehat(g, HZ)
    assert.equal(g.zhizni, 3, action)
    assert.equal(g.udar, 0)
    if (action === 'tormoz') assert.ok(legkovaya(g).d > 20)
  }
})

test('from 3:00 some vehicles vary their longitudinal position and collision time, never static objects', () => {
  const g = novayaIgra(55)
  const car = g.plan.find((p) => p.hod)
  assert.ok(car)
  assert.ok(g.plan.some((p) => ['avto', 'furgon'].includes(p.vid) && !p.hod))
  assert.ok(g.plan.every((p) => !p.hod || ['avto', 'furgon'].includes(p.vid)))
  g.kadr = TRAFIK
  assert.equal(poziciya(g, car), car.km)
  assert.equal(stopSignaly(g, car), false)
  const deltas = []
  const brakes = new Set()
  for (let i = 0; i < 180; i++) {
    g.kadr++
    deltas.push(poziciya(g, car) - car.km)
    brakes.add(stopSignaly(g, car))
  }
  assert.ok(Math.max(...deltas) > 0 && Math.min(...deltas) < 0)
  assert.equal(brakes.size, 2)
  g.plan = [car]
  g.cel = g.polosa = car.polosa
  while (poziciya(g, car) >= car.km - 1) g.kadr++
  g.km = car.km - 0.8
  shag(g)
  assert.equal(g.zhizni, 2)
  assert.ok(g.km < car.km)
})

test('the 4:00 ramp raises cruising speed and the hard cap smoothly, once, over 40 seconds', () => {
  const g = novayaIgra(5)
  g.kadr = VTOROY_RAZGON
  g.weeks = 100
  g.plan = []
  g.baza = 17
  assert.equal(skorost(g), 34)
  assert.equal(predel(g), 68)
  g.kofe = 30 * HZ
  for (let i = 1; i <= 40 * HZ; i++) {
    const old = predel(g)
    g.kofe = 30 * HZ
    shag(g)
    assert.ok(predel(g) > old && predel(g) - old < 0.05)
    assert.equal(skorost(g), predel(g))
    if (i === 20 * HZ) assert.equal(predel(g), 102)
  }
  assert.equal(skorost(g), 136)
  g.nitro = 180
  proehat(g, 2 * HZ)
  assert.equal(skorost(g), 136)
  upravlyat(g, 'tormoz')
  shag(g)
  assert.ok(skorost(g) < 136)
  g.kofe = 0
  proehat(g, 3 * HZ)
  assert.equal(skorost(g), 68)
  g.kadr = 20 * 60 * HZ
  assert.equal(predel(g), 136)
})

test('at ×8 Monday coffee changes lanes and moving traffic still leaves 600 ms between rows', () => {
  for (const seed of [0, 7, 42, 500, 9999]) {
    const g = novayaIgra(seed)
    g.kadr = VTOROY_RAZGON - 1
    shag(g)
    g.kadr += 40 * HZ
    g.probka = null
    g.manevr = null
    g.baza = 17
    const cups = []
    let lastRow = -Infinity
    let lastTime = -Infinity
    while (g.km < 5 * NEDELYA) {
      const row = g.plan.find((p) => p.vid === 'kofe' || pregrada(p.vid))
      const lane = g.plan.find((p) => p.km === row.km && !pregrada(p.vid))?.polosa
      if (lane !== undefined && lane !== g.cel && g.kadr - lastTime >= 0.4 * HZ) {
        upravlyat(g, lane < g.cel ? 'levo' : 'pravo')
      }
      Object.assign(g, { kofe: 15 * HZ, krylya: 0, schit: false })
      const near = g.plan.filter((p) => pregrada(p.vid) && p.km - g.km < 7 * KM_NA_EDINICU)
      shag(g, (s) => {
        if (s === 'kofe') cups.push(g.cel)
      })
      for (const p of near) {
        if (g.plan.includes(p)) continue
        if (p.km !== lastRow) assert.ok(g.kadr - lastTime >= HZ * 0.6)
        lastRow = p.km
        lastTime = g.kadr
      }
      assert.equal(skorost(g), 136)
      assert.equal(g.zhizni, 3)
      assert.equal(g.tormoz, 0)
    }
    assert.deepEqual(cups, [0, 1, 2, 1, 0])
  }
})

test('every four minutes automatic braking, one entry and four turns precede a clean exit', () => {
  for (const n of [1, 2, 3])
    for (const lane of [0, 1, 2]) {
      const g = novayaIgra(19)
      g.kadr = n * PROBKA - 6 * HZ - 1
      g.cel = g.polosa = lane
      g.baza = 17
      g.plan = []
      shag(g)
      assert.ok(legkovaya(g))
      proehat(g, 6 * HZ)
      assert.equal(legkovaya(g), null)
      assert.equal(g.probka.start, n * 240 * HZ)
      let prev = skorost(g)
      for (let i = 0; i < ZVONOK; i++) {
        shag(g)
        assert.ok(skorost(g) < prev)
        prev = skorost(g)
      }
      assert.equal(skorost(g), 0)
      const km = g.km
      for (const k of ['levo', 'pravo', 'gaz', 'pryzhok']) upravlyat(g, k)
      proehat(g, PROEZD - ZVONOK - 1)
      assert.equal(g.km, km)
      assert.equal(g.cel, lane)
      assert.equal(g.pryzhok + g.gaz, 0)
      shag(g)
      const put = g.probka.put
      assert.equal(put.length, 5)
      for (let i = 0; i < put.length; i++) {
        assert.equal(g.probka.ryad, i)
        assert.equal(Math.abs(g.cel - put[i]), 1)
        proehat(g, 24)
        upravlyat(g, put[i] < g.cel ? 'levo' : 'pravo')
        proehat(g, POVOROT - 24)
      }
      assert.equal(g.probka, null)
      assert.ok(skorost(g) > 0)
      assert.equal(g.konec, false)
    }
})

test('wings and shielding cannot skip the opening, a blocked lane needs a correction', () => {
  const g = novayaIgra(2)
  g.kadr = PROBKA - 1
  g.krylya = 200
  g.schit = true
  shag(g)
  proehat(g, PROEZD)
  upravlyat(g, 'pryzhok')
  proehat(g, POVOROT)
  assert.equal(g.probka.ryad, 0)
  assert.equal(g.schit, false)
  assert.equal(g.krylya + g.pryzhok, 0)
  const km = g.km
  proehat(g, POVOROT)
  assert.equal(g.km, km)
  assert.equal(g.zhizni, 2)
  upravlyat(g, g.probka.put[0] < g.cel ? 'levo' : 'pravo')
  proehat(g, HZ)
  assert.equal(g.probka.ryad, 1)
  proehat(g, 10 * HZ)
  assert.ok(g.konec)
})

test('a passive run matches server replay v9', () => {
  const g = novayaIgra(42)
  proehat(g, 6000)
  assert.deepEqual([g.kadr, g.zhizni, Math.floor(g.km), rezultat(g)], [1290, 0, 5616, 6841])
})

test('holding forward reaches ×15, coasts for 30 s from any speed and never stacks past the limit', () => {
  for (const hold of [2, 15, 20]) {
    const g = novayaIgra(1)
    Object.assign(g, { kadr: 45 * HZ, baza: 17, plan: [], weeks: 100 })
    upravlyat(g, 'gaz')
    proehat(g, hold * HZ)
    const peak = skorost(g)
    assert.ok(peak > 34)
    assert.equal(peak === 15 * KREYSERSKAYA, hold >= 15)
    if (hold >= 15) {
      vzyat(g, 'kofe')
      vzyat(g, 'nitro')
      assert.equal(skorost(g), MAKS_GAZ)
      g.kofe = g.nitro = 0
    }
    upravlyat(g, 'otpustit')
    assert.equal(skorost(g), peak)
    for (let i = 1; i <= 30 * HZ; i++) {
      const before = skorost(g)
      shag(g)
      assert.ok(skorost(g) < before)
      assert.ok(Math.abs(skorost(g) - (34 + (peak - 34) * (1 - i / (30 * HZ)))) < 1e-8)
    }
    assert.equal(g.nakat, 0)
    assert.equal(skorost(g), 34)
  }
})

test('coasting can be interrupted by another press, brake, unprotected hit or jam', () => {
  const g = novayaIgra(21)
  Object.assign(g, { kadr: 50 * HZ, plan: [], weeks: 100 })
  upravlyat(g, 'gaz')
  proehat(g, 6 * HZ)
  upravlyat(g, 'otpustit')
  proehat(g, 2 * HZ)
  const v = skorost(g)
  upravlyat(g, 'gaz')
  shag(g)
  assert.ok(skorost(g) > v && g.nakat === 0)
  upravlyat(g, 'tormoz')
  assert.equal(g.pedal, 0)
  upravlyat(g, 'gaz')
  proehat(g, HZ)
  vzyat(g, 'avto')
  assert.equal(g.pedal, 0)
  proehat(g, 3 * HZ)
  assert.ok(g.pedal > 0)
  g.kadr = PROBKA - 1
  shag(g)
  assert.ok(g.probka && !g.gaz && !g.pedal)
})

test('at ×15 rows leave at least 600 ms to steer even with moving traffic', () => {
  for (const seed of [1, 2, 42, 123456]) {
    const g = novayaIgra(seed)
    Object.assign(g, { kadr: 181 * HZ, pedal: 15 * HZ, gaz: 1 })
    let last = -100,
      row = -1,
      count = 0
    for (let n = 0; n < 40 * HZ; n++) {
      g.zashchita = 200
      const near = g.plan.filter((p) => pregrada(p.vid) && Math.abs(poziciya(g, p) - g.km) < 6 * KM_NA_EDINICU)
      shag(g)
      assert.equal(skorost(g), 255)
      for (const p of near) {
        if (g.plan.includes(p) || p.km === row) continue
        assert.ok(g.kadr - last >= 0.6 * HZ)
        last = g.kadr
        row = p.km
        count++
      }
    }
    assert.ok(count >= 35)
  }
})

test('right lane charges once per sign regardless of shield, three consecutive detours pay 300', () => {
  const g = novayaIgra(9)
  Object.assign(g, { plan: [], weeks: 500, schit: true })
  const cross = (time, lane, amount, streak) => {
    proehat(g, (time - 3) * HZ - g.kadr)
    assert.equal(g.punkt.proezd, time * HZ)
    const before = g.ochki
    g.polosa = g.cel = lane
    proehat(g, 3 * HZ - 1)
    assert.equal(g.ochki, before)
    shag(g)
    assert.equal(g.ochki, before + amount)
    assert.equal(g.punkt.itog, amount)
    assert.equal(g.obezdy, streak)
    proehat(g, 2 * HZ)
    assert.equal(g.ochki, before + amount)
    assert.equal(g.punkt, null)
  }
  cross(20, 2, -200, 0)
  cross(44, 2, -100, 0)
  cross(68, 2, -100, 0)
  cross(92, 1, 0, 1)
  cross(116, 2, -100, 0)
  // Пропускаем легковушку под защитой, не меняя полосу.
  g.zashchita = 10 * HZ
  cross(140, 0, 0, 1)
  cross(164, 1, 0, 2)
  cross(188, 1, 300, 0)
  assert.equal(g.rashody, 500)
  assert.equal(g.ochki, -200)
  assert.equal(g.zhizni, 3)
  assert.equal(g.schit, true)
  proehat(g, 234 * HZ - g.kadr)
  assert.ok(g.manevr && !g.punkt)
})
