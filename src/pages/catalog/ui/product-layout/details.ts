import { profileDescription } from '../../../../shared/lib/profile-description.ts'
import { publicSpecs } from '../../../../shared/lib/public-specs.ts'
import type { ProductDetailed } from '@/entities/product/api/product.api'
import { gallerySheets } from '../../../../entities/drawings/railReferences.ts'
import { measurement } from '../../../../entities/drawings/library.ts'
import type { Drawing } from '../../../../entities/drawings/types.ts'
import { supplementalMass } from '../../../../shared/lib/catalog-mass.ts'
import { formatSpec, paragraphs, plainText } from '../../../../shared/lib/plain-text.ts'
import { splitSpecs } from '../../../../shared/lib/product-specs.ts'

const specLabels: Record<string, string> = {
  type: 'Тип',
  steel: 'Марка стали',
  material: 'Материал',
  length: 'Длина',
  weight: 'Масса',
  diameter: 'Диаметр',
  thickness: 'Толщина',
  size: 'Размер',
  drive: 'Привод',
}

interface Fact {
  label: string
  value: string
}

function profileFacts(drawing: Drawing, rows: Fact[]): Fact[] {
  const mass = rows.find(row => /^Масса 1 м(, кг)?$/i.test(row.label))
  const facts: Fact[] = []
  if (mass) {
    const kg = /, кг$/i.test(mass.label) && !/кг$/i.test(mass.value)
    facts.push({ label: 'Масса 1 м', value: mass.value + (kg ? ' кг' : '') })
  }
  for (const [label, dimension] of [
    ['Высота', 'Высота рельса'], ['Головка', 'Ширина головки'], ['Подошва', 'Ширина подошвы'],
  ]) {
    const spec = rows.find(row => {
      const name = row.label.replace(/, мм$/i, '')
      return name === dimension || (dimension === 'Высота рельса' && name === 'Высота')
    })
    if (spec) {
      const mm = /, мм$/i.test(spec.label) && !/мм$/i.test(spec.value)
      facts.push({ label, value: spec.value + (mm ? ' мм' : '') })
    } else {
      const value = measurement(drawing, dimension)
      if (value !== '—') facts.push({ label, value: value + ' мм' })
    }
  }
  return facts
}

export function productDetails(product: ProductDetailed) {
  const mass = supplementalMass(product)
  const specs = publicSpecs(product.specs)
  const rows = (mass ? [...specs, mass] : specs).flatMap(spec => {
    const name = plainText(spec.label)
    const label = name && name !== spec.id ? name : specLabels[spec.id] ?? name
    if (!label || !plainText(spec.value)) return []
    return [{ key: spec.id, label, value: formatSpec(spec.value, spec.unit) }]
  })
  const { main, rest } = splitSpecs(rows)
  const view = gallerySheets(product)[0]
  const drawing = view?.reference ? undefined : view?.drawing
  // Длинные перечни и пояснения целиком остаются в таблице под фото.
  const short = main.filter(row => row.key !== 'marking' && row.value.length <= 64 && row.label.length <= 48)
  const facts = drawing?.family
    ? profileFacts(drawing, rows)
    : short.length ? short.slice(0, 4) : rest.filter(row => /^Единица измерения/i.test(row.label))
  if (product.category) {
    rest.push({ key: '__category', label: 'Категория', value: product.category.name })
  }
  if (product.subcategory) {
    rest.push({ key: '__subcategory', label: 'Подкатегория', value: product.subcategory.name })
  }
  return {
    main,
    rest,
    facts,
    hasDrawing: Boolean(view),
    description: paragraphs(profileDescription(product)),
  }
}

export type ProductDetails = ReturnType<typeof productDetails>
