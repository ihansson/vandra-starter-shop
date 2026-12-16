'use client'

import { stegaClean } from '@vandra/preview'
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

/**
 * The cart lives in the browser (localStorage), so the catalogue pages stay
 * static. Its prices are only for showing: the checkout prices every line
 * again from published content on the server.
 */
export interface CartItem {
  productId: string
  slug: string
  title: string
  option?: string
  quantity: number
  price: number
  image?: string
}

interface CartApi {
  items: CartItem[]
  count: number
  subtotal: number
  ready: boolean
  add(item: CartItem): void
  setQuantity(productId: string, option: string | undefined, quantity: number): void
  remove(productId: string, option: string | undefined): void
  clear(): void
}

const STORAGE_KEY = 'shop-cart'
const CartContext = createContext<CartApi | null>(null)
const same = (a: CartItem, productId: string, option?: string) => a.productId === productId && a.option === option

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
      if (Array.isArray(stored)) setItems(stored)
    } catch {}
    setReady(true)
    // Another tab changed the cart.
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setItems(JSON.parse(event.newValue ?? '[]'))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const save = useCallback((next: (items: CartItem[]) => CartItem[]) => {
    setItems((current) => {
      const updated = next(current)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      return updated
    })
  }, [])

  const api = useMemo<CartApi>(
    () => ({
      items,
      ready,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.quantity * i.price, 0),
      add(item) {
        // In preview, text carries invisible source markers. Keep them out of the cart.
        const clean = { ...item, title: stegaClean(item.title), option: item.option && stegaClean(item.option) }
        save((current) =>
          current.some((i) => same(i, clean.productId, clean.option))
            ? current.map((i) => (same(i, clean.productId, clean.option) ? { ...i, quantity: Math.min(20, i.quantity + clean.quantity) } : i))
            : [...current, clean],
        )
      },
      setQuantity(productId, option, quantity) {
        save((current) => current.map((i) => (same(i, productId, option) ? { ...i, quantity: Math.max(1, Math.min(20, quantity)) } : i)))
      },
      remove(productId, option) {
        save((current) => current.filter((i) => !same(i, productId, option)))
      },
      clear() {
        save(() => [])
      },
    }),
    [items, ready, save],
  )

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>
}

export function useCart(): CartApi {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('useCart needs a CartProvider')
  return cart
}

/** The cart link in the header, with how many things are in it. */
export function CartLink() {
  const { count, ready } = useCart()
  return (
    <a href="/cart" className="cart-link" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      <span>Cart</span>
      {ready && count > 0 ? <span className="cart-count">{count}</span> : null}
    </a>
  )
}

/** Empties the cart once, for the order confirmation page. */
export function ClearCart() {
  const { clear, ready } = useCart()
  const done = useRef(false)
  useEffect(() => {
    if (!ready || done.current) return
    done.current = true
    clear()
  }, [ready, clear])
  return null
}
