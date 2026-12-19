// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { displayDate, emptyFields, localDay } from './items'
import { repairFields } from './repairs'
import { readCollection, saveItem, saveRepair } from './repository'

beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, '', '/')
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value() { this.open = true } },
    close: { configurable: true, value() { this.open = false } },
  })
})

afterEach(() => {
  cleanup()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

async function setup() {
  const id = await saveItem({ ...emptyFields, name: 'Sample oven' })
  await saveRepair(id, { ...repairFields, issue: 'Hinge', eventDate: '2025-02-01', status: 'Open',
    ticket: '0042', part: '0012', contact: 'Shop', cost: '0', currency: 'JPY', outcome: 'Inspected' })
  render(<App />)
  return { user: userEvent.setup(), original: readCollection().repairs[0] }
}

it('moves an open repair to today and preserves existing fields through completion', async () => {
  const { user, original } = await setup()
  await user.click(screen.getByRole('button', { name: /Reschedule:/ }))
  fireEvent.change(screen.getByLabelText('Service date'), { target: { value: localDay() } })
  await user.click(screen.getByRole('button', { name: 'Save date' }))
  await screen.findByText('Repair rescheduled.')
  const scheduled = { ...original, serviceDate: localDay(), status: 'Scheduled' }
  expect(readCollection().repairs).toEqual([scheduled])
  await user.click(screen.getByRole('button', { name: /Mark completed:/ }))
  const dialog = within(screen.getByRole('dialog'))
  expect(dialog.getByDisplayValue('Inspected')).toBeTruthy()
  expect(dialog.getByDisplayValue('JPY')).toBeTruthy()
  expect(dialog.getByDisplayValue('0')).toBeTruthy()
  await user.click(dialog.getByRole('button', { name: 'Mark completed' }))
  await screen.findByText('Repair marked completed.')
  expect(readCollection().repairs).toEqual([{ ...scheduled, status: 'Completed' }])
})

it('distinguishes repeated issues by ticket and confirms the chosen service date', async () => {
  const { user, original } = await setup()
  const visit = { ...repairFields, issue: original.issue, eventDate: original.eventDate, status: 'Scheduled' }
  await saveRepair(original.itemId, { ...visit, ticket: '0021', serviceDate: '2099-01-01' })
  await saveRepair(original.itemId, { ...visit, ticket: '0022', serviceDate: '2099-02-01' })
  fireEvent(window, new StorageEvent('storage'))
  const before = readCollection().repairs
  const row = within(screen.getByText('Ticket 0022').closest('li')!)
  await user.click(row.getByRole('button', { name: /Mark completed:.*Ticket 0022/ }))
  const dialog = screen.getByRole('dialog')
  expect(dialog.textContent).toContain('Service date ' + displayDate('2099-02-01'))
  await user.click(within(dialog).getByRole('button', { name: 'Mark completed' }))
  await screen.findByText('Repair marked completed.')
  expect(readCollection().repairs).toEqual(before.map(entry =>
    entry.ticket === '0022' ? { ...entry, status: 'Completed' } : entry))
})

it('keeps an outcome draft when a newer edit blocks completion', async () => {
  const { user, original } = await setup()
  await user.click(screen.getByRole('button', { name: /Mark completed:/ }))
  await user.type(screen.getByLabelText('Outcome'), ' twice')
  const newer = { ...original, ticket: '0056' }
  await saveRepair(original.itemId, newer, original)
  fireEvent(window, new StorageEvent('storage'))
  await user.click(screen.getByRole('button', { name: 'Mark completed' }))
  expect((await screen.findByRole('alert')).textContent).toContain('changed in another tab')
  expect(screen.getByDisplayValue('Inspected twice')).toBeTruthy()
  expect(readCollection().repairs).toEqual([newer])
})

it('completes a demo repair without changing household storage', async () => {
  const { user } = await setup()
  const before = readCollection()
  await user.click(screen.getByRole('button', { name: 'Explore fictional demo' }))
  await user.click(screen.getByRole('button', { name: /Mark completed: Air purifier/ }))
  await user.click(screen.getByRole('button', { name: 'Mark completed' }))
  await screen.findByText('Repair marked completed.')
  expect(screen.queryByRole('button', { name: /Mark completed: Air purifier/ })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Exit demo' }))
  expect(readCollection()).toEqual(before)
})
