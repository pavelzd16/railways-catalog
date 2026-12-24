import {createContext, useContext, useState, useEffect, type ReactNode} from 'react'
import type {Product} from '../../product/model/types'
import type {CartItem} from '../model/types'
import {cartSummary, lineId, mergeItem, singleItem} from './cart-line'
import {productApi} from '../../product/api/product.api'
import {railLots, saleTerms, showSaleTerms} from '@/shared/lib/catalog-sale'

interface CartContextType extends ReturnType<typeof cartSummary> {
    items: CartItem[]
    storageReady: boolean
    addToCart: (product: Product, selection?: Omit<CartItem, 'product'>) => void
    removeFromCart: (productId: string) => void
    updateQuantity: (productId: string, quantity: number) => void
    clearCart: () => void
}

const CartContext = createContext<CartContextType | undefined>(undefined)

const STORAGE_KEY = 'cart_items'

export function CartProvider({children}: { children: ReactNode }) {
    const [items, setItems] = useState<CartItem[]>([])
    const [storageReady, setStorageReady] = useState(false)
    useEffect(() => {
        let active = true
        try {
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
            if (Array.isArray(stored)) {
                const valid: CartItem[] = stored.filter(item => item?.product?.id && Number.isFinite(item.quantity) && item.quantity > 0)
                setItems(valid)
                for (const {product} of valid) {
                    if (!showSaleTerms(product) || !product.slug) continue
                    void productApi.getBySlug(product.slug).then(latest => {
                        if (!active || latest.id !== product.id) return
                        const lot = saleTerms(product).lot
                        const current = lot ? railLots(latest).get(lot) ?? (saleTerms(latest).lot === lot ? latest : null) : latest
                        setItems(previous => previous.map(item => item.product === product
                            ? {...item, product: {...product, price: current?.price ?? null, specs: current?.specs ?? product.specs}}
                            : item))
                    }).catch(() => { /* A saved cart remains usable if the catalog is unavailable. */ })
                }
            }
        } catch { /* Storage can be unavailable in private browsing. */ }
        setStorageReady(true)
        return () => { active = false }
    }, [])
    useEffect(() => {
        if (!storageReady) return
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)) } catch { /* Keep the cart usable without storage. */ }
    }, [items, storageReady])

    const addToCart = (product: Product, selection = singleItem(product)) => {
        setItems(prev => mergeItem(prev, {product, ...selection}))
    }

    const removeFromCart = (productId: string) => {
        setItems(prev => prev.filter(item => lineId(item) !== productId))
    }

    const updateQuantity = (productId: string, quantity: number) => {
        if (quantity <= 0) {
            removeFromCart(productId)
            return
        }
        setItems(prev =>
            prev.map(item =>
                lineId(item) === productId ? {...item, quantity, requested: undefined} : item
            )
        )
    }

    const clearCart = () => {
        setItems([])
    }

    return (
        <CartContext.Provider value={{
            items,
            storageReady,
            ...cartSummary(items),
            addToCart,
            removeFromCart,
            updateQuantity,
            clearCart,
        }}>
            {children}
        </CartContext.Provider>
    )
}

export function useCart() {
    const context = useContext(CartContext)
    if (!context) {
        throw new Error('useCart must be used within a CartProvider')
    }
    return context
}
