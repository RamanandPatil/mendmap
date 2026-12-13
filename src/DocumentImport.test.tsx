// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DocumentImport from './DocumentImport'
import { documentSuggestions } from './documentSuggestions'
import { readDocument } from './readDocument'

vi.mock('./readDocument', () => ({ readDocument: vi.fn() }))

beforeEach(() => {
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

async function openReview() {
  const suggestions = documentSuggestions([
    'Seller: Sample shop', 'Model: 0007', 'Applies to: Motor', 'Warranty term: 10 years',
    'Applies to: Board', 'Warranty term: 3 years', 'Applies to: Drum', 'Warranty term: 5 years',
  ].join('\n'))
  vi.mocked(readDocument).mockResolvedValue({ suggestions, notes: '' })
  const apply = vi.fn()
  const user = userEvent.setup()
  render(<DocumentImport disabled={false} apply={apply} current={key => key === 'model' ? '0012' : ''} />)
  const trigger = screen.getByLabelText('Upload warranty')
  const upload = () => user.upload(trigger, new File(['fixture'], 'sample.pdf', { type: 'application/pdf' }))
  await upload()
  const dialog = within(await screen.findByRole('dialog', { name: 'Review document suggestions' }))
  return { user, dialog, apply, trigger, upload }
}

it('numbers component controls independently and applies only the edited, selected pair', async () => {
  const { user, dialog, apply, trigger } = await openReview()
  for (const number of [1, 2, 3]) {
    const group = within(dialog.getByRole('group', { name: 'Component warranty ' + number }))
    expect(group.getByLabelText('Suggested scope ' + number)).toBeTruthy()
    expect(group.getByLabelText('Suggested warranty term ' + number)).toBeTruthy()
    expect((group.getByLabelText('Use warranty term ' + number) as HTMLInputElement).checked).toBe(false)
  }
  await user.clear(dialog.getByLabelText('Suggested warranty term 1'))
  await user.click(dialog.getByLabelText('Replace current model number'))
  await user.type(dialog.getByLabelText('Suggested scope 2'), ' only')
  await user.click(dialog.getByLabelText('Use warranty term 2'))
  await user.click(dialog.getByText('Apply selected details'))
  expect(apply).toHaveBeenCalledExactlyOnceWith({ model: '0007' }, [{ scope: 'Board only', term: '3 years' }])
  expect(document.activeElement).toBe(trigger)
})

it('prevents partial application and accepts correction or deselection of blank terms', async () => {
  const { user, dialog, apply } = await openReview()
  const first = dialog.getByLabelText('Suggested warranty term 1')
  const third = dialog.getByLabelText('Suggested warranty term 3')
  const submit = dialog.getByText('Apply selected details')
  await user.click(dialog.getByLabelText('Use seller'))
  await user.click(dialog.getByLabelText('Use warranty term 1'))
  await user.click(dialog.getByLabelText('Use warranty term 3'))
  await user.clear(first)
  await user.type(first, '   ')
  await user.clear(third)
  await user.click(submit)
  expect(document.activeElement).toBe(first)
  expect(first.getAttribute('aria-invalid')).toBe('true')
  expect(first.getAttribute('aria-describedby')).toBe(dialog.getByRole('alert').id)
  expect(dialog.getByRole('alert').textContent).toContain('term 1')
  await user.type(first, '8 years')
  expect(document.activeElement).toBe(first)
  expect(first.hasAttribute('aria-invalid')).toBe(false)
  await user.click(submit)
  expect(document.activeElement).toBe(third)
  expect(dialog.getByRole('alert').textContent).toContain('term 3')
  expect(apply).not.toHaveBeenCalled()
  await user.click(dialog.getByLabelText('Use warranty term 3'))
  expect(dialog.queryByRole('alert')).toBeNull()
  await user.click(submit)
  expect(apply).toHaveBeenCalledExactlyOnceWith({ seller: 'Sample shop' }, [{ scope: 'Motor', term: '8 years' }])
})

it('clears validation and selections after canceling a review', async () => {
  const { user, dialog, apply, trigger, upload } = await openReview()
  await user.clear(dialog.getByLabelText('Suggested warranty term 2'))
  await user.click(dialog.getByLabelText('Use warranty term 2'))
  await user.click(dialog.getByText('Apply selected details'))
  expect(dialog.getByRole('alert')).toBeTruthy()
  await user.click(dialog.getByText('Cancel import'))
  expect(apply).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(trigger)
  await upload()
  const term = await screen.findByLabelText('Suggested warranty term 2') as HTMLInputElement
  expect(term.value).toBe('3 years')
  expect((screen.getByLabelText('Use warranty term 2') as HTMLInputElement).checked).toBe(false)
  expect(screen.queryByRole('alert')).toBeNull()
})
