export const precision = { INR: 2, USD: 2, EUR: 2, GBP: 2, JPY: 0, KWD: 3 } as const
export type Currency = keyof typeof precision
export const currencies = Object.keys(precision) as Currency[]

export function formatMoney(amount: number | bigint, currency: Currency) {
  // Keep large totals exact when shifting minor units to the currency's decimal scale.
  const value = typeof amount === 'bigint'
    ? (amount + 'e-' + precision[currency]) as Intl.StringNumericLiteral
    : amount / 10 ** precision[currency]
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, currencyDisplay: 'code' })
    .format(value)
}

export function compareCosts(repair: string, replacement: string, currency: Currency) {
  const quote = minorUnits(repair, currency)
  const price = minorUnits(replacement, currency)
  return quote === null || price === null ? null : { quote, price, difference: price - quote }
}

export function minorUnits(value: string, currency: Currency) {
  if (value.length > 24 || !/^\d+(\.\d+)?$/.test(value)) return null
  const [whole, fraction = ''] = value.split('.')
  const digits = precision[currency]
  if (fraction.length > digits) return null
  const amount = Number(whole + fraction.padEnd(digits, '0'))
  return Number.isSafeInteger(amount) && amount <= 999_999_999_999 ? amount : null
}
