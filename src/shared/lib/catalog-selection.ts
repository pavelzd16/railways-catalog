import type { Product, GetProductsParams } from '../../entities/product/model/types.ts'
import type { PaginatedResponse } from '../api/types.ts'
import { gallerySheets } from '../../entities/drawings/railReferences.ts'
import { hasModel } from '../../entities/drawings/library.ts'
import { trackItem } from '../../entities/track3d/catalog.ts'
import { rt62Profile } from './rail-covers.ts'

export function modelAvailable(product: Product, view = gallerySheets(product)[0]) {
  return !!(
    trackItem(product) ||
    rt62Profile(product) ||
    (view && (!view.reference || view.referenceModel) && hasModel(view.drawing))
  )
}

const labels = {
  profile: 'Тип рельса',
  grade: 'Категория качества',
  length: 'Длина',
  frog: 'Марка крестовины',
  project: 'Проект',
  base: 'Основание',
  timber: 'Тип бруса',
  kit: 'Комплект',
  material: 'Материал',
  thread: 'Диаметр',
  strength: 'Класс прочности',
  holes: 'Число отверстий',
}
type Key = keyof typeof labels
const sections: Record<string, Key[]> = {
  'zheleznodorozhnye-relsy': ['profile', 'length', 'grade'],
  'kranovye-relsy': ['profile', 'length'],
  'strelochnye-perevody': ['frog', 'project', 'base', 'profile'],
  'zhd-shpaly': ['timber', 'kit', 'material', 'profile', 'frog', 'project'],
  'zhd-krepezh': ['thread', 'length', 'strength'],
  'stykovye-zhd-nakladki': ['profile', 'holes'],
  'zhd-podkladki': ['profile', 'material'],
}
export const hasSelection = (category?: string) => !!category && Object.hasOwn(sections, category)
function fields(p: Product): Partial<Record<Key, string[]>> {
  const read = (...names: string[]) => {
    const value = names.map((name) => p.specs?.find((s) => s.label === name)?.value).find((v) => v != null)
    return String(value ?? '')
      .replace(/\s+/g, ' ')
      .trim()
  }
  const holes = read('Отверстия')
  const pair = holes.match(/^(\d+)\s*[×хx].*?,\s*(\d+)\s*[×хx]/)
  const count = pair ? String(+pair[1] + +pair[2]) : read('Отверстий', 'Число отверстий').match(/^\d+/)?.[0]
  const rail = read('Тип рельса', 'Типы рельсов', 'Тип рельса по ГОСТ') || p.title
  const bolt = /^Болт\s/i.test(p.title) ? p.title.match(/[МM](\d{2})\s*[xх×]\s*(\d{2,3})/i) : null
  const base = read('Основание')
  const length = bolt
    ? bolt[2] + ' мм'
    : read('Длина', 'Длина рельса', 'Мерная длина') ||
      (read('Длина, мм') ? read('Длина, мм') + ' мм' : read('Длина, м') ? read('Длина, м') + ' м' : '')
  const timber = p.subcategorySlug === 'brus-perevodnoj'
  const thread =
    bolt?.[1] ?? read('Резьба', 'Диаметр резьбы', 'Диаметр').match(/^[МM]?\s*(\d{1,2})(?=\D|$)/)?.[1]
  return {
    profile:
      rail
        .toUpperCase()
        .replace(/[- ](?=\d)/g, '')
        .match(/(?:КР|РТ|РК|РП|Р|ОР)\d{1,3}|Т(?:58|62)(?!\d)/g) ?? [],
    length: [
      !bolt && /^\d+ мм$/.test(length) && /relsy$/.test(p.categorySlug)
        ? String(parseInt(length) / 1000).replace('.', ',') + ' м'
        : length.replace(/(\d)\.(\d)/, '$1,$2'),
    ],
    grade: read('Категория', 'Категории').match(/[А-Я]+\d{3}[А-Я]*/g) ?? [],
    frog: [read('Марка крестовины', 'Марка стрелочного перевода', 'Марка перевода')],
    project: [read('Проект')],
    base: /деревянные или железобетонные/i.test(base)
      ? ['деревянные брусья', 'железобетонные брусья']
      : [base],
    timber: [read('Тип бруса')],
    kit: [timber ? (p.title.match(/переводной ([АБ]\d+)/)?.[1] ?? '') : ''],
    material: [timber || /дерево|породы древесины/i.test(read('Материал')) ? 'Древесина' : read('Материал')],
    thread: [thread ? thread + ' мм' : ''],
    strength: read('Класс прочности')
      .split(/ —| по /)[0]
      .replace(',', '.')
      .split(' или '),
    holes: [count ?? ''],
  }
}
export function selectionOptions(category: string, items: Product[]) {
  const values = items.map(fields)
  return (hasSelection(category) ? sections[category] : []).flatMap((key) => {
    const options = [...new Set(values.flatMap((row) => row[key] ?? []).filter((v) => !!v && v.length <= 56))]
      .sort((a, b) => a.localeCompare(b, 'ru', { numeric: true }))
      .map((value) => ({ value, label: value }))
    return options.length ? [{ key: 'pick-' + key, label: labels[key], options }] : []
  })
}

type Fetcher = (query: GetProductsParams) => Promise<PaginatedResponse<Product>>
// Фильтруем весь раздел до разбивки на страницы. API ограничивает выборку сотней.
export async function collectProducts(query: GetProductsParams, get: Fetcher) {
  const batch = { ...query, page: 1, limit: 100 }
  const first = await get(batch)
  const items = [...first.items]
  for (let page = 2; page <= first.pagination.totalPages; page += 3) {
    const next = await Promise.all(
      Array.from({ length: Math.min(3, first.pagination.totalPages - page + 1) }, (_, i) =>
        get({ ...batch, page: page + i }),
      ),
    )
    for (const result of next) items.push(...result.items)
  }
  return items
}

export async function selectProducts(query: GetProductsParams, get: Fetcher) {
  const attributes = { ...query.attributes }
  const selected = Object.entries(attributes).filter(([k]) => k.startsWith('pick-'))
  for (const [k] of selected) delete attributes[k]
  const source = await collectProducts({ ...query, attributes }, get)
  const filtered = source.filter((p) => {
    const values = fields(p)
    return selected.every(([k, v]) =>
      k === 'pick-model' ? modelAvailable(p) : Object.hasOwn(labels,k.slice(5)) && values[k.slice(5) as Key]?.includes(v) === true,
    )
  })
  const { page = 1, limit = 20 } = query
  const total = filtered.length
  const totalPages = Math.ceil(total / limit)
  return {
    items: filtered.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPreviousPage: page > 1 },
  }
}
