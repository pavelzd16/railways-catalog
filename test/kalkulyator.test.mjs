import { test } from 'node:test'
import assert from 'node:assert/strict'
import { IZDELIYA, RELSY, GRUPPY } from '../src/features/kalkulyator/model/dannye.ts'
import { DLYA_RELSA, itogoTonn, perevestiIzdelie, perevestiRelsy, proveritPut, rasschitatPut } from '../src/features/kalkulyator/model/raschet.ts'
import { chislo, validQuantity } from '../src/features/kalkulyator/model/format.ts'
import { estimate, priceRow, skuFor } from '../src/features/kalkulyator/model/smeta.ts'

const close = (actual, expected, eps = 1e-6) => assert.ok(Math.abs(actual - expected) < eps, `${actual} ≠ ${expected}`)

test('every value in the calculator names its standard and place in it', () => {
  for (const item of [...RELSY, ...IZDELIYA]) {
    assert.match(item.istochnik.doc, /^ГОСТ (Р )?\d+-\d{2,4}$/, item.id)
    assert.ok(item.istochnik.mesto.length > 0, item.id)
  }
  for (const item of IZDELIYA) {
    assert.ok(GRUPPY.includes(item.gruppa), item.id)
    assert.ok(item.kgNaSht > 0, item.id)
  }
  assert.equal(new Set([...RELSY, ...IZDELIYA].map((item) => item.id)).size, RELSY.length + IZDELIYA.length)
})

test('rails convert between metres, tonnes and pieces', () => {
  const tonna = perevestiRelsy('R65', 1, 't', 25)
  close(tonna.metry, 1000 / 64.88)
  assert.equal(tonna.relsov, 1)
  const km = perevestiRelsy('R50', 1000, 'm', 12.5)
  close(km.tonny, 51.8)
  assert.equal(km.relsov, 80)
  const shtuki = perevestiRelsy('KR100', 3, 'sht', 12.5)
  close(shtuki.metry, 37.5)
  close(shtuki.tonny, 37.5 * 89.05 / 1000)
})

test('pieces from weight are whole and never exceed the weight', () => {
  const r = perevestiIzdelie('k-16-165', 1, 't')
  assert.equal(r.sht, 2645)
  assert.ok(r.kg <= 1000)
  close(perevestiIzdelie('bs-m27-160', 480, 'sht').kg, 392.64)
  assert.equal(perevestiIzdelie('klemma-pk', 6.4, 'kg').sht, 10)
})

const put = {
  dlinaM: 1000, relsId: 'R65', dlinaRelsa: 25, shpaly: 'zhb', epura: 1840,
  nakladkaId: 'nakl-r65-1', boltId: 'bs-m27-160', podkladkaZhbId: 'p-1kb65',
  podkladkaDerId: 'p-d65', kostylId: 'k-16-165', kostyleyNaPodkladku: 5,
}

test('one kilometre of R65 track on concrete sleepers', () => {
  const rows = rasschitatPut(put)
  const byName = Object.fromEntries(rows.map((row) => [row.name, row]))
  assert.equal(byName['Рельс Р65 длиной 25 м'].sht, 80)
  close(byName['Рельс Р65 длиной 25 м'].tonny, 129.76)
  assert.equal(byName['Шпала железобетонная'].sht, 1840)
  assert.equal(byName['Шпала железобетонная'].tonny, null)
  assert.equal(rows.find((row) => row.name.startsWith('Накладка')).sht, 160)
  assert.equal(rows.find((row) => row.name.startsWith('Болт стыковой')).sht, 480)
  assert.equal(rows.find((row) => row.name === 'Гайка М27, исп. 2').sht, 480)
  assert.equal(rows.find((row) => row.name.startsWith('Подкладка 1 КБ65')).sht, 3680)
  assert.equal(rows.find((row) => row.name.startsWith('Болт закладной')).sht, 7360)
  assert.equal(rows.find((row) => row.name.startsWith('Болт клеммный')).sht, 7360)
  assert.equal(rows.find((row) => row.name === 'Клемма жёсткая ПК').sht, 7360)
  assert.equal(rows.find((row) => row.name.startsWith('Шайба')).sht, 14720)
  close(itogoTonn(rows), 129.76 + 4.7104 + 0.39264 + 0.1056 + 25.76 + 4.6736 + 2.5392 + 4.7104 + 1.7664)
})

