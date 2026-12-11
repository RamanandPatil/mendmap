// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { downloadBackup, inspectBackup } from './backup'
import { emptyCollection, maxBytes, validateCollection, type Collection } from './collection'
import { emptyFields } from './items'
import { repairFields } from './repairs'
import { collectionKey, readCollection, restoreCollection, saveItem } from './repository'

function fixture(): Collection {
  return { ...emptyCollection(), items: [{ ...emptyFields, id: 'oven', name: 'Fictional oven', model: '001-X',
    archived: true, warranties: [{ scope: 'Heating element', term: '2 years' }], phone: '+1 202 555 0100',
    website: 'https://example.invalid', warrantyEnd: '2028-02-29' }],
    repairs: [{ ...repairFields, id: 'first', itemId: 'oven', issue: 'Loose knob',
      eventDate: '2026-12-01', serviceDate: '2026-12-02', ticket: '001', outcome: 'Reattached', cost: '0.00', currency: 'USD' }] }
}
function file(value: unknown) { return new File([JSON.stringify(value)], 'household.json', { type: 'application/json' }) }

beforeEach(() => { localStorage.clear(); history.replaceState(null, '', '/#backup') })
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

it.each(['current', 'edited Week 1'])('downloads and restores every field and ID from a %s record', async kind => {
  let source: Collection
  if (kind === 'current') {
    source = fixture()
    await restoreCollection(source, emptyCollection())
  } else {
    const fields = { name: 'Sample washer', model: '007-W', part: '001-P', terms: '  As printed: 10 years  ' }
    localStorage.setItem('mendmap.item.washer', JSON.stringify({ version: 1, fields }))
    const [original] = readCollection().items
    await saveItem({ ...original, seller: 'Sample outlet' }, original)
    source = { ...emptyCollection(), items: [{ ...emptyFields, id: 'washer', archived: false, name: fields.name,
      model: fields.model, part: fields.part, seller: 'Sample outlet', warranties: [{ scope: '', term: fields.terms }] }] }
  }
  let exported: Blob | undefined
  vi.spyOn(URL, 'createObjectURL').mockImplementation(blob => { if (blob instanceof Blob) exported = blob; return 'blob:demo' })
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  const clicked = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  downloadBackup()
  expect(clicked).toHaveBeenCalledOnce()
  const incoming = await inspectBackup(new File([exported!], 'household.json'))
  localStorage.clear()
  await restoreCollection(incoming, readCollection())
  expect(readCollection()).toEqual(source)
})

it('rejects malformed or oversized files before a restore', async () => {
  await expect(inspectBackup(new File(['{'], 'broken.json'))).rejects.toThrow('valid MendMap JSON')
  await expect(inspectBackup(new File([new Uint8Array(maxBytes + 1)], 'oversize.json'))).rejects.toThrow('2 MiB')
})

it.each<[string, (data: Collection) => void]>([
  ['duplicate IDs', data => data.items.push(data.items[0])],
  ['duplicate repair ID', data => { data.repairs[0].id = data.items[0].id }],
  ['blank ID', data => { data.items[0].id = ' ' }],
  ['dangling parent', data => { data.repairs[0].itemId = 'missing' }],
  ['bad item date', data => { data.items[0].purchaseDate = '2027-02-29' }],
  ['bad event date', data => { data.repairs[0].eventDate = '2026-02-30' }],
  ['invalid service date', data => { data.repairs[0].serviceDate = 'today' }],
  ['non-web link', data => { data.items[0].serviceUrl = 'data:text/plain,invalid' }],
  ['invalid channel', data => { data.items[0].channel = 'unknown' }],
  ['bad email', data => { data.items[0].email = 'unknown' }],
  ['unknown format', data => Object.assign(data, { format: 'Other' })],
  ['unsupported version', data => Object.assign(data, { version: 99 })],
  ['unexpected field', data => Object.assign(data.items[0], { receipt: 'raw text' })],
  ['wrong type', data => Object.assign(data.items[0], { archived: 'false' })],
  ['empty scope and term', data => { data.items[0].warranties = [{ scope: ' ', term: '' }] }],
  ['invalid amount', data => { data.repairs[0].cost = '-0.5' }],
  ['extra precision', data => { data.repairs[0].cost = '1.123' }],
  ['invalid currency', data => { data.repairs[0].currency = 'XYZ' }],
  ['oversized string', data => { data.items[0].note = 'x'.repeat(8193) }],
])('rejects %s and preserves the current household', async (_name, mutate) => {
  await saveItem({ ...emptyFields, name: 'Current washer' })
  const before = localStorage.getItem(collectionKey)
  const incoming = fixture()
  mutate(incoming)
  await expect(inspectBackup(file(incoming))).rejects.toThrow()
  await expect(restoreCollection(incoming, readCollection())).rejects.toThrow()
  expect(localStorage.getItem(collectionKey)).toBe(before)
})

