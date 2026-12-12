import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MASSHTABY, OBZOR, SETKA, oblast, priblizit, razmetka } from '../src/widgets/shipment-map/model/obzor.ts'
import { GORODA_NA_KARTE, RAZMER, TOCHKI_SKLADOV } from '../src/widgets/shipment-map/model/marshruty.ts'

test('pan stays within the map and zooming out restores the overview', () => {
  const { shirina, vysota } = RAZMER
  for (const [uroven, z] of MASSHTABY.entries()) {
    const { x, y } = oblast(uroven, 1e5, 1e5)
    assert.ok(Math.abs(x + shirina / z - shirina) < 1e-6)
    assert.ok(Math.abs(y + vysota / z - vysota) < 1e-6)
    assert.deepEqual(oblast(uroven, -100, -100), { x: 0, y: 0, uroven })
  }
  assert.deepEqual(priblizit(0, TOCHKI_SKLADOV[0]), OBZOR)
  assert.ok(SETKA.startsWith('M') && !/NaN|Infinity/.test(SETKA))
})

test('the overview keeps warehouses and city labels within the frame on phones and desktops', () => {
  for (const width of [288, 320, 358, 390, 619, 620, 669, 736, 992, 1334, 1504]) {
    const { sklady, podpisi, goroda } = razmetka(OBZOR, width, null)
    const height = width * RAZMER.vysota / RAZMER.shirina
    assert.equal(sklady.length, 2)
    assert.equal(goroda.length, GORODA_NA_KARTE.length)
    assert.ok(podpisi.length >= 5)
    assert.equal(new Set(podpisi.map(t => t.id)).size, podpisi.length)
    const [a, b] = sklady
    assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2)
    for (const {x, y, w, h} of sklady) {
      assert.ok(x >= w / 2 && x <= width - w / 2)
      assert.ok(y >= h / 2 && y <= height - h / 2)
    }
    for (const {x, y, razmer, id} of podpisi) {
      assert.ok(x > 0 && x < width && y >= razmer / 2 && y <= height - razmer / 2, id)
      assert.ok(sklady.every(s => Math.abs(x - s.x) > s.w / 2 || Math.abs(y - s.y) > s.h / 2), id)
    }
  }
})

test('zoom keeps the selected destination visible, including the Far East', () => {
  for (const t of GORODA_NA_KARTE) {
    for (const uroven of MASSHTABY.keys()) {
      const { goroda } = razmetka(priblizit(uroven, t), 358, t.gorod.id)
      assert.ok(goroda.some(g => g.gorod.id === t.gorod.id), t.gorod.id)
    }
  }
})
