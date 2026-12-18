// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { emptyFields, localDay } from './items'
import { readCollection, saveItem, saveRepair } from './repository'
import { repairFields, repairSpending } from './repairs'
import { formatMoney } from './money'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

it('counts free repairs, skips blanks and keeps currencies at their own precision', () => {
  expect(repairSpending([])).toEqual({ totals: new Map(), recorded: 0, missing: 0 })
  const result = repairSpending([
    { currency: 'USD', cost: '0.10' }, { currency: 'USD', cost: '0.20' },
    { currency: 'KWD', cost: '1.009' }, { currency: 'KWD', cost: '0.001' },
    { currency: 'JPY', cost: '0' }, { currency: 'INR', cost: '' },
  ])
  expect(result).toEqual({ recorded: 5, missing: 1, totals: new Map([['USD', 30n], ['KWD', 1010n], ['JPY', 0n]]) })
  expect(formatMoney(1010n, 'KWD')).toMatch(/KWD\s1\.010/)
  expect(formatMoney(0n, 'JPY')).toMatch(/JPY\s0$/)
})

it('preserves the final cent even at the household repair limit', () => {
  const entries = Array(9999).fill({ currency: 'USD', cost: '9999999999.99' })
  const { totals } = repairSpending([...entries, { currency: 'USD', cost: '0.02' }])
  expect(totals.get('USD')).toBe(9998999999990003n)
  expect(formatMoney(totals.get('USD')!, 'USD').replace(/\D/g, '')).toBe('9998999999990003')
})

it('keeps legacy warranty text and independently editable component terms without deriving expiry', async () => {
  localStorage.setItem('mendmap.item.washer', JSON.stringify({ version: 1,
    fields: { name: 'Fictional washer', model: '007', terms: '10 years' } }))
  history.replaceState(null, '', '/#edit/washer')
  const user = userEvent.setup()
  const view = render(<App />)
  await user.click(screen.getByText('More details'))
  await user.type(screen.getByLabelText('Applies to 1'), 'Motor only')
  await user.click(screen.getByRole('button', { name: 'Add warranty row' }))
  await user.type(screen.getByLabelText('Applies to 2'), 'All other parts')
  await user.type(screen.getByLabelText('Warranty term 2'), '1 year')
  await user.click(screen.getByRole('button', { name: 'Save item' }))
  await screen.findByText('Motor only')
  view.unmount()
  render(<App />)
  expect(screen.getByText('Unknown')).toBeTruthy()
  expect(screen.getByText('1 year').closest('li')?.textContent).toContain('All other parts')
  expect(screen.getByText('10 years').closest('li')?.textContent).toContain('Motor only')
  expect(readCollection().items[0].model).toBe('007')
})

it('adds a repair and updates an earlier event while preserving the other entry after reload', async () => {
  const id = await saveItem({ ...emptyFields, name: 'Fictional washer' })
  const other = await saveItem({ ...emptyFields, name: 'Fictional oven' })
  await saveRepair(other, { ...repairFields, issue: 'Handle', eventDate: '2020-01-01', cost: '500' })
  await saveRepair(id, { ...repairFields, issue: 'Initial fault', eventDate: '2020-01-01', ticket: '001-A' })
  history.replaceState(null, '', '/#item/' + id)
  const user = userEvent.setup()
  const view = render(<App />)
  const spending = () => screen.getByRole('region', { name: 'Repair spending' }).textContent
  const missing = () => screen.getByText('Missing a cost').nextElementSibling?.textContent
  expect(spending()).toContain('No costs recorded')
  await user.click(screen.getByRole('button', { name: 'Log repair' }))
  expect((screen.getByLabelText('Event date (required)') as HTMLInputElement).value).toBe(localDay())
  await user.type(screen.getByLabelText('Issue or event (required)'), 'Second fault')
  await user.click(screen.getByRole('button', { name: 'Save repair' }))
  await screen.findByRole('heading', { name: 'Second fault' })
  const [unrelated, earlier, later] = readCollection().repairs
  expect(missing()).toBe('2')
  await user.click(screen.getByRole('button', { name: 'Edit repair: Initial fault' }))
  await user.type(screen.getByLabelText('Outcome'), 'Pump replaced')
  await user.type(screen.getByLabelText('Actual cost'), '80')
  await user.click(screen.getByRole('button', { name: 'Save repair' }))
  await screen.findByText('Pump replaced')
  expect(spending()).toMatch(/INR\s80\.00/)
  expect(missing()).toBe('1')
  view.unmount()
  render(<App />)
  expect(screen.getByText('INR 80')).toBeTruthy()
  expect(screen.getAllByRole('button', { name: /Edit repair:/ }).map(el => el.getAttribute('aria-label')))
    .toEqual(['Edit repair: Second fault', 'Edit repair: Initial fault'])
  expect(readCollection().repairs).toEqual([unrelated, { ...earlier, outcome: 'Pump replaced', cost: '80' }, later])
})
