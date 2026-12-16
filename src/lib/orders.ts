import { createHash } from 'node:crypto'
import { createClient } from '@vandra/client'
import type Stripe from 'stripe'
import config from '../../vandra.config.ts'
import type { CatalogueProduct, PricedCart } from './checkout.ts'

/**
 * The shop's server code reads and writes through two clients of its own.
 * `published` reads published content only, as a visitor would, so a draft
 * price can never be charged. `shop` writes orders: it acts as a system
 * actor, which the default access rules let write, and which the
 * private-orders plugin in vandra.config.ts lets read orders.
 */
const published = createClient({ config })
const shop = createClient({ config, actor: { id: 'system:shop', kind: 'system', name: 'Shop', claims: {} } })

/** Order numbers start with this. Change it to your shop's initials. */
export const ORDER_PREFIX = 'NF'

// ------------------------------------------------------------------ reading the catalogue

export async function loadCatalogue(productIds: string[]) {
  const [settings, products] = await Promise.all([
    published.singleton('settings').select({ currency: true, shipping: { rate: true, freeOver: true, countries: true } }),
    published
      .from('product')
      .select({
        _id: true,
        title: true,
        slug: true,
        price: true,
        available: true,
        images: true,
        optionName: true,
        options: { label: true, sku: true, available: true },
      })
      .where({ _id: { in: [...new Set(productIds)] } }),
  ])
  if (!settings) throw new Error('The shop has no published Settings yet. Publish them in the Studio.')
  return { settings, products: new Map(products.map((p) => [p._id, p as CatalogueProduct])) }
}

// ------------------------------------------------------------------ Stripe Checkout

/**
 * The Checkout Session for a priced cart. Prices go in as `price_data`, so
 * nothing has to be set up in the Stripe dashboard first: the catalogue in
 * Vandra is the only list of products and prices. Each line carries the
 * product's id and option in its metadata, for the webhook.
 */
