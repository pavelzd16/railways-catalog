import type { Product } from '../../../entities/product/model/types.ts'
import { craneFastenerCategorySlug, craneFastenerNativeSlug } from '../../../shared/seo/crane-fastener-draft.ts'
import { searchKey } from './crane-fastener-markings.ts'
import { compareFastenerLabels, fitConditionLabel, railFitProfiles } from './crane-fastener-profile-fit.ts'
import { fastenerTypes } from './crane-fastener-series.ts'
import { fittingsFor } from './rail-drawings.ts'
import { catalogPath, productPath } from '../../../shared/seo/route-data.ts'

// Конкретные пары артикулов каталога. Нельзя определять профиль по упоминанию КР в названии.
const profiles = [
  { size: 70, main: 'TM-0084', drilled: 'TM-0511', clamp: 'TM-0785', suffix: 'kr70-kr80' },
  { size: 80, main: 'TM-0088', drilled: 'TM-0777', clamp: 'TM-0785', suffix: 'kr70-kr80' },
  { size: 100, main: 'TM-0071', drilled: 'TM-0778', clamp: 'TM-0786', suffix: 'r50-r65-kr100' },
  { size: 120, main: 'TM-0081', drilled: 'TM-0779', clamp: 'TM-0787', suffix: 'r75-kr120' },
  { size: 140, main: 'TM-0106', drilled: 'TM-0780', clamp: 'TM-0788', suffix: 'kr140' },
]

export function craneClips(code: string, type = '', mount = '') {
  function matches(condition: string) {
    const [pad] = condition.split(' ')
    return !mount || pad === mount || (mount === 'with' && (pad === 'with6' || pad === 'with7'))
  }
  const key = searchKey(code)
  return fittingsFor(railFitProfiles.filter(profile => profile.key === key))
    .filter(({ item }) => item.type !== 'pad' && (!type || item.type === type))
    .map(({ item, sources }) => ({
      name: searchKey(item.code).startsWith(searchKey(item.brand)) ? item.code : item.brand + ' ' + item.code,
      type: item.type,
      href: productPath({
        categorySlug: craneFastenerNativeSlug, subcategorySlug: fastenerTypes[item.type].slug, slug: item.slug,
      }),
      sources: sources
        .map(s => ({ ...s, conditions: s.conditions.filter(matches) }))
        .filter(s => s.conditions.length),
    }))
    .filter(clip => clip.sources.length)
    .sort((a, b) => compareFastenerLabels(a.name, b.name))
}

type Clip = ReturnType<typeof craneClips>[number]

function mountOptions(clip: Clip) {
  return [...new Set(clip.sources.flatMap(s => s.conditions.map(fitConditionLabel)))]
}

export function clipConditions(clip: Clip) {
  return mountOptions(clip).join(' / ')
}

export function clipSelection(code: string, selected: string[]) {
  const request = 'Подбор эластичного прижима для ' + code + ' с учётом условий монтажа'
  const prefix = 'Эластичный прижим '
  const name = (clip: Clip) => prefix + clip.name + ' для ' + code + ' ('
  const line = (clip: Clip, condition = clipConditions(clip)) => name(clip) + condition.toLowerCase() + ')'
  function chosenCondition(clip: Clip) {
    const options = mountOptions(clip)
    return [options.join(' / '), ...options].find(option => selected.includes(line(clip, option)))
  }
  const count = selected.filter(s => s.startsWith(prefix)).length
  const active = count > 0 || selected.includes(request)
  return {
    active, count, chosenCondition,
    includes: (clip: Clip) => Boolean(chosenCondition(clip)),
    toggle(clip?: Clip) {
      if (!clip) return active
        ? selected.filter(s => s !== request && !s.startsWith(prefix))
        : [...selected, request]
      // Новое условие монтажа для той же марки заменяет предыдущее.
      const rest = selected.filter(s => s !== request && !s.startsWith(name(clip)))
      return chosenCondition(clip) ? rest : [...rest, line(clip)]
    },
  }
}

const welded = 'prizhimy-privarnye-petushki'
const joints = [
  {
    sku: 'TM-0513', name: 'Стыковая накладка РС-3',
    image: '/uploads/685a63d4-bc77-4b98-8146-2445bbcf4228.jpg',
    href: productPath({
      categorySlug: 'stykovye-zhd-nakladki', subcategorySlug: 'nakladka-kr70-kr80-kr100-kr120',
      slug: 'nakladka-rs-3-kr70-kr80',
    }),
  },
  {
    sku: 'TM-0687', name: 'Температурный стык ТС3',
    image: '/uploads/66280803-515d-415e-ad83-428b05080781.png',
    href: productPath({
      categorySlug: craneFastenerCategorySlug, subcategorySlug: 'styki-relsov-podkranovyh-putej',
      slug: 'temperaturnyj-styk-relsov-kr70-podkranovogo-puti-ts3',
    }),
  },
]

type CraneOffer = Pick<Product, 'categorySlug' | 'sku' | 'condition'>

export function hasCraneJoints(product: CraneOffer): boolean {
  return !!craneAccessories(product)?.joints.length
}

export function craneAccessories(product: CraneOffer) {
  if (product.categorySlug !== 'kranovye-relsy' || product.condition !== 'new') return null
  const profile = profiles.find(p => p.main === product.sku || p.drilled === product.sku)
  if (!profile) return null

  const { size, main, drilled, clamp, suffix } = profile
  const code = 'КР' + size
  const subcategorySlug = 'relsy-kranovye-kr-' + size
  const railPath = (slug: string) => productPath({ categorySlug: product.categorySlug, subcategorySlug, slug })
  return {
    code,
    variants: [
      { sku: main, name: code, href: railPath(size === 140 ? 'relsy-kr140-novye' : subcategorySlug) },
      { sku: drilled, name: 'С отверстиями', href: railPath((size === 70 ? subcategorySlug : 'rels-kranovyj-kr-' + size) + '-s-otverstiyami') },
    ],
    weldedPath: catalogPath(craneFastenerCategorySlug, welded),
    clamps: [
      {
        sku: 'TM-0835', name: 'Планка по чертежу', hint: 'Цена по запросу',
        title: 'Планка (лапка) прижимная по чертежу заказчика',
        href: productPath({
          categorySlug: 'zhd-krepezh', subcategorySlug: 'planki-dlya-rels',
          slug: 'planka-prizhimnaya-po-chertezhu-zakazchika',
        }),
      },
      {
        sku: clamp, name: 'Петушок', hint: 'Приварной прижим',
        title: 'Приварной прижим «петушок» для ' + code,
        href: productPath({
          categorySlug: craneFastenerCategorySlug, subcategorySlug: welded,
          slug: 'petushok-prizhim-privarnoj-' + suffix,
        }),
      },
    ],
    joints: size === 70 ? joints : [],
  }
}
