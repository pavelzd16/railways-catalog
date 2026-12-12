import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalogMass, missingRailMass } from '../src/shared/lib/catalog-mass.ts'
import { splitSpecs } from '../src/shared/lib/product-specs.ts'
import { normalizeR65Offer, R65_OFFERS } from '../src/shared/lib/r65-offers.ts'

const rail = (profile, used = false) => ({
  slug: 'variant',
  title: 'Рельс ' + profile,
  categorySlug: used ? 'starogodnye-materialy-vsp' : 'zheleznodorozhnye-relsy',
  subcategorySlug: used ? 'starogodnye-relsy' : 'magistralnye-relsy',
  condition: used ? 'used' : 'new',
  specs: [{ label: 'Тип рельса', value: profile }],
})

test('В каталоге указаны кг/м, в карточке масса видна до раскрытия характеристик', () => {
  for (const [type, kg] of [['Р50', '51,8'], ['Р-65', '64,88']]) {
    const item = rail(type)
    item.specs.push(...Array.from({ length: 10 }, (_, n) => ({ label: 'Параметр ' + n, value: n })))
    assert.equal(catalogMass(item), kg + ' кг/м')
    const mass = missingRailMass(item)
    assert.equal(mass.value, kg)
    assert.equal(mass.unit, 'кг')
    assert.ok(splitSpecs([...item.specs, mass]).main.includes(mass))
    assert.equal(item.specs.length, 11)
  }
})

test('Для старогодных показываем ориентир без износа, а не вес партии', () => {
  for (const [type, kg] of [['Р18', '17,9'], ['Р24', '24,9'], ['Р43', '44,745'], ['Р50', '51,8'], ['Р65', '64,88']]) {
    const item = rail(type, true)
    assert.equal(catalogMass(item), '≈ ' + kg + ' кг/м')
    assert.match(missingRailMass(item).label, /без учёта износа/)
  }
})

test('Стрелочные рельсы сохраняют собственный профиль, у контррельсов масса расчётная', () => {
  for (const [profile, expected] of [['РК50', '≈ 36,67'], ['РК65', '≈ 43,79'], ['ОР50', '64,06'], ['ОР65', '81,17']]) {
    const item = { ...rail(profile), subcategorySlug: 'relsy-dlya-strelochnyh-perevodov',
      specs: [{ label: 'Тип', value: profile }, { label: 'Применение', value: 'С рельсами Р65' }] }
    assert.equal(catalogMass(item), expected + ' кг/м')
    assert.equal(missingRailMass(item).label.includes('по площади'), profile.startsWith('РК'))
    assert.equal(normalizeR65Offer(item), item)
  }
})

test('Существующая масса приоритетна, единица в заголовке не теряется', () => {
  for (const spec of [
    { label: 'Масса 1 м', value: '64,80 кг' },
    { label: 'Масса 1 м, кг', value: '64,80' },
    { label: 'Масса 1 м', value: '64,80', unit: 'кг' },
  ]) {
    const item = rail('Р65')
    item.specs.push(spec)
    assert.equal(catalogMass(item), '64,80 кг/м')
    assert.equal(missingRailMass(item), undefined)
  }
  const plate = { ...rail('Р65'), title: 'Накладка Р65', categorySlug: 'stykovye-zhd-nakladki' }
  assert.equal(catalogMass(plate), '—')
  plate.specs.push({ label: 'Масса 1 шт.', value: '29,44 кг' })
  assert.equal(catalogMass(plate), '29,44 кг')
  assert.equal(catalogMass({ ...rail('Р65'), title: 'Профиль для рельса Р65' }), '—')
  assert.equal(catalogMass(rail('Р65К')), '—')
  assert.equal(catalogMass(rail('РК75')), '—')
})

test('Наличие старогодного Р65 определяется остатком, оба ГОСТа нового Р65 сохранены', () => {
  const old = { ...rail('Р65', true), slug: R65_OFFERS[1].slug, stock: 53,
    description: 'Сведения о партии.\n\nПоставка под заказ: срок и цену назовём после заявки с нужным количеством и адресом доставки.' }
  const result = normalizeR65Offer(old)
  assert.match(result.description, /^Сведения о партии\.\n\nРельсы Р65 в наличии\./)
  assert.doesNotMatch(result.description, /под заказ/)
  assert.equal(result.stock, old.stock)
  assert.equal(normalizeR65Offer({ ...old, stock: 0 }).description, old.description)
  const current = { ...rail('Р-65'), slug: R65_OFFERS[0].slug, stock: 112, gost: 'ГОСТ Р 51685-2022',
    description: 'Позиция складская. Перед заказом сверьте типоразмер с проектом.' }
  current.specs.push({ label: 'Стандарт', value: 'ГОСТ Р 51685-2013 (заменён на ГОСТ Р 51685-2022)' })
  assert.deepEqual(normalizeR65Offer(current), current)
  assert.doesNotMatch(normalizeR65Offer({ ...current, stock: 0 }).description, /складская/)
})

test('Мерные Р65 учитывают свой остаток и сохраняют текст об отдельных услугах', () => {
  const description = 'Сверление под заказ.\r\n\r\nПоставляем под заказ. Сообщите тип, категорию, длину и количество — уточним срок прокатки и доставку.'
  const item = { ...rail('Р65'), description, stock: 2 }
  assert.match(normalizeR65Offer(item).description, /^Сверление под заказ\.\r\n\r\nРельсы Р65 в наличии\./)
  assert.equal(normalizeR65Offer({ ...item, stock: 0 }).description, description)
  assert.equal(normalizeR65Offer({ ...item, ...rail('Р50') }).description, description)
})
