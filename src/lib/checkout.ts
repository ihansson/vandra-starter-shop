import { stegaClean } from '@vandra/client'
import { shippingFor } from './money.ts'

/** One line of the cart as the browser sends it. Prices never come from the browser. */
export interface CartLine {
  productId: string
  option?: string
  quantity: number
}

/** What the checkout needs to know about a product, read from published content. */
export interface CatalogueProduct {
  _id: string
  title: string
  slug: string
  price: number
  available?: boolean
  images?: ReadonlyArray<{ url?: string }>
  optionName?: string
  options?: ReadonlyArray<{ label: string; sku?: string; available?: boolean }>
}

export interface PricedLine {
  productId: string
  title: string
  option?: string
  sku?: string
  quantity: number
  unitPrice: number
  image?: string
}

export interface PricedCart {
  lines: PricedLine[]
  subtotal: number
  shipping: number
  total: number
  currency: string
}

export class CartError extends Error {}

/** At most this many of one thing in one order, so a typo cannot order 1000 mugs. */
export const MAX_QUANTITY = 20

/** Reads the cart the browser sent, refusing anything that is not a list of lines. */
export function parseCart(body: unknown): CartLine[] {
  const lines = (body as { lines?: unknown } | null)?.lines
  if (!Array.isArray(lines) || lines.length === 0) throw new CartError('Your cart is empty.')
  if (lines.length > 50) throw new CartError('That is more lines than one order can hold.')
  return lines.map((line) => {
    const { productId, option, quantity } = (line ?? {}) as Record<string, unknown>
    if (typeof productId !== 'string' || !productId) throw new CartError('A line in the cart has no product.')
    if (!Number.isInteger(quantity) || (quantity as number) < 1 || (quantity as number) > MAX_QUANTITY)
      throw new CartError(`Quantities go from 1 to ${MAX_QUANTITY}.`)
    if (option !== undefined && typeof option !== 'string') throw new CartError('A line in the cart has a bad option.')
    return { productId, quantity: quantity as number, ...(option ? { option: stegaClean(option) } : {}) }
  })
}

/**
 * Prices the cart from the catalogue: published products at their published
 * prices, the option checked against the product's own list, and shipping
 * from Settings. Throws a CartError a shopper can read when something in the
 * cart can no longer be bought.
 */
export function priceCart(
  cart: CartLine[],
  products: ReadonlyMap<string, CatalogueProduct>,
  settings: { currency: string; shipping?: { rate: number; freeOver?: number } },
): PricedCart {
  const lines: PricedLine[] = []
  for (const line of cart) {
    const product = products.get(line.productId)
    if (!product) throw new CartError('Something in your cart is no longer for sale. Remove it and try again.')
    if (product.available === false) throw new CartError(`${product.title} is sold out.`)
    let option: { label: string; sku?: string } | undefined
    if (product.options?.length) {
      const found = product.options.find((o) => o.label === line.option)
      if (!found) throw new CartError(`Choose a ${(product.optionName ?? 'option').toLowerCase()} for ${product.title}.`)
      if (found.available === false) throw new CartError(`${product.title} in ${found.label} is sold out.`)
      option = found
    } else if (line.option) {
      throw new CartError(`${product.title} has no options to choose from.`)
    }
    const same = lines.find((l) => l.productId === product._id && l.option === option?.label)
    if (same) {
      same.quantity = Math.min(MAX_QUANTITY, same.quantity + line.quantity)
      continue
    }
    lines.push({
      productId: product._id,
      title: product.title,
      quantity: line.quantity,
      unitPrice: product.price,
      ...(option ? { option: option.label } : {}),
      ...(option?.sku ? { sku: option.sku } : {}),
      ...(product.images?.[0]?.url ? { image: product.images[0].url } : {}),
    })
  }
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0)
  const shipping = shippingFor(subtotal, settings.shipping)
  return { lines, subtotal, shipping, total: subtotal + shipping, currency: settings.currency }
}