test('wooden sleepers use spike plates and the chosen number of spikes', () => {
  const rows = rasschitatPut({ ...put, relsId: 'R50', dlinaRelsa: 12.5, shpaly: 'der', epura: 2000, dlinaM: 500, nakladkaId: 'nakl-r50-2', boltId: 'bs-m24-150', podkladkaDerId: 'p-d50', kostyleyNaPodkladku: 3 })
  assert.equal(rows[0].sht, 80)
  assert.equal(rows[1].sht, 1000)
  assert.equal(rows.find((row) => row.name.startsWith('Болт стыковой')).sht, 80 * 4)
  assert.equal(rows.find((row) => row.name.startsWith('Подкладка Д50')).sht, 2000)
  assert.equal(rows.find((row) => row.name.startsWith('Костыль')).sht, 6000)
  assert.ok(!rows.some((row) => row.name.startsWith('Клемма')))
})

test('options offered for each rail exist and invalid input is reported', () => {
  const ids = new Set(IZDELIYA.map((item) => item.id))
  for (const set of Object.values(DLYA_RELSA)) {
    for (const id of [...set.nakladki, ...set.bolty, set.gayka, ...set.podkladkiZhb, ...set.podkladkiDer]) assert.ok(ids.has(id), id)
  }
  assert.deepEqual(proveritPut(put), [])
  assert.equal(proveritPut({ ...put, relsId: 'R75' }).length, 1)
  assert.equal(proveritPut({ ...put, dlinaM: 0, epura: 10 }).length, 2)
  assert.equal(proveritPut({ ...put, dlinaM: 600000 }).length, 1, 'больше 500 км не считаем')
})

test('rail lengths offer 12,5 m first, since that is what most orders use', async () => {
  const { DLINY_RELSA } = await import('../src/features/kalkulyator/model/dannye.ts')
  assert.deepEqual(DLINY_RELSA, [12.5, 25])
})

test('typing in the item field finds products by any word order and any multiplication sign', async () => {
  const { naytiIzdeliya } = await import('../src/features/kalkulyator/model/poisk.ts')
  const names = (zapros, gruppa) => naytiIzdeliya(zapros, gruppa).map((item) => item.name)
  assert.deepEqual(names('клеммный болт'), names('болт клеммный'))
  assert.equal(names('болт клеммный').length, 3)
  assert.ok(names('костыль 16x16').every((n) => n.includes('16×16')))
  assert.deepEqual(names('костыль 16х16'), names('костыль 16×16'))
  assert.equal(names('16*16*205')[0], 'Костыль 16×16×205')
  assert.ok(names('гост 22343').includes('Клемма жёсткая ПК'))
  assert.deepEqual(names('шпала'), [])
  assert.equal(naytiIzdeliya('').length, IZDELIYA.length)
  assert.ok(names('болт', 'Костыли').length === 0, 'вид изделия сужает поиск')
  assert.ok(names('', 'Костыли').length === 6)
  assert.ok(names('НАКЛАДКА р65').length === 5, 'регистр и ё не мешают')
})

test('every tab produces a shareable text that names the source and the standard', async () => {
  const { tekstRelsov, tekstIzdeliya, tekstVedomosti } = await import('../src/features/kalkulyator/model/tekst.ts')

  const prosto = (s) => s.replace(/ /g, ' ')

  const relsy = prosto(tekstRelsov('R65', 12.5, perevestiRelsy('R65', 1000, 'm', 12.5)))
  assert.match(relsy, /^Расчёт с калькулятора prorelsa\.ru: рельс Р65\./)
  assert.match(relsy, /64,88 т/)
  assert.match(relsy, /80 шт. по 12,5 м/)
  assert.match(relsy, /ГОСТ Р 51685-2022, приложение Д, таблица Д\.1/)

  const krepezh = prosto(tekstIzdeliya('bs-m24-150', perevestiIzdelie('bs-m24-150', 100, 'sht')))
  assert.match(krepezh, /^Расчёт с калькулятора prorelsa\.ru: Болт стыковой М24×150\./)
  assert.match(krepezh, /100 шт\./)
  assert.match(krepezh, /58,5 кг/)
  assert.match(krepezh, /ГОСТ 11530-2014/)

  const izTonny = prosto(tekstIzdeliya('k-16-165', perevestiIzdelie('k-16-165', 1, 't')))
  assert.match(izTonny, /2 645 шт\./)
  assert.match(izTonny, /999,81 кг/, 'меньше тонны показываем в килограммах')

  const vedomost = prosto(tekstVedomosti(put, rasschitatPut(put)))
  assert.match(vedomost, /^Расчёт с калькулятора prorelsa\.ru: 1 000 м пути, рельсы Р65, ж\/б шпалы, эпюра 1840 шт\/км\./)
  assert.match(vedomost, /— Шпала железобетонная: 1 840 шт\.$/m, 'без массы — без веса в строке')
  assert.match(vedomost, /Итого по позициям с массой: 174,41824 т\.$/)
})

