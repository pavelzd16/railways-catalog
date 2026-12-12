import type { Product, ProductSpec } from '../../entities/product/model/types.ts'
import { formatSpec, plainText } from './plain-text.ts'
import { isRailProduct, RAIL_MASS } from './price-convert.ts'

type Item = Pick<Product, 'categorySlug' | 'subcategorySlug' | 'condition' | 'title' | 'specs'>

function weightSpec(product: Item) {
  return product.specs?.find(spec => /масса|вес|weight/i.test(spec.label))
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

export function catalogMass(product: Item): string {
  const weight = weightSpec(product) ?? missingRailMass(product)
  if (!weight) return '—'
  const value = formatSpec(weight.value, weight.unit).replace(/[;.]$/, '')
  // В карточках единица может быть в подписи «Масса 1 м, кг» или в самом значении.
  if (isRailProduct(product) && /^масса 1 м(?![а-яё])/i.test(weight.label) &&
      /^(?:≈ )?\d+(?:[.,]\d+)?(?:\s*кг)?$/i.test(value)) {
    return value.replace(/\s*кг$/i, '') + ' кг/м'
  }
  return value
}
