import Stripe from 'stripe'

/**
 * Stripe is set up when STRIPE_SECRET_KEY holds a real key. The placeholders
 * in .env.example (sk_test_replace_me) count as not set up, and so does no
 * key at all: the shop then runs its demo checkout instead (see checkout.ts).
 */
export function stripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY ?? ''
  return /^(sk|rk)_(test|live)_/.test(key) && !key.includes('replace_me')
}

/** True when the key is a live one, so the cart can say real cards are charged. */
export const stripeLive = () => (process.env.STRIPE_SECRET_KEY ?? '').includes('_live_')

let client: Stripe | undefined

export function getStripe(): Stripe {
  if (!stripeConfigured()) throw new Error('Stripe is not set up: put your test secret key in STRIPE_SECRET_KEY.')
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY as string, { appInfo: { name: 'vandra-starter-shop' } })
  return client
}

/** The webhook signing secret, or undefined while it is a placeholder. */
export function webhookSecret(): string | undefined {
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? ''
  return secret.startsWith('whsec_') && !secret.includes('replace_me') ? secret : undefined
}

/** The shop's own address, for Checkout's return links. */
export function shopUrl(request: Request): string {
  return (process.env.SHOP_URL ?? new URL(request.url).origin).replace(/\/$/, '')
}

/**
 * The demo checkout writes an order without taking payment, so it is off in
 * production unless SHOP_DEMO_CHECKOUT=on says otherwise: a deployed shop
 * with no Stripe keys answers 503 instead of taking free orders.
 */
export function demoAllowed(): boolean {
  return process.env.NODE_ENV !== 'production' || process.env.SHOP_DEMO_CHECKOUT === 'on'
}
