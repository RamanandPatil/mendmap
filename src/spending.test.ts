import { expect, it } from 'vitest'
import { emptyFields } from './items'
import { defaultSpendingFilters, householdSpending, repairFields } from './repairs'

const item = { ...emptyFields, id: 'a', name: 'Washer', archived: false, warranties: [] }
const items = [item, { ...item, id: 'b' }, { ...item, id: 'c' }, { ...item, id: 'd', archived: true }]
const repair = { ...repairFields, issue: 'Leak', eventDate: '2025-12-31', serviceDate: '2026-01-02' }
const repairs = [
  { ...repair, id: 'one', itemId: 'a', cost: '0' },
  { ...repair, id: 'two', itemId: 'a', eventDate: '2026-01-04', cost: '25.25' },
  { ...repair, id: 'three', itemId: 'b', currency: 'USD', cost: '100' },
  { ...repair, id: 'four', itemId: 'c' },
  { ...repair, id: 'five', itemId: 'd', cost: '40.05' },
]

it('groups by ID, counts missing costs, and uses event years even across service years', () => {
  const summary = householdSpending(items, repairs)
  expect(summary.totals).toEqual(new Map([['INR', 2525n], ['USD', 10000n]]))
  expect(summary.rows.map(row => [row.item.id, row.recorded, row.missing])).toEqual([
    ['a', 2, 0], ['b', 1, 0], ['c', 0, 1],
  ])
  const year = householdSpending(items, repairs, { ...defaultSpendingFilters, year: '2026' })
  expect(year.rows).toHaveLength(1)
  expect(year.recorded).toBe(1)
  expect(year.missing).toBe(0)
  expect(year.totals).toEqual(new Map([['INR', 2525n]]))
  expect(householdSpending(items, [])).toEqual({ rows: [], totals: new Map(), recorded: 0, missing: 0 })
})

it('ranks by one currency, placing zero above unknown amounts while retaining other currencies', () => {
  const filters = { year: '2025', archived: true, sort: 'INR' }
  const report = householdSpending(items, repairs, filters)
  expect(report.rows.map(row => row.item.id)).toEqual(['d', 'a', 'b', 'c'])
  expect(report.totals).toEqual(new Map([['INR', 4005n], ['USD', 10000n]]))
  expect(report.rows[1].totals.get('INR')).toBe(0n)
  expect(householdSpending(items, repairs, { ...filters, sort: 'USD' }).rows[0].item.id).toBe('b')
})
