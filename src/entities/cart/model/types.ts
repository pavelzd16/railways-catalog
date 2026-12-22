import type { Product } from '../../product/model/types'

export interface CartItem {
  product: Product
  /** Для мерного рельса — число целых рельсов, иначе количество в единице цены. */
  quantity: number
  railLength?: number
  requested?: { amount: number; unit: 'm' | 't' }
}

export interface CartState {
  items: CartItem[]
  totalItems: number
  totalPrice: number
}
