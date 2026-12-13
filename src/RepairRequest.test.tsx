// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { displayDate, emptyFields } from './items'
import { repairFields } from './repairs'
import { readCollection, saveItem, saveRepair } from './repository'

beforeEach(() => {
  localStorage.clear()
  // jsdom lacks native dialogs. Playwright exercises modality and Escape.
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value() { this.open = true } },
    close: { configurable: true, value() { this.open = false } },
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

async function openRequest(id: string) {
  history.replaceState(null, '', '/#item/' + id)
  const user = userEvent.setup()
  const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)
  render(<App />)
  const trigger = screen.getByRole('button', { name: 'Prepare repair request' })
  await user.click(trigger)
  const dialog = within(screen.getByRole('dialog'))
  const message = dialog.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement
  const copy = dialog.getByRole('button', { name: 'Copy message' })
  return { user, dialog, trigger, message, write, copy }
}

it('starts with only the name, copies edits verbatim and forgets them on close', async () => {
  const id = await saveItem({ ...emptyFields, name: 'Sample kettle' })
  const before = readCollection()
  const { user, dialog, trigger, message, write, copy } = await openRequest(id)
  expect(message.value).toContain('Sample kettle')
  expect(message.value).not.toContain('Not recorded')
  expect(dialog.queryByRole('combobox')).toBeNull()
  expect(dialog.queryByRole('checkbox')).toBeNull()
  const original = message.value
  fireEvent.change(message, { target: { value: '   ' } })
  await user.click(copy)
  expect(document.activeElement).toBe(message)
  expect(message.getAttribute('aria-describedby')).toBe(dialog.getByRole('alert').id)
  expect(write).not.toHaveBeenCalled()
  const edited = 'Please inspect the kettle.\nThe switch sticks.'
  fireEvent.change(message, { target: { value: edited } })
  await user.click(copy)
  expect(write).toHaveBeenCalledWith(edited)
  expect(dialog.getByRole('status').textContent).toContain('Message copied')
  await user.click(dialog.getByRole('button', { name: 'Close' }))
  expect(document.activeElement).toBe(trigger)
  await user.click(trigger)
  expect((screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement).value).toBe(original)
  expect(readCollection()).toEqual(before)
})

it('requires explicit choices and drops repair-specific selections when switching issues', async () => {
  const id = await saveItem({ ...emptyFields, name: 'Washer', model: '007-W', serial: '00073-AX',
    purchaseDate: '2026-01-09', phone: '555-0100', note: 'Private note' })
  const other = await saveItem({ ...emptyFields, name: 'Dryer' })
  const fault = { ...repairFields, issue: 'Loose handle', eventDate: '2026-02-01', ticket: 'ABC-123',
    serviceDate: '2026-02-10', cost: '0', currency: 'USD', part: '005-P' }
  await saveRepair(id, fault)
  await saveRepair(other, { ...fault, issue: 'Unrelated fault' })
  await saveRepair(id, { ...fault, eventDate: '2026-02-02', issue: 'Rattle', ticket: 'OTHER-789', cost: '20' })
  const before = readCollection()
  const { dialog, message, user, copy, write } = await openRequest(id)
  const issue = dialog.getByRole('combobox', { name: 'Saved issue' })
  expect(dialog.getAllByRole('option').map(option => option.textContent)).toEqual([
    'No saved issue', displayDate('2026-02-02') + ' · Rattle', displayDate('2026-02-01') + ' · Loose handle',
  ])
  expect(message.value).not.toMatch(/007-W|00073|555|Private|handle|Rattle|ABC|USD/)
  await user.selectOptions(issue, before.repairs[0].id)
  await user.click(dialog.getByText('Other saved details'))
  const check = (name: RegExp) => user.click(dialog.getByRole('checkbox', { name }))
  await check(/Model number/)
  await check(/Purchase date/)
  expect(message.value).toContain(displayDate('2026-01-09'))
  expect(message.value).toContain('Issue: Loose handle')
  expect(message.value).not.toMatch(/ABC|USD|005-P|00073|Private|555/)
  await check(/Ticket reference/)
  await check(/Actual cost/)
  await check(/Affected part/)
  expect(message.value).toContain('Ticket reference: ABC-123')
  expect(message.value).toContain('Actual cost: USD 0')
  expect(message.value).toContain('Affected part: 005-P')
  await user.selectOptions(issue, before.repairs[2].id)
  expect(message.value).toContain('Issue: Rattle')
  expect(message.value).toContain('Model number: 007-W')
  expect(message.value).not.toMatch(/ABC|OTHER|USD|005-P|Loose handle/)
  await check(/Support note/)
  expect(message.value).toContain('Private note')
  await check(/Support note/)
  const reviewed = message.value
  fireEvent.change(message, { target: { value: 'My own wording' } })
  expect(issue.matches(':disabled')).toBe(true)
  await user.click(dialog.getByRole('button', { name: /Discard edits/ }))
  expect(message.value).toBe(reviewed)
  await user.click(copy)
  expect(write).toHaveBeenCalledWith(reviewed)
  expect(reviewed).not.toMatch(/Private|555|00073/)
  expect(readCollection()).toEqual(before)
})

it('keeps the exact message selected for manual copying after clipboard denial and permits retry', async () => {
  const id = await saveItem({ ...emptyFields, name: 'Sample dryer' })
  const { user, write, message, copy, dialog } = await openRequest(id)
  write.mockRejectedValueOnce(new Error('Private diagnostic'))
  await user.click(copy)
  expect(dialog.getByRole('status').textContent).toContain('Could not copy automatically')
  expect(dialog.queryByText(/Private diagnostic/)).toBeNull()
  expect(document.activeElement).toBe(message)
  expect([message.selectionStart, message.selectionEnd]).toEqual([0, message.value.length])
  await user.click(copy)
  expect(dialog.getByRole('status').textContent).toContain('Message copied')
})
