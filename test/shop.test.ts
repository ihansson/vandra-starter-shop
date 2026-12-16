// The shop's own logic: pricing a cart, turning a Stripe session into an
// order, and the webhook's signature check. Run with `pnpm test`.
import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import Stripe from 'stripe'
import { POST as webhook } from '../src/app/api/stripe/webhook/route.ts'
import { CartError, type CatalogueProduct, parseCart, priceCart } from '../src/lib/checkout.ts'
import { formatMoney, shippingFor } from '../src/lib/money.ts'
import { checkoutSession, orderFromSession, orderIds } from '../src/lib/orders.ts'
import { stripeConfigured } from '../src/lib/stripe.ts'

const mug: CatalogueProduct = {
  _id: 'stoneware-mug',
  title: 'Stoneware Mug',
  slug: 'stoneware-mug',
  price: 3200,
  available: true,
  optionName: 'Glaze',
  options: [{ label: 'Oat', sku: 'MUG-OAT' }, { label: 'Moss' }, { label: 'Slate', available: false }],
  images: [{ url: '/media/mug.jpg' }],
}
const towel: CatalogueProduct = { _id: 'tea-towel', title: 'Tea Towel', slug: 'tea-towel', price: 1800 }
const runner: CatalogueProduct = { _id: 'table-runner', title: 'Runner', slug: 'table-runner', price: 6400, available: false }
const products = new Map([mug, towel, runner].map((p) => [p._id, p]))
const settings = { currency: 'usd', shipping: { rate: 800, freeOver: 12000 } }

describe('pricing a cart', () => {
  it('prices from the catalogue, not the browser', () => {
    const cart = priceCart(parseCart({ lines: [{ productId: 'stoneware-mug', option: 'Oat', quantity: 2, price: 1 }] }), products, settings)
    assert.equal(cart.subtotal, 6400)
    assert.equal(cart.shipping, 800)
    assert.equal(cart.total, 7200)
    assert.deepEqual(cart.lines[0], {
      productId: 'stoneware-mug',
      title: 'Stoneware Mug',
      option: 'Oat',
      sku: 'MUG-OAT',
      quantity: 2,
      unitPrice: 3200,
      image: '/media/mug.jpg',
    })
  })

  it('ships free at the threshold', () => {
    const cart = priceCart([{ productId: 'stoneware-mug', option: 'Moss', quantity: 4 }, { productId: 'tea-towel', quantity: 1 }], products, settings)
    assert.equal(cart.subtotal, 14600)
    assert.equal(cart.shipping, 0)
  })

  it('merges lines for the same product and option', () => {
    const cart = priceCart([{ productId: 'tea-towel', quantity: 1 }, { productId: 'tea-towel', quantity: 2 }], products, settings)
    assert.equal(cart.lines.length, 1)
    assert.equal(cart.lines[0]?.quantity, 3)
  })

  it('refuses what cannot be bought', () => {
    const refuses = (lines: unknown, message: RegExp) =>
      assert.throws(() => priceCart(parseCart({ lines }), products, settings), (e: unknown) => e instanceof CartError && message.test(e.message))
    refuses([{ productId: 'nope', quantity: 1 }], /no longer for sale/)
    refuses([{ productId: 'table-runner', quantity: 1 }], /sold out/)
    refuses([{ productId: 'stoneware-mug', option: 'Slate', quantity: 1 }], /Slate is sold out/)
    refuses([{ productId: 'stoneware-mug', quantity: 1 }], /Choose a glaze/)
    refuses([{ productId: 'tea-towel', option: 'Blue', quantity: 1 }], /no options/)
    refuses([{ productId: 'tea-towel', quantity: 0 }], /Quantities/)
    refuses([{ productId: 'tea-towel', quantity: 1.5 }], /Quantities/)
    refuses([], /empty/)
  })

  it('takes invisible preview markers off option names', () => {
    const marked = `Oat${String.fromCodePoint(0xe0001, 0xe0061, 0xe007f)}`
    assert.equal(parseCart({ lines: [{ productId: 'stoneware-mug', option: marked, quantity: 1 }] })[0]?.option, 'Oat')
  })
})

describe('money', () => {
  it('formats the smallest unit', () => {
    assert.equal(formatMoney(3200, 'usd'), '$32')
    assert.equal(formatMoney(3250, 'usd'), '$32.50')
    assert.equal(formatMoney(1800, 'gbp'), '£18')
  })
  it('charges nothing for an empty cart', () => assert.equal(shippingFor(0, { rate: 800 }), 0))
})

