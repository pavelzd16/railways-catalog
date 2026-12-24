import type { Product } from '../../entities/product/model/types.ts'
import { supplementalMass } from './catalog-mass.ts'
import { formatSpec, plainText } from './plain-text.ts'
import { isRailProduct, productPriceConversion } from './price-convert.ts'
import { priceUnitLabel } from './price-unit.ts'

export function isPlate(product: Product) {
  return product.categorySlug === 'zhd-podkladki' || product.categorySlug === 'stykovye-zhd-nakladki'
}

export function showSaleTerms(product: Product) {
  return isPlate(product) || isRailProduct(product)
}

export function catalogPriceUnit(product: Product) {
  const row = product.specs?.find(s => /единица/i.test(s.label))
  const unit = plainText(row?.value).replace(/[;.]$/, '')
  if (showSaleTerms(product) && !/\sили\s|\//i.test(unit)) {
    const label = priceUnitLabel(product.specs)
    if (label) return label
  }
  return unit ? '/ ' + unit : ''
}

// Не принимаем первое число диапазона, массу комплекта или детали в сборе за массу штуки.
export function plateMass(product: Product) {
  if (!isPlate(product)) return null
  const rows = product.specs?.filter(s => /^(?:теоретическая )?масса (?:1 шт\.?|одной (?:подкладки|накладки))(?:, кг)?$/i.test(s.label.trim())) ?? []
  const reference = rows.length ? undefined : supplementalMass(product)
  if (reference && /^Масса одной (?:подкладки|накладки)$/.test(reference.label)) rows.push(reference)
  const grams = rows.map(row => {
    const value = plainText(row.value).match(/^(\d+(?:[.,]\d{1,3})?)\s*(кг)?$/i)
    if (!value || (row.unit && !/^кг$/i.test(row.unit.trim()))) return 0
    return Math.round(Number(value[1].replace(',', '.')) * 1000)
  })
  if (!Number.isSafeInteger(grams[0]) || grams[0] <= 0 || !grams.every(g => g === grams[0])) return null
  return { grams: grams[0], reference: !!reference }
}

export function saleConversion(product: Product) {
  if (!isPlate(product)) return productPriceConversion(product)
  const mass = plateMass(product)
  if (!mass || !product.price || product.price < 0) return null
  const kg = mass.grams / 1000
  const label = priceUnitLabel(product.specs)
  if (label === 'за шт.') {
    const price = Math.round(product.price * 100 * 1e6 / mass.grams) / 100
    return {
      options: [
        { key: 'pc', tab: 'шт', unit: label, price: product.price },
        { key: 't', tab: 'т', unit: 'за тонну', price },
        { key: 'kg', tab: 'кг', unit: 'за кг', price: Math.round(price / 10) / 100 },
      ],
      note: 'Расчёт за тонну по массе одной штуки ' + kg.toLocaleString('ru-RU') + ' кг. Продажа поштучно.',
    }
  }
  if (label !== 'за тонну') return null
  const result = productPriceConversion({
    ...product, specs: [{ label: 'Единица измерения', value: 'т' }, { label: 'Масса 1 шт.', value: kg }],
  })
  if (result) {
    const pc = result.options.find(o => o.key === 'pc')
    if (pc) pc.price = Math.round(Math.round(product.price * 100) * mass.grams / 1e6) / 100
    if (mass.reference) result.note = 'Справочная масса. ' + result.note
  }
  return result
}

export function extraPrices(product: Product) {
  if (!showSaleTerms(product)) return []
  const options = saleConversion(product)?.options ?? []
  return options.slice(1).filter(o => o.key === 't' || o.key === 'm' || o.key === 'pc')
}

// Используем только явно заданные условия, а не ступени объёма или дату правки товара.
export function saleTerms(product: Product) {
  const field = (label: RegExp) => {
    const row = product.specs?.find(s => label.test(s.label.trim()))
    return row && plainText(row.value) ? formatSpec(row.value, row.unit) : ''
  }
  function documentLink(label: RegExp) {
    const path = field(label)
    return /^\/uploads\/[\p{L}\d._/-]+\.pdf$/iu.test(path) && !path.includes('..') ? path : ''
  }
  const lot = field(/^(?:номер партии|партия)$/i)
  return {
    minimum: field(/^(?:минимальная партия|минимальный заказ)$/i),
    certificate: documentLink(/^сертификат(?: качества| соответствия)?$/i),
    passport: documentLink(/^паспорт партии$/i),
    lot,
    updated: field(/^дата обновления (?:остатка|партии)$/i),
    wear: field(/^износ(?: головки)?$/i),
    lengths: field(/^(?:длины партии|доступные длины)$/i),
    remaining: field(/^остаток партии$/i),
  }
}

// В редакторе характеристик можно хранить несколько партий одного артикула.
// Например, «Партия А12 / Длины» и «Партия А12 / Остаток». Порядок строк не важен.
export function railLots<T extends Product>(product: T) {
  const lots = new Map<string, T>()
  if (product.condition !== 'used' || !isRailProduct(product)) return lots
  const groups = new Map<string, NonNullable<Product['specs']>>()
  const common = (product.specs ?? []).filter(spec => {
    const match = /^Партия (.+?)\s*\/\s*(.+)$/i.exec(spec.label.trim())
    if (!match) return !/^(?:партия|номер партии|длина|мерная длина|износ|остаток партии|дата обновления|доступные длины|длины партии|паспорт партии|сертификат)/i.test(spec.label)
    const [, id, label] = match
    const rows = groups.get(id) ?? []
    rows.push({ ...spec, label })
    groups.set(id, rows)
    return false
  })
  for (const [id, rows] of groups) {
    const find = (label: RegExp) => rows.find(row => label.test(row.label))
    const lengths = find(/^(?:длина|длины|доступные длины)$/i)
    const quantity = find(/^остаток(?: партии)?$/i)
    const rate = find(/^цена за тонну$/i)
    const stockText = formatSpec(quantity?.value, quantity?.unit)
    const stock = /^(\d+)\s*шт\.?$/i.exec(stockText)
    const price = Number(plainText(rate?.value).replace(/\s/g, '').replace(',', '.'))
    const specs = [
      ...common,
      { id: 'lot', label: 'Номер партии', value: id },
      ...rows.filter(row => row !== lengths && row !== quantity && row !== rate),
    ]
    if (lengths) {
      specs.push({ ...lengths, label: 'Длины партии' })
      const raw = formatSpec(lengths.value, lengths.unit)
      if (/^\d+(?:[.,]\d+)?\s*м?(?:\s*(?:;|, | и )\s*\d+(?:[.,]\d+)?\s*м?)*$/i.test(raw)) {
        specs.push({ ...lengths, id: 'lot-length', label: 'Мерная длина' })
      }
    }
    if (quantity) specs.push({ ...quantity, label: 'Остаток партии' })
    lots.set(id, {
      ...product, specs, stock: stock ? Number(stock[1]) : -1,
      price: priceUnitLabel(specs) === 'за тонну' && Number.isFinite(price) && price > 0 ? price : null,
    })
  }
  return lots
}
