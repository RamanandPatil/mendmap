import Link from './Link'
import { useState } from 'react'
import { compareCosts, currencies, formatMoney, minorUnits, precision, type Currency } from './money'
import type { Item } from './items'

export default function Calculator({ item, back }: { item: Item; back: string }) {
  const [quote, setQuote] = useState('')
  const [price, setPrice] = useState('')
  const [currency, setCurrency] = useState<Currency>('INR')
  const result = compareCosts(quote, price, currency)

  function amount(label: string, id: string, value: string, update: (next: string) => void) {
    const invalid = value !== '' && minorUnits(value, currency) === null
    return <label htmlFor={id}>{label}<input id={id} inputMode="decimal" value={value}
      onChange={event => update(event.target.value)} aria-invalid={invalid} aria-describedby={invalid ? id + '-error' : undefined} />
      {invalid && <small id={id + '-error'} className="error">Enter a nonnegative amount with up to {precision[currency]} decimal places, within 999,999,999,999 minor units.</small>}
    </label>
  }
  return <>
    <Link className="back" href={back}>← {item.name}</Link>
    <h1 tabIndex={-1}>Repair versus replace</h1>
    <section className="sheet calculator"><h2>Compare upfront costs</h2>
      <p className="hint">Enter the total repair quote and the price of a replacement, including any fees you expect to pay.</p>
      <div className="fields"><label>Currency for both amounts<select value={currency}
        onChange={event => setCurrency(event.target.value as Currency)}>{currencies.map(code => <option key={code}>{code}</option>)}</select></label></div>
      <div className="fields">{amount('Repair quote', 'quote', quote, setQuote)}{amount('Replacement price', 'price', price, setPrice)}</div>
      <div className="cost-result" aria-live="polite">
        <h3>Replacement price − repair quote</h3>
        {result ? <><p className="equation">{formatMoney(result.price, currency)} − {formatMoney(result.quote, currency)} = <strong>{formatMoney(result.difference, currency)}</strong></p>
          <p>{result.difference === 0 ? 'Both options have the same estimated upfront cost.' :
            (result.difference > 0 ? 'Repair' : 'Replacement') + ' has the lower estimated upfront cost by ' + formatMoney(Math.abs(result.difference), currency) + '.'}</p></> :
          <p>Enter two valid amounts to see the difference.</p>}
      </div><p className="hint">This estimate uses only the costs you enter. Lifespan, future faults, and future expenses are outside the calculation.</p>
    </section>
  </>
}
