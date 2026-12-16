import { formatMoney } from '../lib/money.ts'

export function Price({ amount, was, currency }: { amount: number; was?: number; currency: string }) {
  return (
    <p className="price">
      {was && was > amount ? (
        <>
          <span className="visually-hidden">Sale price </span>
          <span className="now">{formatMoney(amount, currency)}</span> <s className="was">{formatMoney(was, currency)}</s>
        </>
      ) : (
        formatMoney(amount, currency)
      )}
    </p>
  )
}
