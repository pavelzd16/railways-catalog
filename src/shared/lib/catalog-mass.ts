import type { Product, ProductSpec } from '../../entities/product/model/types.ts'
import { massReferences } from './catalog-mass-data.ts'
import { kitForSku, kitMassKg } from './kit-composition.ts'
import { formatSpec, plainText } from './plain-text.ts'
import { isRailProduct, RAIL_MASS } from './price-convert.ts'

type Item = Pick<Product, 'sku' | 'slug' | 'categorySlug' | 'subcategorySlug' | 'condition' | 'title' | 'specs'>

function weightSpec(product: Item) {
  const weights = product.specs?.filter(spec =>
    /(?:^|[^а-яёa-z])(?:масса|вес|weight)(?=$|[^а-яёa-z])/i.test(spec.label) &&
    !/^(?:—|-|нет данных)?$/i.test(plainText(spec.value)))
  return weights?.find(spec => /^общая масса/i.test(spec.label)) ?? weights?.[0]
}

// Дубли из двух источников. Применяем решение только пока обе старые строки на месте.
const conflicts: Readonly<Record<string, string>> = {
  'TM-0013': '2,35 кг|2,4 кг',
  'TM-0016': '0,23 кг|0,25 кг',
  'TM-0024': '85 кг|86,8 кг',
  'TM-0028': '0,56 кг|0,59 кг',
  'TM-0035': '0,9 кг|0,91 кг',
  'TM-0044': '70 кг|80 кг',
}

/** До формирования FAQ и пересчёта цены убираем зависимые от спорной массы значения. */
export function resolveMassConflict<T extends Item>(product: T): T {
  const specs = product.specs
  if (!specs) return product
  // В приложении ГОСТ 8144-73 дан только болт. В продажу поступает узел в сборе.
  if (product.sku === 'TM-0512' && product.slug === 'bolt-stykovoj-m16h72') {
    return { ...product, specs: specs.map(s =>
      s.label === 'Масса 1000 шт. (теоретическая), кг' && plainText(s.value) === '135,83'
        ? { ...s, label: 'Теоретическая масса 1 000 болтов без гаек', unit: 'кг' }
        : s) }
  }
  const pieces = specs.filter(s => s.label === 'Масса 1 шт.')
  if (pieces.length < 2) return product
  const values = pieces.map(s => formatSpec(s.value, s.unit)).sort()
  if (values.every(value => value === values[0])) {
    return { ...product, specs: specs.filter(s => s.label !== 'Масса 1 шт.' || s === pieces[0]) }
  }
  if (values.join('|') !== conflicts[product.sku]) return product
  // Планка П1, ГОСТ 24741-2016, табл. 3.
  if (product.sku === 'TM-0013') {
    return { ...product, specs: specs.filter(s => !pieces.includes(s) || formatSpec(s.value, s.unit) === '2,4 кг') }
  }
  const note = product.sku === 'TM-0024' || product.sku === 'TM-0044'
    ? 'Зависит от породы и влажности древесины' : 'Уточняется по партии'
  return { ...product, specs: [
    ...specs.filter(s => !pieces.includes(s) && !/^штук в тонне/i.test(s.label)),
    { id: 'mass-clarification', label: 'Масса изделия', value: note },
  ] }
}

// ГОСТ Р 55820-2013, табл. Г.1. У контррельсов в ГОСТ Р 55497-2013,
// табл. А.1 дана площадь, см². Для 1 м при плотности 7850 кг/м³: S × 0,785.
const turnoutMass: Readonly<Record<string, number>> = {
  'ОР50': 64.06,
  'ОР65': 81.17,
  'РК50': 46.71 * 0.785,
  'РК65': 55.78 * 0.785,
}

