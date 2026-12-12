export const R65_PATH = '/catalog/relsy-r65'

export const R65_OFFERS = [
  { slug: 'relsy-zheleznodorozhnye-r-65', categorySlug: 'zheleznodorozhnye-relsy', subcategorySlug: 'magistralnye-relsy', label: 'Новый', condition: 'new' },
  { slug: 'rels-r65-starogodnyj', categorySlug: 'starogodnye-materialy-vsp', subcategorySlug: 'starogodnye-relsy', label: 'Б/у (старогодный)', condition: 'used' },
] as const

/** Отдельные предложения уже существуют в каталоге; цена и остаток у каждого свои. */
export function isR65Offer(slug: string) {
  return R65_OFFERS.some(offer => offer.slug === slug)
}

type Offer = {
  slug: string
  condition: string
  subcategorySlug?: string
  stock?: number
  description?: string
  specs?: { label: string; value: string | number }[]
}

export function isR65Rail(product: Offer) {
  return isR65Offer(product.slug) || (
    product.subcategorySlug === 'magistralnye-relsy' &&
    product.specs?.some(spec => spec.label === 'Тип рельса' && /^Р-?65$/i.test(String(spec.value)))
  )
}

/** Убираем только старые шаблонные фразы. Срок для конкретной партии не обещаем. */
function availabilityText({ description, stock }: Offer) {
  if (!description || stock == null) return description
  if (stock <= 0) return description.replace(/^Позиция складская\. /m, '')
  return description.replace(
    /^(?:Поставка под заказ: срок и цену назовём после заявки с нужным количеством и адресом доставки|Поставляем под заказ\. Сообщите тип, категорию, длину и количество — уточним срок прокатки и доставку)\.$/m,
    'Рельсы Р65 в наличии. Укажите количество и адрес доставки, чтобы мы рассчитали стоимость и срок поставки.',
  )
}

/** Состояние и наличие определяют поля предложения, а не старый общий текст описания. */
export function normalizeR65Offer<T extends Offer>(product: T): T {
  if (!isR65Rail(product)) return product
  if (!isR65Offer(product.slug)) {
    // У отдельных исполнений ДТ350 и ДТ370ИК свой остаток и свои характеристики.
    return { ...product, description: availabilityText(product) }
  }
  const condition = product.condition === 'used' ? 'б/у (старогодный)' : 'новый'
  return {
    ...product,
    description: availabilityText(product)?.replace(/(состояние\s*[—–:-]\s*)новые,\s*б\/у/gi, `$1${condition}`),
    specs: product.specs?.map(spec => /^состояние$/i.test(spec.label.trim()) ? { ...spec, value: condition } : spec),
  }
}
