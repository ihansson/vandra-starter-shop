/**
 * Prices are stored in the currency's smallest unit, as Stripe takes them:
 * 3200 is 32.00. Every currency the schema offers has two decimals.
 */
export function formatMoney(amount: number, currency: string, locale = 'en-US'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
  }).format(amount / 100)
}

/** Shipping for a cart: the flat rate, or nothing at or above the free-shipping threshold. */
export function shippingFor(subtotal: number, shipping: { rate: number; freeOver?: number } | undefined): number {
  if (!shipping || subtotal === 0) return 0
  if (shipping.freeOver !== undefined && subtotal >= shipping.freeOver) return 0
  return shipping.rate
}