/** Справочное значение только для показа. Цену, единицы заказа и данные API не меняем. */
export function missingRailMass(product: Item): ProductSpec | undefined {
  if (!isRailProduct(product) || weightSpec(product)) return
  const type = product.specs?.find(spec => /^тип( рельса)?$/i.test(spec.label.trim()))
  const profile = plainText(type?.value).toUpperCase().replace(/[-\s]/g, '')
  // Сопутствующие изделия и упоминания Р65 в назначении не определяют профиль.
  const regular = /^Р(18|24|43|50|65)$/.exec(profile)
  const mass = regular ? RAIL_MASS[regular[1]] : turnoutMass[profile]
  if (!mass) return
  const calculated = profile.startsWith('РК')
  const used = product.condition === 'used'
  const label = used ? 'Масса 1 м без учёта износа' : calculated ? 'Масса 1 м по площади сечения' : 'Масса 1 м'
  const value = (calculated ? mass.toFixed(2) : String(mass)).replace('.', ',')
  return { id: 'rail-reference-mass', label, value: (calculated || used ? '≈ ' : '') + value, unit: 'кг' }
}

// Для наборов, мерных и бывших в употреблении изделий единой массы нет.
// Для конкретной модели без подтверждённых данных оставляем пропуск.
function variableMass(product: Item): string | undefined {
  switch (product.categorySlug) {
    case 'elastichnye-krepleniya-podkranovyh-relsov':
      if (/^(sinchold|gantrail)-mk\d+$/.test(product.slug)) return 'Зависит от размеров прокладки'
      if (/^gantrex-(mk6|raillok-mk9-1-f)/.test(product.slug)) return 'Зависит от длины полосы'
      return
    case 'zheleznodorozhnye-znaki':
      return 'Зависит от размеров и материала'
    case 'zvenya-relsoshpalnoj-reshetki':
      return 'Зависит от шпал и скреплений'
    case 'starogodnye-materialy-vsp':
      return 'Зависит от исполнения и износа'
  }
  switch (product.sku) {
    case 'TM-0704': case 'TM-0705': case 'TM-0771':
      return 'Зависит от диаметра и длины'
    case 'TM-0962': case 'TM-0963': return 'Зависит от комплектации буксовыми узлами'
    case 'TM-0964': return 'Зависит от исполнения колеса и обработки ступицы'
    case 'TM-0116': case 'TM-0232': case 'TM-0806': return 'Зависит от исполнения'
    case 'TM-0729': return 'Зависит от породы древесины'
    case 'TM-0701': case 'TM-0847': case 'TM-0859': return 'Зависит от комплектации'
    case 'TM-0910': case 'TM-0911': case 'TM-0914': case 'TM-0789': case 'TM-0791':
      return 'Зависит от профиля рельса'
    case 'TM-0817': case 'TM-0828': case 'TM-0837': case 'TM-0865':
      return 'Зависит от размеров по чертежу'
    case 'TM-0730': return 'Зависит от объёма партии'
    case 'TM-0667': case 'TM-0668': return 'Зависит от модели агрегата'
    case 'TM-0347': return 'Зависит от бойка и рукоятки'
    case 'TM-0853': case 'TM-0854': case 'TM-0867': case 'TM-0773': case 'TM-0957':
    case 'TM-0930': case 'TM-0225': case 'TM-0226': case 'TM-0706':
      return 'Зависит от длины'
    case 'TM-0255': case 'TM-0268': return 'Требуется уточнить проект'
    case 'TM-0391': case 'TM-0824': case 'TM-0835': case 'TM-0838': case 'TM-0887':
      return 'Зависит от размеров по чертежу'
    case 'TM-0851': case 'TM-0852': case 'TM-0296':
      return 'Зависит от параметров заказа'
    case 'TM-0969': case 'TM-0991': case 'TM-0860': case 'TM-0362': case 'TM-0366':
    case 'TM-0148': case 'TM-0377': case 'TM-0740': case 'TM-0898': case 'TM-0903':
      return 'Зависит от исполнения'
  }
  if (/^(?:Брус|Шпала|Полушпала) .*деревянн|^Брус .*пропитанн/i.test(product.title)) {
    return 'Зависит от породы и влажности древесины'
  }
  if (/^Брус железобетонный|^Брус переводной|^Настил переезда/i.test(product.title)) {
    return 'Зависит от проекта и комплектации'
  }
  if (/^(?:Комплект|Ремкомплект|Набор|Комплекты) /i.test(product.title) || /в сборе|со скреплением|с гарнитурой/i.test(product.title)) {
    return 'Зависит от комплектации'
  }
}

