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
  return compareTotals(minorUnits(repair, currency), minorUnits(replacement, currency))
}

export function compareTotals(quote: number | null, price: number | null) {
  return quote === null || price === null ? null : { quote, price, difference: price - quote }
}

export const emptyRepair = { parts: '', labour: '', visit: '' }
export const emptyBreakdown = { ...emptyRepair, product: '', delivery: '', installation: '' }

// Each side has at most three bounded inputs, so the sum is a safe integer.
function total(values: string[], currency: Currency) {
  let sum = 0
  for (const value of values) {
    if (value === '') continue
    const amount = minorUnits(value, currency)
    if (amount === null) return null
    sum += amount
  }
  return sum
}

export function repairTotal(fields: typeof emptyRepair, currency: Currency) {
  const repair = [fields.parts, fields.labour, fields.visit]
  return repair.some(Boolean) ? total(repair, currency) : null
}

export function itemizedCosts(fields: typeof emptyBreakdown, currency: Currency) {
  const quote = repairTotal(fields, currency)
  const price = fields.product ? total([fields.product, fields.delivery, fields.installation], currency) : null
  return { quote, price, result: compareTotals(quote, price) }
}

export function minorUnits(value: string, currency: Currency) {
  if (value.length > 24 || !/^\d+(\.\d+)?$/.test(value)) return null
  const [whole, fraction = ''] = value.split('.')
  const digits = precision[currency]
  if (fraction.length > digits) return null
  const amount = Number(whole + fraction.padEnd(digits, '0'))
  return Number.isSafeInteger(amount) && amount <= 999_999_999_999 ? amount : null
}
