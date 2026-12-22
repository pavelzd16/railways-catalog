import { rt62Profile, storefrontImages } from '../../shared/lib/rail-covers.ts'
import type { Product } from '../product/model/types.ts'
import { productSheets, type ProductSheet } from './bindings.ts'
import { fastenerPair } from './fastenerPair.ts'
import { specialSections } from './specialSections.ts'
import { boltSections, profiles } from './library.ts'

// Эти листы не служат источником характеристик и расчётов товара.
const wear = 'Показан профиль до износа. Остаточные размеры и сверление уточняйте по обмерам партии.'
const drilling = 'Сверление на листе показано для примера. Исполнение торцов уточняйте по паспорту партии.'
const earlier = 'Для сравнения показан профиль по ГОСТ Р 51685-2022. В карточке указан ГОСТ Р 51685-2013. Размеры и сверление сверьте по паспорту партии.'
const references: Record<string, [string, string]> = {
  'TM-0842': ['Р18', wear],
  'TM-0843': ['Р24', wear],
  'TM-0844': ['Р43', wear],
  'TM-0510': ['Р50', wear],
  'TM-0509': ['Р65', wear],
  'TM-0039': ['Р65', drilling],
  'TM-0020': ['Р50', earlier],
  'TM-0893': ['Р50', earlier],
  'TM-0894': ['Р65', earlier],
  'TM-0840': ['Р65', earlier],
  'TM-0129': ['РТ62', 'Показан исходный профиль до фрезеровки. Размеры после обработки уточняйте по чертежу партии.'],
  'TM-0130': ['РТ62', 'Показан номинальный профиль. Фактические размеры и расположение отверстий уточняйте по обмерам партии.'],
  'TM-0018': ['Р33', 'Размеры по карточке TM-0018. Сопряжения показаны условно. Для подбора сверьте размеры с паспортом партии.'],
}

export type GallerySheet = ProductSheet & { reference?: string; referenceModel?: boolean }

export function gallerySheets(product: Parameters<typeof productSheets>[0]): GallerySheet[] {
  const exact = productSheets(product)
  if (exact.length) return exact
  const bolt = boltSections.find(d => d.sku === product.sku) ?? fastenerPair.find(d => d.sku === product.sku)
  if (bolt && product.condition === 'new') {
    const title = product.title.replace(/[хx]/gi, '×')
    if (!title.split(' ').includes(bolt.code) || title.includes('в сборе') !== bolt.heading.includes('в сборе')) return []
    if (bolt.standard && !product.gost?.includes(bolt.standard)) return []
    const sheet = bolt.sheets[0]
    return [{ drawing: bolt, sheet, reference: sheet.note, referenceModel: true, label: bolt.standard ? 'Справочный чертёж' : 'Эскиз по карточке' }]
  }
  const section = specialSections.find(d => d.sku === product.sku)
  if (section && product.condition === 'new') {
    const sheet = section.sheets[0]
    const profile = product.specs?.find(s => s.label === 'Профиль')
    if (section.sku === 'TM-0933' && (!product.title.split(' ').includes(section.code)
      || !product.specs?.some(s => s.label === 'Обозначение' && s.value === section.code))) return []
    if (section.sku === 'TM-0746' && !product.specs?.some(s => s.label === 'Тип' && s.value === 'СП850')) return []
    if (section.sku === 'TM-0928' && !String(profile?.value).includes('СП850')) return []
    if (section.sku === 'TM-0930' && !/шина тормозная вагонного замедлителя/i.test(product.title)) return []
    return [{ drawing: section, sheet, reference: sheet.note, referenceModel: true, label: 'Справочный чертёж' }]
  }
  const ref = references[product.sku]
  if (!ref) return []
  const [code, reference] = ref
  const spec = (label: string) => String(product.specs?.find(s => s.label === label)?.value ?? '')
  if ((spec('Тип рельса') || spec('Тип')).replace('-', '') !== code) return []
  const drawing = profiles.find(d => d.code === code)
  if (!drawing) return []
  let sheet = drawing.sheets[0]
  if (product.sku === 'TM-0018') {
    const rows: [string, string][] = [
      ['Высота', '128'], ['Ширина', '110'], ['Ширина головки', '60'],
      ['Толщина шейки', '12'], ['Высота шейки', '71'], ['Высота пера подошвы', '12'],
    ]
    if (product.gost !== drawing.standard || spec('Масса 1 м') !== '33,57 кг'
      || rows.some(([key, mm]) => spec(key) !== mm + ' мм')) return []
    sheet = { id: 'rels-r33-tm0018', label: 'Р33 · TM-0018', point: product.sku, note: reference, rows }
  }
  return [{ drawing, sheet, reference, referenceModel: reference !== wear, label: 'Справочный чертёж' }]
}

