import Link from './Link'
import { useState } from 'react'
import { compareCosts, currencies, emptyBreakdown, formatMoney, itemizedCosts, minorUnits, precision, type Currency } from './money'
import type { Item } from './items'

export default function Calculator({ item, back }: { item: Item; back: string }) {
  const [quote, setQuote] = useState('')
  const [price, setPrice] = useState('')
  const [currency, setCurrency] = useState<Currency>('INR')
  const [detailed, setDetailed] = useState(false)
  const [fees, setFees] = useState(emptyBreakdown)
  const breakdown = detailed ? itemizedCosts(fees, currency) : null
  const result = breakdown ? breakdown.result : compareCosts(quote, price, currency)
  const missingProduct = detailed && !fees.product && Boolean(fees.delivery || fees.installation)

  function amount(label: string, id: string, value: string, update: (next: string) => void) {
    const missing = id === 'product' && missingProduct
    const invalid = missing || (value !== '' && minorUnits(value, currency) === null)
    return <div className="cost-field"><label htmlFor={id}>{label}</label>
      <input id={id} inputMode="decimal" value={value} required={id === 'product'}
        onChange={event => update(event.target.value)} aria-invalid={invalid} aria-describedby={invalid ? id + '-error' : undefined} />
      {invalid && !missing && <small id={id + '-error'} className="error">Enter a nonnegative amount with up to {precision[currency]} decimal places, within 999,999,999,999 minor units.</small>}
    </div>
  }
  function fee(key: keyof typeof fees, label: string) {
    return amount(label, key, fees[key], value => setFees(previous => ({ ...previous, [key]: value })))
  }
  function subtotal(label: string, total: number | null) {
    return <p className="subtotal">{label} <strong>{total === null ? '—' : formatMoney(total, currency)}</strong></p>
  }
  return <>
    <Link className="back" href={back}>← {item.name}</Link>
    <h1 tabIndex={-1}>Repair versus replace</h1>
    <section className="sheet calculator"><h2>Compare upfront costs</h2>
      <p className="hint">{detailed
        ? 'Enter at least one repair cost and the product price. Leave unused fees blank. Enter 0 for a free option.'
        : 'Enter the total repair quote and the price of a replacement, including any fees you expect to pay.'}</p>
      <div className="fields"><label>Currency for both amounts<select value={currency}
        onChange={event => setCurrency(event.target.value as Currency)}>{currencies.map(code => <option key={code}>{code}</option>)}</select></label>
        <label className="cost-toggle"><input type="checkbox" checked={detailed}
          onChange={event => setDetailed(event.target.checked)} />Detailed cost breakdown</label>
      </div>
      {breakdown ? <>
        <p className="hint">Only the fields below count. Skip fees already included in another amount.</p>
        <div className="fields">
          <fieldset className="cost-group"><legend>Repair</legend>
            {fee('parts', 'Spare parts')}
            {fee('labour', 'Labour')}
            {fee('visit', 'Technician visit')}
            {subtotal('Repair total', breakdown.quote)}
          </fieldset>
          <fieldset className="cost-group"><legend>Replacement</legend>
            {fee('product', 'Product price (required)')}
            {fee('delivery', 'Delivery')}
            {fee('installation', 'Installation')}
            {subtotal('Replacement total', breakdown.price)}
          </fieldset>
        </div>
      </> : <div className="fields">{amount('Repair quote', 'quote', quote, setQuote)}{amount('Replacement price', 'price', price, setPrice)}</div>}
      <div className="cost-result" aria-live="polite">
        <h3>{detailed ? 'Replacement total − repair total' : 'Replacement price − repair quote'}</h3>
        {result ? <><p className="equation">{formatMoney(result.price, currency)} − {formatMoney(result.quote, currency)} = <strong>{formatMoney(result.difference, currency)}</strong></p>
          <p>{result.difference === 0 ? 'Both options have the same estimated upfront cost.' :
            (result.difference > 0 ? 'Repair' : 'Replacement') + ' has the lower estimated upfront cost by ' + formatMoney(Math.abs(result.difference), currency) + '.'}</p></> :
          missingProduct ? <p id="product-error">Enter the product price to include delivery or installation. Enter 0 if the product is free.</p> :
          <p>{detailed ? 'Complete both totals and correct any invalid amounts to see the difference.'
            : 'Enter two valid amounts to see the difference.'}</p>}
      </div><p className="hint">This estimate uses only the costs you enter. Lifespan, future faults, and future expenses are outside the calculation.</p>
    </section>
  </>
}