it('checks the preview inside the lock, preserves newer data and permits quota retry', async () => {
  const expected = readCollection()
  await saveItem({ ...emptyFields, name: 'Another tab' })
  const updated = readCollection()
  await expect(restoreCollection(fixture(), expected)).rejects.toThrow('changed since preview')
  expect(readCollection()).toEqual(updated)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw Error('Quota') })
  await expect(restoreCollection(fixture(), updated)).rejects.toThrow('Could not save')
  expect(readCollection()).toEqual(updated)
  await restoreCollection(fixture(), updated)
  expect(readCollection()).toEqual(fixture())
})

it('retains legacy records after failed migration and respects an authoritative empty restore', async () => {
  const legacy = JSON.stringify({ version: 1, fields: { name: 'Legacy washer', model: '007', terms: '  As printed  ' } })
  localStorage.setItem('mendmap.item.first', legacy)
  localStorage.setItem('unrelated', 'preserve')
  const before = readCollection()
  expect(before.items[0].warranties).toEqual([{ scope: '', term: '  As printed  ' }])
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw Error('Quota') })
  await expect(saveItem({ ...emptyFields, name: 'New kettle' })).rejects.toThrow()
  expect(localStorage.getItem('mendmap.item.first')).toBe(legacy)
  expect(localStorage.getItem(collectionKey)).toBeNull()
  await restoreCollection(emptyCollection(), before)
  expect(localStorage.getItem('mendmap.item.first')).toBeNull()
  localStorage.setItem('mendmap.item.first', legacy)
  expect(readCollection()).toEqual(emptyCollection())
  expect(localStorage.getItem('unrelated')).toBe('preserve')
})

it('leaves readable data available when the browser cannot lock writes', async () => {
  const before = fixture()
  await restoreCollection(before, emptyCollection())
  vi.stubGlobal('navigator', {})
  await expect(saveItem({ ...emptyFields, name: 'New washer' })).rejects.toThrow('browser locks')
  expect(readCollection()).toEqual(before)
})

it('applies the serialized byte limit on normal saves as well as import', () => {
  const data = fixture()
  data.items = Array.from({ length: 140 }, (_, i) => ({ ...data.items[0], id: 'i' + i, note: 'é'.repeat(8192) }))
  data.repairs = []
  expect(() => validateCollection(data)).toThrow('2 MiB')
})

it('keeps an item draft editable when another tab replaces the household', async () => {
  const id = await saveItem({ ...emptyFields, name: 'Fictional oven' })
  history.replaceState(null, '', '/#edit/' + id)
  const user = userEvent.setup()
  render(<App />)
  await user.type(screen.getByLabelText('Model number'), '007')
  await restoreCollection(emptyCollection(), readCollection())
  act(() => { window.dispatchEvent(new StorageEvent('storage', { key: collectionKey })) })
  await user.click(screen.getByRole('button', { name: 'Save item' }))
  expect((await screen.findByRole('alert')).textContent).toContain('changed in another tab')
  expect((screen.getByLabelText('Model number') as HTMLInputElement).value).toBe('007')
  expect(readCollection()).toEqual(emptyCollection())
})

it('previews item and repair counts, cancels, and confirms an empty replacement', async () => {
  const user = userEvent.setup()
  await restoreCollection(fixture(), emptyCollection())
  render(<App />)
  await user.upload(screen.getByLabelText('Choose backup file'), file(emptyCollection()))
  await screen.findByText('1 item, 1 repair')
  expect(screen.getByText('0 items, 0 repairs')).toBeTruthy()
  expect(screen.getByText('This backup will empty the household.')).toBeTruthy()
  await user.click(screen.getByRole('link', { name: 'Cancel' }))
  await screen.findByRole('heading', { name: 'Household items' })
  expect(readCollection()).toEqual(fixture())
  await user.click(screen.getByRole('link', { name: 'Household backup' }))
  await user.upload(await screen.findByLabelText('Choose backup file'), file(emptyCollection()))
  await user.click(await screen.findByRole('button', { name: 'Replace household' }))
  await screen.findByText('Household backup restored.')
  expect(readCollection()).toEqual(emptyCollection())
})