// Только проверенные дубли. Сохраняем фотографии, схемы сверления и новые загрузки.
const replaced: Record<string, string> = {
  'TM-0806': '/uploads/a5fd9614-2e24-4c9b-b909-5d5105cb826f.png',
  'TM-0871': '/uploads/e82d7b9c-782f-46d4-be0c-4331af73f6ef.png',
  'TM-0057': '/uploads/b8a53e09-b83c-4132-b762-edcc8e2e6362.png',
  'TM-0067': '/uploads/f8d59298-34be-4b42-a8a9-84d5306a5e9c.png',
  'TM-0512': '/uploads/dfc0742b-a353-489b-931e-99b9970489f5.png',
  'TM-0792': '/uploads/d3aff983-5e10-49d4-a6c7-d0dabdb7e626.png',
  'TM-0793': '/uploads/14e3e5c8-b7a7-4c06-b543-8e2304cd7709.png',
  'TM-0794': '/uploads/37892a91-7804-4fd3-a22e-deb3875a5b0b.png',
  'TM-0795': '/uploads/56de6be2-ad9f-42b4-9a45-924ceb9ecbfc.png',
  'TM-0796': '/uploads/759b70cd-0554-458a-875b-2d92a69d546b.png',
  'TM-0797': '/uploads/1b24a6b2-faf3-4ee3-8342-b6f8dfab43b6.png',
  'TM-0798': '/uploads/5e1a78c6-80a1-4f8d-b925-57a522eccd37.png',
  'TM-0799': '/uploads/d82063e2-0b66-458c-bf67-110ba03e6f05.png',
  'TM-0800': '/uploads/f115c0a0-2e62-41d1-bb35-0b82b62093bc.png',
  'TM-0801': '/uploads/4f7509dd-542d-4d67-a8f9-b91799c3b915.png',
  'TM-0802': '/uploads/d8080cf1-82c9-4bd5-81b7-260b7e5e6f8c.png',
  'TM-0803': '/uploads/510c9c77-d856-4fdc-bc1d-c4cc54363e4f.png',
  'TM-0807': '/uploads/abd9c2fd-a379-4abc-a991-81a570b1fefb.png',
  'TM-0018': '/uploads/805db5a3-e538-42b6-b231-727b61bec6e9.png',
  'TM-0020': '/uploads/4242bcee-bce8-47dc-8cbe-55b8d2550f99.png',
  'TM-0037': '/uploads/4e3eab90-4b38-440e-a33d-8a02e045bd4f.png',
  'TM-0039': '/uploads/9d05694b-95cd-41bd-a25e-cffa67222f53.png',
  'TM-0051': '/uploads/70244075-eada-4190-9e04-7ef9c1d00c68.png',
  'TM-0063': '/uploads/f4d7c287-2c04-4377-a681-a940d199ec91.png',
  'TM-0069': '/uploads/a3790ff5-620e-4576-8bed-d821e617c081.png',
  'TM-0071': '/uploads/7c876887-8c5e-4440-a1cb-10fe5c238196.png',
  'TM-0073': '/uploads/bc85500e-00fe-4467-b5e5-d7f1a81abf2b.png',
  'TM-0078': '/uploads/301e9efe-afa4-416c-afb7-acff48b0a0b5.png',
  'TM-0081': '/uploads/29f2ae7d-247c-44b6-8e56-8a4f96ef5c94.png',
  'TM-0084': '/uploads/9ebd3f23-b365-4cdd-9def-b4568d007939.png',
  'TM-0088': '/uploads/4e185fae-0725-4867-93eb-7572a1d6dde1.png',
  'TM-0105': '/uploads/517568ac-dabe-4865-b87a-06336d2bb5b4.png',
  'TM-0106': '/uploads/025c7185-37ec-4409-ba17-ea24ddc34bf2.png',
  'TM-0129': '/uploads/6075eab8-5512-4327-8303-b503fcfc7ee8.png',
  'TM-0131': '/uploads/ed604e63-592a-4a92-bc43-6f4d67d1741e.png',
  'TM-0132': '/uploads/90ee513d-ca40-4538-a489-d14e0cb56516.png',
  'TM-0445': '/uploads/99e1dc91-c29c-4954-9cfd-875ca793a05a.png',
  'TM-0447': '/uploads/3c469947-cbef-47f6-9ad1-85f192992bdf.png',
  'TM-0509': '/uploads/81e2923f-6675-49e2-94f4-edbb01ac9a10.png',
  'TM-0510': '/uploads/0e8854cb-1be1-4bda-a2da-8d596ab98865.png',
  'TM-0742': '/uploads/7c57c924-b748-4b42-aa48-8ac90e3f35aa.png',
  'TM-0743': '/uploads/0b2a417e-86da-416f-8db7-6364430c3800.png',
  'TM-0744': '/uploads/450bbc96-b4d4-4fb5-ab32-ccfe0a3e2976.png',
  'TM-0745': '/uploads/ddab6f0e-d193-4a9f-a5f8-523190fe1c38.png',
  'TM-0747': '/uploads/cf232ca3-03f8-449c-99cd-3a7503fe7446.png',
  'TM-0748': '/uploads/6e0d5063-d04c-475b-a4fa-be55b4e5c9c4.png',
  'TM-0749': '/uploads/946afcdf-d730-4f16-87c0-58477cb553f7.png',
  'TM-0750': '/uploads/67cbf057-6242-4f56-b24b-2b2ce41f2670.png',
  'TM-0840': '/uploads/91b210a5-5191-4d94-a288-0c740ac0e88a.png',
  'TM-0893': '/uploads/7482942d-d29e-4ee6-a860-9e383c3d1ec7.png',
  'TM-0894': '/uploads/6c0f2d24-d0ea-432d-aa57-7efb942e342b.png',
  'TM-0929': '/uploads/5eebe597-e177-4f01-9d41-1eceb1530823.png',
}

export function galleryImages(product: Pick<Product, 'sku' | 'images'>, view?: GallerySheet) {
  if (view?.drawing.group === 'Профили' && !view.drawing.family) return storefrontImages(product)
  if (view?.referenceModel && (view.drawing.group === 'Болты' || view.drawing.group === 'Гайки')) {
    // Старый рендер одиночного М16×70 показывал ещё и гайку.
    return storefrontImages(product).filter(src => src !== replaced[product.sku]
      && !(product.sku === 'TM-0807' && src === '/uploads/d5a02187-9223-4ab7-b5e7-3c01ef7ae82b.png'))
  }
  if (view?.drawing.sku === 'TM-0933' || rt62Profile(product)) return storefrontImages(product)
  if (!view?.drawing.family) return product.images
  return storefrontImages(product).filter(src => src !== replaced[product.sku])
}