describe('Stripe Checkout', () => {
  it('sends prices as price_data with the product id in metadata', () => {
    const cart = priceCart([{ productId: 'stoneware-mug', option: 'Oat', quantity: 1 }], products, settings)
    const params = checkoutSession(cart, ['us', 'GB'], 'http://localhost:3000')
    const line = params.line_items?.[0]
    assert.equal(line?.price_data?.unit_amount, 3200)
    assert.equal(line?.price_data?.product_data?.name, 'Stoneware Mug (Oat)')
    assert.deepEqual(line?.price_data?.product_data?.metadata, { productId: 'stoneware-mug', option: 'Oat' })
    // Stripe cannot fetch a local image.
    assert.equal(line?.price_data?.product_data?.images, undefined)
    assert.deepEqual(params.shipping_address_collection?.allowed_countries, ['US', 'GB'])
    assert.equal(params.shipping_options?.[0]?.shipping_rate_data?.fixed_amount?.amount, 800)
    assert.equal(params.success_url, 'http://localhost:3000/checkout/success?session_id={CHECKOUT_SESSION_ID}')
  })

  it('turns a completed session into an order', () => {
    const session = {
      id: 'cs_test_a1B2c3',
      created: 1_800_000_000,
      amount_subtotal: 6400,
      amount_total: 7200,
      total_details: { amount_shipping: 800 },
      currency: 'usd',
      customer_details: { email: 'ada@example.com', name: 'Ada Lovelace', address: null },
      collected_information: {
        shipping_details: { name: 'Ada Lovelace', address: { line1: '1 Mill Lane', line2: null, city: 'London', postal_code: 'N1 1AA', state: null, country: 'GB' } },
      },
    } as unknown as Stripe.Checkout.Session
    const items = [
      { description: 'Stoneware Mug (Oat)', quantity: 2, amount_subtotal: 6400, price: { unit_amount: 3200, product: { name: 'Stoneware Mug (Oat)', metadata: { productId: 'stoneware-mug', option: 'Oat' } } } },
    ] as unknown as Stripe.LineItem[]
    const order = orderFromSession(session, items)
    assert.equal(order.number, orderIds('cs_test_a1B2c3').number)
    assert.match(order.number, /^NF-[0-9A-F]{6}$/)
    assert.equal(order.email, 'ada@example.com')
    assert.deepEqual(order.items, [{ _key: 'line1', product: { _ref: 'stoneware-mug' }, title: 'Stoneware Mug', option: 'Oat', quantity: 2, unitPrice: 3200 }])
    assert.deepEqual(order.address, { line1: '1 Mill Lane', city: 'London', postalCode: 'N1 1AA', country: 'GB' })
    assert.equal(order.shipping, 800)
    assert.equal(order.total, 7200)
    assert.equal(order.placedAt, new Date(1_800_000_000_000).toISOString())
  })

  it('gives the same session the same order id', () => {
    assert.deepEqual(orderIds('cs_test_x'), orderIds('cs_test_x'))
    assert.match(orderIds('cs_test_x').id, /^order-[0-9a-f]{24}$/)
  })
})

describe('the webhook', () => {
  const env = { ...process.env }
  afterEach(() => {
    process.env = { ...env }
  })

  it('counts the placeholder keys as not set up', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_replace_me'
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_replace_me'
    assert.equal(stripeConfigured(), false)
    const response = await webhook(new Request('http://shop/api/stripe/webhook', { method: 'POST', body: '{}' }))
    assert.equal(response.status, 503)
  })

  it('refuses a body whose signature does not match', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_51Example'
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret'
    const body = JSON.stringify({ id: 'evt_1', object: 'event', type: 'payment_intent.created', data: { object: {} } })
    const forged = new Stripe('sk_test_51Example').webhooks.generateTestHeaderString({ payload: body, secret: 'whsec_other' })
    const response = await webhook(new Request('http://shop/api/stripe/webhook', { method: 'POST', body, headers: { 'stripe-signature': forged } }))
    assert.equal(response.status, 400)
  })

  it('acknowledges a signed event it does not handle', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_51Example'
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret'
    const body = JSON.stringify({ id: 'evt_1', object: 'event', type: 'payment_intent.created', data: { object: {} } })
    const header = new Stripe('sk_test_51Example').webhooks.generateTestHeaderString({ payload: body, secret: 'whsec_test_secret' })
    const response = await webhook(new Request('http://shop/api/stripe/webhook', { method: 'POST', body, headers: { 'stripe-signature': header } }))
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { received: true })
  })
})

describe('who can read orders', async () => {
  const { default: config } = await import('../vandra.config.ts')
  const read = config.plugins.find((p) => p.name === 'private-orders')?.access?.read
  const actor = (id: string, claims: Record<string, unknown> = {}) => ({ id, kind: 'person' as const, claims })
  const can = (who: ReturnType<typeof actor>, type: string) => read?.(who, type, { perspective: 'published' })

  it('hides orders from visitors and preview links', () => {
    assert.equal(can(actor('anonymous'), 'order'), false)
    assert.equal(can(actor('preview:abc', { preview: 'abc' }), 'order'), false)
  })
  it('shows them to signed-in people and the shop itself', () => {
    assert.equal(can(actor('local'), 'order'), true)
    assert.equal(can({ ...actor('system:shop'), kind: 'system' } as never, 'order'), true)
  })
  it('leaves the catalogue public', () => assert.equal(can(actor('anonymous'), 'product'), true))
})
