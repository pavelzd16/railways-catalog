import type { Product } from '../../product/model/types'

export interface CartItem {
  product: Product
  /** Для мерного рельса — число целых рельсов, иначе количество в единице цены. */
  quantity: number
  /** Явный признак, чтобы сохранённые ранее тонны не стали штуками. */
  byPiece?: boolean
  extras?: string[]
  railLength?: number
  requested?: { amount: number; unit: 'm' | 't' | 'kg' }
}

export interface CartState {
  items: CartItem[]
  totalItems: number
  totalPrice: number
}
