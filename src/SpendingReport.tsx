import type { Item } from './items'
import Link from './Link'
import { currencies, formatMoney, type Currency } from './money'
import { householdSpending, type defaultSpendingFilters, type Repair } from './repairs'

type Household = { items: Item[]; repairs: Repair[] }
type Filters = typeof defaultSpendingFilters
type Report = ReturnType<typeof householdSpending>

function Amounts({ totals }: { totals: Map<Currency, bigint> }) {
  if (!totals.size) return <>No costs recorded</>
  return Array.from(totals, ([code, amount]) => <span key={code}>{formatMoney(amount, code)}</span>)
}

function Summary({ report }: { report: Report }) {
  return <dl>
    <div><dt>Recorded spending</dt><dd><Amounts totals={report.totals} /></dd></div>
    <div><dt>Repairs</dt><dd>{report.recorded + report.missing}</dd></div>
    <div><dt>Items repaired</dt><dd>{report.rows.length}</dd></div>
    <div><dt>Missing a cost</dt><dd>{report.missing}</dd></div>
  </dl>
}

export function SpendingOverview({ items, repairs }: Household) {
  return <section className="sheet spending" aria-labelledby="household-spending">
    <div className="section-head">
      <h2 id="household-spending">Household spending</h2>
      <Link href="#spending">View spending report</Link>
    </div>
    <p className="hint">Active items · All years</p>
    <Summary report={householdSpending(items, repairs)} />
  </section>
}

export function SpendingReport({ items, repairs, filters, change }: Household & {
  filters: Filters; change: (next: Filters) => void
}) {
  // A sibling edit can remove the last matching repair. Keep the selected scope explicit.
  const { year, sort } = filters
  const years = new Set(repairs.map(repair => repair.eventDate.slice(0, 4)))
  if (year) years.add(year)
  const codes = currencies.filter(code => code === sort || repairs.some(repair => repair.currency === code && repair.cost))
  const report = householdSpending(items, repairs, filters)
  return <>
    <Link className="back" href="#home">← Dashboard</Link>
    <h1 tabIndex={-1}>Household spending</h1>
    <p className="hint">Actual repair costs by event date. Each currency has its own total.</p>
    <div className="report-controls">
      <label>Event year<select value={year} onChange={e => change({ ...filters, year: e.target.value })}>
        <option value="">All years</option>
        {Array.from(years).sort().reverse().map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label>Sort items by<select value={sort} onChange={e => change({ ...filters, sort: e.target.value })}>
        <option value="">Item name</option>
        {codes.map(code => <option key={code} value={code}>Highest spending ({code})</option>)}
      </select></label>
      <label><input type="checkbox" checked={filters.archived}
        onChange={e => change({ ...filters, archived: e.target.checked })} />Include archived items</label>
    </div>
    <section className="sheet spending" aria-labelledby="report-summary" aria-live="polite" aria-atomic="true">
      <h2 id="report-summary">Summary</h2>
      <Summary report={report} />
    </section>
    <section className="sheet breakdown" aria-labelledby="by-item">
      <h2 id="by-item">Spending by item</h2>
      {report.rows.length ? <ul>{report.rows.map(({ item, recorded, missing, totals }) => {
        const count = recorded + missing
        return <li key={item.id}>
          <div>
            <Link href={'#item/' + item.id + '/spending'}>{item.name}</Link>
            {item.archived && <span className="status unknown">Archived</span>}
            <p>{count} {count === 1 ? 'repair' : 'repairs'}{missing > 0 && ' · ' + missing + ' missing a cost'}</p>
          </div>
          <strong><Amounts totals={totals} /></strong>
        </li>
      })}</ul> : <p className="hint">{repairs.length
        ? 'No repairs match this selection. Try another year or include archived items.'
        : 'No repairs logged yet. Open an item and choose Log repair to get started.'}</p>}
    </section>
  </>
}
