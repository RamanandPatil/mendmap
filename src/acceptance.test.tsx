// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import { emptyCollection } from './collection'
import { emptyFields, validDay } from './items'
import { compareCosts, type Currency } from './money'
import { collectionKey, readCollection, saveItem } from './repository'

beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, '', '/')
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it.each([
  ['2000-02-29', true], ['2100-02-29', false], ['2028-04-31', false],
  ['2028-00-15', false], ['2028-13-01', false], ['0000-01-01', false],
] as const)('validates the civil date %s', (date, valid) => {
  expect(validDay(date)).toBe(valid)
})

it('expires the year-end warranty on an open dashboard at local midnight', async () => {
  await saveItem({ ...emptyFields, name: 'Sample kettle', warrantyEnd: '2028-12-31' })
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2028, 11, 31, 23, 59, 59))
  render(<App />)
  const upcoming = screen.getByRole('heading', { name: 'Upcoming warranty dates' }).parentElement!
  expect(within(upcoming).getByRole('link', { name: 'Sample kettle' })).toBeTruthy()
  expect(screen.getByText('Within recorded period')).toBeTruthy()
  act(() => { vi.advanceTimersByTime(1100) })
  expect(screen.getByText('Recorded period elapsed')).toBeTruthy()
  expect(within(upcoming).queryByRole('link')).toBeNull()
  expect(screen.getByRole('link', { name: 'Sample kettle' })).toBeTruthy()
})

it.each<[Currency, string, string]>([
  ['JPY', '999999999999', '1000000000000'],
  ['EUR', '9999999999.99', '10000000000.00'],
  ['KWD', '999999999.999', '1000000000.000'],
])('handles the exact maximum and the next minor unit in %s', (currency, max, over) => {
  expect(compareCosts(max, '0', currency)?.difference).toBe(-999_999_999_999)
  expect(compareCosts('0', max, currency)?.difference).toBe(999_999_999_999)
  expect(compareCosts(over, max, currency)).toBeNull()
  expect(compareCosts(max, over, currency)).toBeNull()
})

it('removes a previously valid preview when the next backup is invalid and allows retry', async () => {
  const user = userEvent.setup()
  await saveItem({ ...emptyFields, name: 'Sample toaster' })
  const saved = localStorage.getItem(collectionKey)
  history.replaceState(null, '', '/#backup')
  render(<App />)
  const choose = screen.getByLabelText('Choose backup file')
  const empty = new File([JSON.stringify(emptyCollection())], 'empty.json', { type: 'application/json' })
  await user.upload(choose, empty)
  await screen.findByRole('button', { name: 'Replace household' })
  await user.upload(choose, new File(['{'], 'broken.json', { type: 'application/json' }))
  expect((await screen.findByRole('alert')).textContent).toContain('valid MendMap JSON')
  expect(screen.queryByRole('button', { name: 'Replace household' })).toBeNull()
  expect(localStorage.getItem(collectionKey)).toBe(saved)
  await user.upload(choose, empty)
  await screen.findByRole('button', { name: 'Replace household' })
  expect(screen.queryByRole('alert')).toBeNull()
  expect(localStorage.getItem(collectionKey)).toBe(saved)
})

it('distinguishes corrupt storage from an empty household and retries without overwriting it', async () => {
  const user = userEvent.setup()
  await saveItem({ ...emptyFields, name: 'Sample toaster' })
  const saved = localStorage.getItem(collectionKey)!
  localStorage.setItem(collectionKey, '{')
  render(<App />)
  expect(screen.getByRole('alert').textContent).toContain('Could not read saved items')
  expect(screen.queryByText('Your first repair passport')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  expect(localStorage.getItem(collectionKey)).toBe('{')
  localStorage.setItem(collectionKey, saved)
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  expect(screen.getByRole('link', { name: 'Sample toaster' })).toBeTruthy()
  expect(readCollection().items).toHaveLength(1)
})
