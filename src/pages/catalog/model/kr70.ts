import type { Supply } from '@/entities/supply/supplies'

export const kr70Path = '/catalog/kranovye-relsy/relsy-kranovye-kr-70'
export function relatedSupplies(list: Supply[]) {
  return list.filter(item => /КР[ -]?70(?!\d)/i.test(item.title + ' ' + item.description)).slice(0, 2)
}

// Only customer-approved quotations with attribution. Never repurpose product comments.
export const reviews: { author: string; text: string }[] = []
