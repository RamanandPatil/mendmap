// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { compareCosts, currencies, emptyBreakdown, itemizedCosts, minorUnits } from './money'
import { emptyFields } from './items'
import { saveItem, readCollection } from './repository'
import App from './App'

afterEach(() => { cleanup(); localStorage.clear() })

it('subtracts exact minor units at each supported precision and accepts zero', () => {
  expect(compareCosts('80', '300', 'USD')?.difference).toBe(22000)
  expect(compareCosts('0', '0', 'JPY')?.difference).toBe(0)
  expect(compareCosts('0.30', '0.10', 'GBP')?.difference).toBe(-20)
  expect(compareCosts('1.009', '1.010', 'KWD')?.difference).toBe(1)
  expect(minorUnits('1.1', 'JPY')).toBeNull()
  for (const input of ['', ' ', '-1', '1.001', '1e3', 'NaN', 'Infinity', '10000000000000']) {
    expect(compareCosts(input, '0', 'INR')).toBeNull()
    expect(compareCosts('0', input, 'INR')).toBeNull()
  }
})

it.each(currencies)('adds every component once at %s precision', currency => {
  const fees = { parts: '3500', labour: '800', visit: '300', product: '18000', delivery: '500', installation: '1000' }
  expect(itemizedCosts(fees, currency).result).toEqual(compareCosts('4600', '19500', currency))
})

it('preserves a one-unit difference near the maximum itemized totals', () => {
  const max = '999999999.999'
  const fields = { parts: max, labour: max, visit: max, product: max, delivery: max, installation: '999999999.998' }
  expect(itemizedCosts(fields, 'KWD').result).toEqual({
    quote: 2_999_999_999_997, price: 2_999_999_999_996, difference: -1,
  })
})

it('distinguishes missing costs from zero and keeps the other subtotal when one side is invalid', () => {
  expect(itemizedCosts(emptyBreakdown, 'INR')).toEqual({ quote: null, price: null, result: null })
  expect(itemizedCosts({ ...emptyBreakdown, visit: '0', delivery: '25' }, 'USD'))
    .toEqual({ quote: 0, price: null, result: null })
  expect(itemizedCosts({ ...emptyBreakdown, product: '0', labour: '0' }, 'JPY').result?.difference).toBe(0)
  const fields = { ...emptyBreakdown, parts: '0.1', labour: '0.2', product: '0.299' }
  expect(itemizedCosts(fields, 'KWD').result?.difference).toBe(-1)
  expect(itemizedCosts(fields, 'GBP')).toEqual({ quote: 30, price: null, result: null })
  for (const visit of ['-1', ' ', '1.1', '1e3', '1000000000000']) {
    expect(itemizedCosts({ ...emptyBreakdown, parts: '12', visit, product: '90' }, 'JPY'))
      .toEqual({ quote: null, price: 90, result: null })
  }
})

it('keeps estimates separate between modes and rechecks fees when the currency changes', async () => {
  const id = await saveItem({ ...emptyFields, name: 'Sample washer' })
  history.replaceState(null, '', '/#compare/' + id)
  const user = userEvent.setup()
  render(<App />)
  await user.type(screen.getByLabelText('Repair quote'), '50')
  await user.type(screen.getByLabelText('Replacement price'), '30')
  const toggle = screen.getByLabelText('Detailed cost breakdown')
  await user.click(toggle)
  expect(screen.queryByText(/lower estimated/)).toBeNull()
  await user.type(screen.getByLabelText('Labour'), '12.50')
  await user.type(screen.getByLabelText(/Product price/), '25')
  expect(screen.getByText(/Repair has the lower estimated upfront cost by INR\s12.50/)).toBeTruthy()
  await user.selectOptions(screen.getByLabelText('Currency for both amounts'), 'JPY')
  expect(screen.getByLabelText('Labour').getAttribute('aria-invalid')).toBe('true')
  expect(screen.queryByText(/lower estimated/)).toBeNull()
  await user.click(toggle)
  expect(screen.getByText(/Replacement has the lower estimated upfront cost by JPY\s20/)).toBeTruthy()
  await user.click(toggle)
  expect((screen.getByLabelText('Labour') as HTMLInputElement).value).toBe('12.50')
  await user.clear(screen.getByLabelText('Labour'))
  await user.type(screen.getByLabelText('Technician visit'), '25')
  expect(screen.getByText(/Both options have the same/)).toBeTruthy()
})