function reference(product: Item) {
  const row = massReferences[product.sku]
  return row && row[0] === product.slug ? row : undefined
}

export function supplementalMass(product: Item): ProductSpec | undefined {
  if (weightSpec(product)) return
  const rail = missingRailMass(product)
  if (rail) return rail
  const kit = kitForSku(product.sku)
  if (kit) {
    // Тот же расчёт, что и под схемой узла. Забетонированный анкер АРС не поставляется с комплектом.
    const kg = kitMassKg(kit)
    if (kg !== null) {
      const label = 'Масса комплекта ' + kit.unitLabel + (product.sku === 'TM-0757' ? ' без анкера' : '')
      return { id: 'kit-mass', label, value: '≈ ' + kg.toFixed(1).replace('.', ','), unit: 'кг' }
    }
  }
  const row = reference(product)
  if (row) return { id: 'catalog-reference-mass', label: row[1], value: row[2] }
  const note = variableMass(product)
  if (note) return { id: 'mass-clarification', label: 'Масса', value: note }
}

export function catalogMass(item: Item): string {
  const product = resolveMassConflict(item)
  const weight = weightSpec(product) ?? supplementalMass(product)
  if (!weight) return '—'
  if (weight.id === 'catalog-reference-mass') {
    const short = reference(product)?.[3]
    if (short) return short
  }
  const label = plainText(weight.label)
  let value = formatSpec(weight.value, weight.unit).replace(/[;.]$/, '')
  if (weight.id === 'mass-clarification') return value
  if (weight.id === 'kit-mass') return value + ' ' + label.replace(/^Масса комплекта /, '')
  if (/,\s*кг$/i.test(label) && /^\d+(?:[.,]\d+)?$/.test(value)) value += ' кг'
  if (/масса 1 м(?![а-яё])/i.test(label) && /^(?:≈ )?\d+(?:[.,]\d+)?(?:\s*кг)?$/i.test(value)) {
    return value.replace(/\s*кг$/i, '') + ' кг/м'
  }
  if (/масса 1\s*000 болтов без гаек/i.test(label)) return value + ' / 1 000 болтов без гаек'
  if (/масса 1\s*000 шт/i.test(label)) return value + ' / 1 000 шт.'
  if (/не более/i.test(label) && /^\d/.test(value)) value = 'до ' + value
  if (/ориентировочно/i.test(label) && /^\d/.test(value)) value = '≈ ' + value
  if (/комплекта/i.test(label)) return value + ' / компл.'
  if (/одной накладки/i.test(label)) return value + ' / шт.'
  if (/блока измерения/i.test(label)) return 'Блок измерения ' + value
  if (/сухая с трансбордерной/i.test(label)) {
    const other = product.specs?.find(s => /сухая с однорельсовой/i.test(s.label))
    if (other) return value + ' с трансбордерной тележкой, ' + formatSpec(other.value, other.unit) + ' с однорельсовой (сухая масса)'
  }
  if (/^сухая масса/i.test(label)) return value + ' (сухая масса)'
  if (/^масса сухая /i.test(label)) return value + ' ' + label.replace(/^масса сухая |, не более$/gi, '') + ' (сухая масса)'
  if (/^полная длина и масса без брусьев/i.test(label)) return value + ' без брусьев'
  const qualifier = label.replace(/^(сухая )?масса\s*/i, '').replace(/,\s*не более$/i, '')
  if (/^(?:без |с |в сборе|на две )/i.test(qualifier)) return value + ' ' + qualifier
  if (/^(?:верхней пластины|крышки прижима|корпуса прижима|основания прижима)$/i.test(qualifier)) {
    return 'Масса ' + qualifier + ' ' + value
  }
  return value
}