test('the sleeper count can be entered by hand instead of being derived from the spacing', async () => {
  const { tekstVedomosti } = await import('../src/features/kalkulyator/model/tekst.ts')
  const svoi = { ...put, shpalSvoi: 1500 }
  const rows = rasschitatPut(svoi)
  assert.equal(rows[1].sht, 1500, 'берём введённое число, а не эпюру')
  assert.match(rows[1].primechanie, /число задано вручную/)
  assert.equal(rows.find((row) => row.name.startsWith('Подкладка')).sht, 3000, 'подкладки считаются от введённого числа')
  assert.equal(rows.find((row) => row.name.startsWith('Болт закладной')).sht, 6000)
  assert.equal(rows[0].sht, rasschitatPut(put)[0].sht, 'рельсы от числа шпал не зависят')

  assert.deepEqual(proveritPut(svoi), [])
  assert.deepEqual(proveritPut({ ...put, shpalSvoi: 0 }), ['Число шпал — целое, от 1 до 1 000 000'])
  assert.deepEqual(proveritPut({ ...put, shpalSvoi: 1500.5 }), ['Число шпал — целое, от 1 до 1 000 000'])
  assert.deepEqual(proveritPut({ ...put, shpalSvoi: 1500, epura: 10 }), [], 'при своём числе эпюра не проверяется')

  const tekst = tekstVedomosti(svoi, rows).replace(/\u00a0/g, ' ')
  assert.match(tekst, /число шпал задано вручную\./)
  assert.match(tekst, /— Шпала железобетонная: 1 500 шт\.$/m)
})

test('крановые рельсы соответствуют таблице 2 ГОСТ Р 53866-2010', () => {
  const crane = RELSY.filter(r => r.id.startsWith('KR'))
  assert.deepEqual(crane.map(r => r.kgNaM), [47.47, 64.24, 89.05, 118.29, 146.98])
  assert.ok(crane.every(r => r.istochnik.doc === 'ГОСТ Р 53866-2010'))
})

test('Р43 с разными стандартами различаются по массе, рудничный Р38 берётся из приложения 1', () => {
  close(perevestiRelsy('R43', 1000, 'm', 12.5).tonny, 44.653)
  close(perevestiRelsy('R43-30165', 1000, 'm', 12.5).tonny, 44.745)
  close(perevestiRelsy('R38', 1000, 'm', 12.5).tonny, 38.514)
})

test('все профили и изделия выдерживают обратный перевод через тонны без потери штуки', () => {
  for (const r of RELSY) {
    for (const length of [12.5, 25]) {
      const byCount = perevestiRelsy(r.id, 1000000, 'sht', length)
      assert.equal(perevestiRelsy(r.id, byCount.tonny, 't', length).relsov, 1000000, r.id)
    }
  }
  for (const item of IZDELIYA) {
    const kg = perevestiIzdelie(item.id, 1000000, 'sht').kg
    assert.equal(perevestiIzdelie(item.id, kg / 1000, 't').sht, 1000000, item.id)
    assert.equal(perevestiIzdelie(item.id, kg - 0.001, 'kg').sht, 999999, item.id)
  }
})

test('для 15 м Р65 различаются масса заданной длины и двух целых рельсов', () => {
  const r = perevestiRelsy('R65', 15, 'm', 12.5)
  assert.equal(r.relsov, 2)
  close(r.tonny, 0.9732)
  close(r.massaPartii, 1.622)
})