it('compares each valid pair independently and clears both Quote B drafts on removal', async () => {
  const id = await saveItem({ ...emptyFields, name: 'Sample washer' })
  history.replaceState(null, '', '/#compare/' + id)
  const user = userEvent.setup()
  render(<App />)
  await user.type(screen.getByLabelText('Repair quote'), '0')
  await user.type(screen.getByLabelText('Replacement price'), '10')
  const add = screen.getByRole('button', { name: /Add another repair quote/ })
  await user.click(add)
  const second = screen.getByLabelText('Repair quote B')
  expect(document.activeElement).toBe(second)
  expect(screen.getByText(/Quote A has the lower estimated upfront cost by INR\s10.00/)).toBeTruthy()
  await user.type(second, '12.50')
  expect(screen.getByText(/Quote A has the lower estimated upfront cost by INR\s12.50/)).toBeTruthy()
  expect(screen.getByText(/Replacement has the lower estimated upfront cost by INR\s2.50/)).toBeTruthy()
  expect(screen.getByText(/-INR\s12.50/)).toBeTruthy()
  const toggle = screen.getByLabelText('Detailed cost breakdown')
  await user.click(toggle)
  await user.type(screen.getByLabelText('Quote A · Labour'), '0')
  await user.type(screen.getByLabelText('Quote B · Spare parts'), '0')
  expect(screen.getByText(/Both options have the same/)).toBeTruthy()
  await user.click(toggle)
  expect((screen.getByLabelText('Repair quote B') as HTMLInputElement).value).toBe('12.50')
  await user.selectOptions(screen.getByLabelText('Currency for all amounts'), 'JPY')
  expect(screen.getByLabelText('Repair quote B').getAttribute('aria-invalid')).toBe('true')
  expect(screen.getAllByText(/lower estimated/)).toHaveLength(1)
  await user.click(screen.getByRole('button', { name: 'Remove Quote B' }))
  expect(document.activeElement).toBe(add)
  expect(screen.getByText(/Repair has the lower estimated upfront cost by JPY\s10/)).toBeTruthy()
  await user.click(add)
  expect((screen.getByLabelText('Repair quote B') as HTMLInputElement).value).toBe('')
  await user.click(toggle)
  expect((screen.getByLabelText('Quote B · Spare parts') as HTMLInputElement).value).toBe('')
  expect((screen.getByLabelText('Quote A · Labour') as HTMLInputElement).value).toBe('0')
})

it('shows the signed formula and lower-cost option and closes back to the item', async () => {
  const id = await saveItem({ ...emptyFields, name: 'Fictional dryer' })
  history.replaceState(null, '', '/#item/' + id)
  const user = userEvent.setup()
  render(<App />)
  const before = readCollection()
  await user.click(screen.getByRole('link', { name: 'Compare repair and replacement' }))
  const quote = await screen.findByLabelText('Repair quote')
  const price = screen.getByLabelText('Replacement price')
  await user.selectOptions(screen.getByLabelText('Currency for both amounts'), 'USD')
  await user.type(quote, '80')
  expect(screen.getByText('Enter two valid amounts to see the difference.')).toBeTruthy()
  await user.type(price, '300')
  expect(screen.getByText(/Repair has the lower estimated upfront cost by USD\s220.00/)).toBeTruthy()
  await user.clear(price)
  await user.type(price, '80')
  expect(screen.getByText(/Both options have the same estimated/)).toBeTruthy()
  await user.clear(price)
  await user.type(price, '0')
  expect(screen.getByText(/Replacement has the lower estimated upfront cost/)).toBeTruthy()
  expect(screen.getByText(/-USD\s80.00/)).toBeTruthy()
  await user.type(price, '.001')
  expect(price.getAttribute('aria-invalid')).toBe('true')
  expect(screen.queryByText(/has the lower estimated/)).toBeNull()
  await user.click(screen.getByRole('link', { name: /Fictional dryer/ }))
  await screen.findByRole('heading', { name: 'Request a repair' })
  expect(readCollection()).toEqual(before)
})
