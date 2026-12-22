import type { Product } from '../../../entities/product/model/types.ts'

// Сверены с карточками, ГОСТ 33184-2014, ГОСТ 16277-2016 и таблицами DLYA_RELSA.
// Для стыка выбрано одно исполнение болта. Подбор для сварных плетей сюда не входит.
const parts: Record<string, Pick<Product, 'title' | 'slug' | 'categorySlug' | 'subcategorySlug'>> = {
  'TM-0766': {
    title: 'Болт стыковой высокопрочный М24х150',
    categorySlug: 'zhd-krepezh',
    subcategorySlug: 'zheleznodorozhnye-bolty',
    slug: 'bolt-stykovoj-vysokoprochnyj-m24h150-10-9',
  },
  'TM-0765': {
    title: 'Болт стыковой высокопрочный М27х160, класс прочности 10.9',
    categorySlug: 'zhd-krepezh',
    subcategorySlug: 'zheleznodorozhnye-bolty',
    slug: 'bolt-stykovoj-vysokoprochnyj-m27h160-10-9',
  },
  'TM-0020': {
    title: 'Железнодорожные рельсы Р50',
    categorySlug: 'zheleznodorozhnye-relsy',
    subcategorySlug: 'magistralnye-relsy',
    slug: 'relsy-zheleznodorozhnye-r-50',
  },
  'TM-0039': {
    title: 'Железнодорожные рельсы Р65',
    categorySlug: 'zheleznodorozhnye-relsy',
    subcategorySlug: 'magistralnye-relsy',
    slug: 'relsy-zheleznodorozhnye-r-65',
  },
  'TM-0005': {
    title: 'Железобетонная шпала Ш1-1',
    categorySlug: 'zhd-shpaly',
    subcategorySlug: 'zhelezobetonnye-shpaly',
    slug: 'zhelezobetonnaya-shpala-sh1-1',
  },
  'TM-0050': {
    title: 'Клемма ПК',
    categorySlug: 'zhd-krepezh',
    subcategorySlug: 'klemma-pk',
    slug: 'klemma-pk',
  },
  'TM-0045': {
    title: 'Костыль путевой 16х16х165',
    categorySlug: 'zhd-krepezh',
    subcategorySlug: 'zheleznodorozhnye-putevye-kostyli',
    slug: 'kostyl-putevoj-16h16h165',
  },
  'TM-0072': {
    title: 'Накладка 1Р-50',
    categorySlug: 'stykovye-zhd-nakladki',
    subcategorySlug: 'nakladka-1r-50',
    slug: 'nakladka-1r-50',
  },
  'TM-0076': {
    title: 'Накладка 1Р-65',
    categorySlug: 'stykovye-zhd-nakladki',
    subcategorySlug: 'nakladka-1r-65',
    slug: 'nakladka-1r-65',
  },
  'TM-0083': {
    title: 'Накладка 2Р-65',
    categorySlug: 'stykovye-zhd-nakladki',
    subcategorySlug: 'nakladka-2r-65',
    slug: 'nakladka-2r-65',
  },
  'TM-0066': {
    title: 'Подкладка Д-50',
    categorySlug: 'zhd-podkladki',
    subcategorySlug: 'podkladki-nerazdelnogo-skrepleniya',
    slug: 'podkladka-d-50',
  },
  'TM-0075': {
    title: 'Подкладка Д-65',
    categorySlug: 'zhd-podkladki',
    subcategorySlug: 'podkladki-nerazdelnogo-skrepleniya',
    slug: 'podkladka-d-65-tm0075',
  },
  'TM-0002': {
    title: 'Подкладка КБ-50',
    categorySlug: 'zhd-podkladki',
    subcategorySlug: 'podkladki-razdelnogo-skrepleniya',
    slug: 'podkladka-kb-50-tm0002',
  },
  'TM-0021': {
    title: 'Подкладка КБ-65',
    categorySlug: 'zhd-podkladki',
    subcategorySlug: 'podkladki-razdelnogo-skrepleniya',
    slug: 'podkladka-kb-65-tm0021',
  },
  'TM-0751': {
    title: 'Рельс Р50 НТ260, 12,5 м, с болтовыми отверстиями, новый',
    categorySlug: 'zheleznodorozhnye-relsy',
    subcategorySlug: 'magistralnye-relsy',
    slug: 'rels-r50-nt260-12-5-m-s-otverstiyami',
  },
  'TM-0024': {
    title: 'Шпала деревянная пропитанная тип 1',
    categorySlug: 'zhd-shpaly',
    subcategorySlug: 'derevyannye-shpaly',
    slug: 'shpala-derevyannaya-propitannaya-tip-i',
  },
}
export const part = (sku: string) => parts[sku]
export const examples = [
  { rail: 'R65', wood: false, items: ['TM-0039', 'TM-0005', 'TM-0021', 'TM-0050', 'TM-0076', 'TM-0765'] },
  { rail: 'R65', wood: true, items: ['TM-0039', 'TM-0024', 'TM-0075', 'TM-0045', 'TM-0076', 'TM-0765'] },
  { rail: 'R50', wood: false, items: ['TM-0751', 'TM-0005', 'TM-0002', 'TM-0050', 'TM-0072', 'TM-0766'] },
  { rail: 'R50', wood: true, items: ['TM-0751', 'TM-0024', 'TM-0066', 'TM-0045', 'TM-0072', 'TM-0766'] },
] as const
export function combinations(product: Pick<Product, 'sku' | 'condition' | 'slug'>) {
  if (product.condition !== 'new' || parts[product.sku]?.slug !== product.slug) return []
  const sku = product.sku === 'TM-0020' ? 'TM-0751' : product.sku
  return examples.flatMap((set) => {
    const items: string[] = set.items.map((id) =>
      id === 'TM-0076' && product.sku === 'TM-0083' ? product.sku : id,
    )
    return items.includes(sku) ? [{ ...set, items: items.filter((id) => id !== sku) }] : []
  })
}
