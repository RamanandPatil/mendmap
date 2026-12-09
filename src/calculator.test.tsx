// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { compareCosts, minorUnits } from './money'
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
