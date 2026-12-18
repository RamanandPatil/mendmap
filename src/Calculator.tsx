import Link from './Link'
import { useEffect, useRef, useState } from 'react'
import { compareCosts, compareTotals, currencies, emptyBreakdown, emptyRepair, formatMoney, itemizedCosts, minorUnits, precision, repairTotal, type Currency } from './money'
import type { Item } from './items'

export default function Calculator({ item, back }: { item: Item; back: string }) {
  const [quote, setQuote] = useState('')
  const [price, setPrice] = useState('')
  const [currency, setCurrency] = useState<Currency>('INR')
  const [detailed, setDetailed] = useState(false)
  const [fees, setFees] = useState(emptyBreakdown)
  const [multiple, setMultiple] = useState(false)
  const [quoteB, setQuoteB] = useState('')
  const [feesB, setFeesB] = useState(emptyRepair)
  const firstB = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (multiple) firstB.current?.focus()
  }, [multiple])
  const breakdown = detailed ? itemizedCosts(fees, currency) : null
  const result = breakdown ? breakdown.result : compareCosts(quote, price, currency)
  const totalB = detailed ? repairTotal(feesB, currency) : minorUnits(quoteB, currency)
  const resultB = compareTotals(totalB, breakdown ? breakdown.price : minorUnits(price, currency))
  const repairs = compareTotals(totalB, breakdown ? breakdown.quote : minorUnits(quote, currency))
  const hasReplacementFees = Boolean(fees.delivery || fees.installation)
  const productRequired = !multiple || hasReplacementFees
  const missingProduct = detailed && !fees.product && hasReplacementFees

  function amount(label: string, id: string, value: string, update: (next: string) => void) {
    const missing = id === 'product' && missingProduct
    const invalid = missing || (value !== '' && minorUnits(value, currency) === null)
    return <div className="cost-field"><label htmlFor={id}>{label}</label>
      <input id={id} ref={id === 'quote-b' || id === 'parts-b' ? firstB : undefined}
        inputMode="decimal" value={value} required={id === 'product' && productRequired}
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
  function repairGroup(second: boolean, total: number | null) {
    const name = second ? 'Quote B' : multiple ? 'Quote A' : 'Repair'
    function charge(key: keyof typeof emptyRepair, label: string) {
      if (!multiple) return fee(key, label)
      const title = name + ' · ' + label
      return second ? amount(title, key + '-b', feesB[key], value => setFeesB(previous => ({ ...previous, [key]: value })))
        : fee(key, title)
    }
    return <fieldset className="cost-group"><legend>{name}</legend>
      {charge('parts', 'Spare parts')}
      {charge('labour', 'Labour')}
      {charge('visit', 'Technician visit')}
      {subtotal(name + ' total', total)}
    </fieldset>
  }
  function comparison(pair: typeof result, left: string, right: string) {
    if (!pair) return null
    const { price, quote, difference } = pair
    return <div>
      {multiple && <h4>{left} − {right}</h4>}
      <p className="equation">{formatMoney(price, currency)} − {formatMoney(quote, currency)} = <strong>{formatMoney(difference, currency)}</strong></p>
      <p>{difference === 0 ? 'Both options have the same estimated upfront cost.' :
        (difference > 0 ? right : left) + ' has the lower estimated upfront cost by ' + formatMoney(Math.abs(difference), currency) + '.'}</p>
    </div>
  }
  return <>
    <Link className="back" href={back}>← {item.name}</Link>
    <h1 tabIndex={-1}>Repair versus replace</h1>
    <section className="sheet calculator"><h2>Compare upfront costs</h2>
      <p className="hint">{multiple
        ? 'Compare two repair quotes in one currency. Add a replacement price to compare it with each quote. Enter 0 for a free option.'
        : detailed
        ? 'Enter at least one repair cost and the product price. Leave unused fees blank. Enter 0 for a free option.'
        : 'Enter the total repair quote and the price of a replacement, including any fees you expect to pay.'}</p>
      <div className="fields"><label>{multiple ? 'Currency for all amounts' : 'Currency for both amounts'}<select value={currency}
        onChange={event => setCurrency(event.target.value as Currency)}>{currencies.map(code => <option key={code}>{code}</option>)}</select></label>
        <label className="cost-toggle"><input type="checkbox" checked={detailed}
          onChange={event => setDetailed(event.target.checked)} />Detailed cost breakdown</label>
      </div>
      <button type="button" className="secondary quote-toggle" onClick={event => {
        if (multiple) {
          setQuoteB('')
          setFeesB(emptyRepair)
          event.currentTarget.focus()
        }
        setMultiple(!multiple)
      }}>{multiple ? 'Remove Quote B' : '+ Add another repair quote'}</button>
      {breakdown ? <>
        <p className="hint">Only the fields below count. Skip fees already included in another amount.</p>
        <div className={multiple ? 'fields quote-fields' : 'fields'}>
          {repairGroup(false, breakdown.quote)}
          {multiple && repairGroup(true, totalB)}
          <fieldset className="cost-group"><legend>Replacement</legend>
            {fee('product', productRequired ? 'Product price (required)' : 'Product price')}
            {fee('delivery', 'Delivery')}
            {fee('installation', 'Installation')}
            {subtotal('Replacement total', breakdown.price)}
          </fieldset>
        </div>
      </> : <div className={multiple ? 'fields quote-fields' : 'fields'}>
        {amount(multiple ? 'Repair quote A' : 'Repair quote', 'quote', quote, setQuote)}
        {multiple && amount('Repair quote B', 'quote-b', quoteB, setQuoteB)}
        {amount('Replacement price', 'price', price, setPrice)}
      </div>}
      <div className="cost-result" aria-live="polite">
        <h3>{multiple ? 'Estimated upfront differences' : detailed ? 'Replacement total − repair total' : 'Replacement price − repair quote'}</h3>
        {multiple && comparison(repairs, 'Quote A', 'Quote B')}
        {comparison(result, 'Replacement', multiple ? 'Quote A' : 'Repair')}
        {multiple && comparison(resultB, 'Replacement', 'Quote B')}
        {missingProduct && <p id="product-error">Enter the product price to include delivery or installation. Enter 0 if the product is free.</p>}
        {multiple && !repairs && <p>{detailed ? 'Enter at least one valid charge per quote and correct any invalid charges to compare repairs.' : 'Enter two valid repair quotes to compare repairs.'}</p>}
        {!multiple && !result && !missingProduct && <p>{detailed ? 'Complete both totals and correct any invalid amounts to see the difference.'
          : 'Enter two valid amounts to see the difference.'}</p>}
      </div><p className="hint">This estimate uses only the costs you enter. Lifespan, future faults, and future expenses are outside the calculation.</p>
    </section>
  </>
}