test('ввод принимает русские разделители, отклоняет дробные штуки и посторонние символы', () => {
  for (const s of ['1 000,5', '1000.5', '1\u00a0000,5']) assert.equal(chislo(s), 1000.5)
  for (const s of ['Infinity', '1e3', '0x10', ' ', '1 2', '1.2,3']) assert.ok(Number.isNaN(chislo(s)))
  assert.equal(validQuantity(1.5, 'sht'), false)
  assert.equal(validQuantity(1.5, 'kg'), true)
  assert.equal(validQuantity(Infinity, 't'), false)
  for (const fields of [{ dlinaM: 0.5 }, { epura: 1840.5 }, { boltId: 'bs-m24-150' }, { nakladkaId: 'bad' },
    { shpaly: 'der', kostyleyNaPodkladku: 6 }]) {
    assert.ok(proveritPut({ ...put, ...fields }).length)
  }
  assert.deepEqual(proveritPut({ ...put, shpaly: 'der', podkladkaDerId: 'p-dn6-65', kostyleyNaPodkladku: 6 }), [])
})

test('стыки считаются отдельно по нитям, включая примыкания, нулевые строки исключаются', () => {
  for (const ends of [0, 1, 2]) {
    const v = { ...put, dlinaM: 25.001, ends, nakladkaId: 'nakl-r65-2' }
    const rows = rasschitatPut(v)
    const joints = 2 + ends * 2
    assert.equal(rows[0].sht, 4)
    assert.equal(rows[1].sht, 47)
    assert.equal(rows[2].sht, 2 * joints)
    assert.equal(rows[3].sht, 4 * joints)
    assert.equal(rows[4].sht, 4 * joints)
  }
  const rows = rasschitatPut({ ...put, dlinaM: 25, ends: 0 })
  assert.equal(rows[0].sht, 2)
  assert.equal(rows.some(r => r.id.startsWith('nakl-') || r.id.startsWith('bs-')), false)
  assert.ok(rows.every(r => r.sht > 0))
})

const offer = (sku, price, value, condition = 'new') => ({
  sku, price, condition, title: 'Проверка', specs: [{ label: 'Единица измерения', value }],
})

test('артикул соответствует длине и состоянию, сварные рельсы и несовпадающие предложения не участвуют', () => {
  const v = { ...put, dlinaRelsa: 12.5 }
  const r = rasschitatPut(v)[0]
  assert.equal(skuFor(put, r), undefined)
  assert.equal(skuFor(v, r), 'TM-0039')
  assert.equal(skuFor({ ...v, condition: 'used' }, r), 'TM-0509')
  assert.equal(priceRow(v, r, offer('TM-0039', 10, 'т', 'used')).sum, null)
  assert.equal(priceRow(v, r, offer('TM-0509', 10, 'т')).sum, null)
  assert.equal(priceRow(v, r, offer('TM-0039', 10, 'комплект')).sum, null)
  assert.equal(priceRow(v, r, offer('TM-0039', 0, 'т')).sum, null)
})

test('ведомость учитывает единицы и суммирует только рассчитанные строки с точностью до копейки', () => {
  const v = { ...put, dlinaRelsa: 12.5, dlinaM: 13 }
  const rows = rasschitatPut(v)
  const rail = priceRow(v, rows[0], offer('TM-0039', 101.11, 'тонна'))
  const sleeper = priceRow(v, rows[1], offer('TM-0005', 50.55, 'шт.'))
  assert.equal(rail.sum, 328)
  assert.equal(sleeper.sht, 24) // 13 м × 1840 / 1000 = 23,92
  assert.equal(sleeper.sum, 1213.2)
  assert.equal(priceRow(v, rows[1], offer('TM-0005', 55, 'тонна')).sum, null)
  assert.equal(priceRow(v, rows[0], offer('TM-0039', 1, 'кг')).sum, 3244)
  const unknown = rows.map(row => priceRow(v, row))
  assert.equal(estimate(v, unknown).total, null)
  const result = estimate(v, [rail, sleeper, ...unknown.slice(2)])
  assert.equal(result.total, 1541.2)
  assert.equal(result.joints, 4)
  assert.equal(result.rest, 24)
  assert.equal(result.pricedCount, 2)
  assert.match(result.text, /TM-0039/)
  assert.match(result.text, /2 из 11/)
  assert.match(result.text, /Без доставки/)
})