export function checkoutSession(
  cart: PricedCart,
  countries: readonly string[] | undefined,
  origin: string,
): Stripe.Checkout.SessionCreateParams {
  const allowed = (countries?.length ? countries : ['US']).map((c) => c.toUpperCase())
  return {
    mode: 'payment',
    line_items: cart.lines.map((line) => ({
      quantity: line.quantity,
      price_data: {
        currency: cart.currency,
        unit_amount: line.unitPrice,
        product_data: {
          name: line.option ? `${line.title} (${line.option})` : line.title,
          // Stripe fetches images itself, so only public https addresses work.
          ...(line.image?.startsWith('https://') ? { images: [line.image] } : {}),
          metadata: { productId: line.productId, ...(line.option ? { option: line.option } : {}) },
        },
      },
    })),
    shipping_address_collection: {
      allowed_countries: allowed as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[],
    },
    shipping_options: [
      {
        shipping_rate_data: {
          type: 'fixed_amount',
          display_name: cart.shipping === 0 ? 'Free shipping' : 'Standard shipping',
          fixed_amount: { amount: cart.shipping, currency: cart.currency },
        },
      },
    ],
    success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/cart`,
  }
}

// ------------------------------------------------------------------ orders

export type OrderInput = {
  number: string
  status: 'paid' | 'fulfilled' | 'cancelled' | 'refunded'
  source: 'stripe' | 'demo'
  email: string
  name?: string
  items: Array<{ _key: string; product?: { _ref: string }; title: string; option?: string; quantity: number; unitPrice: number }>
  subtotal: number
  shipping: number
  total: number
  currency: string
  address?: { line1?: string; line2?: string; city?: string; postalCode?: string; state?: string; country?: string }
  placedAt: string
  stripeSession?: string
}

/**
 * An order's id and number come from the Checkout Session's id, so the same
 * payment always makes the same order: Stripe may send a webhook twice, and
 * the second one finds the order already there.
 */
export function orderIds(seed: string) {
  const hash = createHash('sha256').update(seed).digest('hex')
  return { id: `order-${hash.slice(0, 24)}`, number: `${ORDER_PREFIX}-${hash.slice(0, 6).toUpperCase()}` }
}

const clean = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined && v !== null && v !== '')) as T

/** The order for a completed Checkout Session and its line items (listed with `data.price.product` expanded). */
export function orderFromSession(session: Stripe.Checkout.Session, lineItems: Stripe.LineItem[]): OrderInput {
  const address = session.collected_information?.shipping_details?.address ?? session.customer_details?.address
  const items = lineItems.map((item, i) => {
    const product = item.price?.product
    const meta = product && typeof product === 'object' && !('deleted' in product && product.deleted) ? product.metadata : {}
    const name = product && typeof product === 'object' && 'name' in product ? product.name : item.description
    return clean({
      _key: `line${i + 1}`,
      product: meta?.productId ? { _ref: meta.productId } : undefined,
      title: (name ?? 'Item').replace(/ \([^)]*\)$/, ''),
      option: meta?.option,
      quantity: item.quantity ?? 1,
      unitPrice: item.price?.unit_amount ?? Math.round(item.amount_subtotal / (item.quantity ?? 1)),
    })
  })
  return clean({
    number: orderIds(session.id).number,
    status: 'paid',
    source: 'stripe',
    email: session.customer_details?.email ?? session.customer_email ?? 'unknown',
    name: session.collected_information?.shipping_details?.name ?? session.customer_details?.name ?? undefined,
    items,
    subtotal: session.amount_subtotal ?? 0,
    shipping: session.total_details?.amount_shipping ?? 0,
    total: session.amount_total ?? 0,
    currency: session.currency ?? 'usd',
    address: address
      ? clean({
          line1: address.line1 ?? undefined,
          line2: address.line2 ?? undefined,
          city: address.city ?? undefined,
          postalCode: address.postal_code ?? undefined,
          state: address.state ?? undefined,
          country: address.country ?? undefined,
        })
      : undefined,
    placedAt: new Date((session.created ?? Date.now() / 1000) * 1000).toISOString(),
    stripeSession: session.id,
  }) as OrderInput
}

/** The order the demo checkout writes, straight from the priced cart. No money changes hands. */
export function demoOrder(cart: PricedCart, email: string, seed: string, now = new Date()): OrderInput {
  return {
    number: orderIds(seed).number,
    status: 'paid',
    source: 'demo',
    email,
    name: 'Demo customer',
    items: cart.lines.map((line, i) =>
      clean({
        _key: `line${i + 1}`,
        product: { _ref: line.productId },
        title: line.title,
        option: line.option,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
      }),
    ),
    subtotal: cart.subtotal,
    shipping: cart.shipping,
    total: cart.total,
    currency: cart.currency,
    address: { line1: '1 Demo Street', city: 'Springfield', postalCode: '12345', country: 'US' },
    placedAt: now.toISOString(),
  }
}

/**
 * Saves an order and publishes it, so it shows in the Studio's order list.
 * Saving the same order twice is fine: the second time finds it there.
 */
export async function saveOrder(id: string, order: OrderInput): Promise<{ id: string; created: boolean }> {
  let created = true
  try {
    await shop.call('documents.create', { type: 'order', id, document: order })
  } catch (error) {
    if ((error as { code?: string }).code !== 'already_exists') throw error
    created = false
  }
  try {
    await shop.call('documents.publish', { documents: [{ id }] })
  } catch (error) {
    // Already published by an earlier delivery of the same webhook.
    if (created) throw error
  }
  return { id, created }
}

/** An order, for the confirmation page. */
export function getOrder(id: string) {
  return shop
    .from('order')
    .select({ number: true, email: true, items: { title: true, option: true, quantity: true, unitPrice: true }, subtotal: true, shipping: true, total: true, currency: true, source: true })
    .where({ _id: id })
    .first()
}
