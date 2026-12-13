import type { ProductDetailed } from '@/entities/product/api/product.api'
import { plainText } from '../../../shared/lib/plain-text.ts'
import { isR65Offer } from '../../../shared/lib/r65-offers.ts'

function sentence(text: string) {
  const phrase = text.trim().replace(/\.+$/, '')
  return !phrase || /[?!]$/.test(phrase) ? phrase : phrase + '.'
}

export function productRequest(product: ProductDetailed, reference: boolean, lines: string[], extras: string[]) {
  const title = plainText(product.title).replace(/\.+$/, '')
  const sku = plainText(product.sku)
  const brand = reference ? plainText(product.specs?.find(s => s.id === 'brand')?.value) : ''
  const marking = brand && !sku.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${sku}` : sku
  const identified = (text: string) => [brand, sku].every(part => text.toLowerCase().includes(part.toLowerCase()))
  const condition = isR65Offer(product.slug) && !/новый|старогодн|б\/у/i.test(title)
    ? product.condition === 'used' ? ', старогодный' : ', новый' : ''
  const subject = sentence(title + condition + (identified(title) ? '' : ` (${marking})`))
  const items = new Set(extras.map(sentence).filter(Boolean))
  const comment = [
    'Добрый день!',
    [subject, ...lines.filter(Boolean)].join('\n'),
    Array.from(items, item => '• ' + item).join('\n'),
  ].filter(Boolean).join('\n\n')
  // Справочная карточка не имеет productId в базе. Менеджеру нужна марка даже после полной замены текста.
  function message(edited: string) {
    const text = edited.trim()
    if (!text) return subject
    return reference && !identified(text) ? subject + '\n' + text : text
  }
  return { productId: reference ? undefined : product.id, comment, message }
}
