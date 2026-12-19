// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { BackupReadError, compareBackup, downloadBackup, inspectBackup, verifyBackup } from './backup'
import { describeRecords } from './backupDetails'
import { emptyCollection, maxBytes, serializeRecord, validateCollection, type Collection } from './collection'
import { emptyFields } from './items'
import { dashboardRepairs, repairFields } from './repairs'
import { collectionKey, readCollection, readHousehold, restoreCollection, saveItem } from './repository'

function fixture(): Collection {
  return { ...emptyCollection(), items: [{ ...emptyFields, id: 'oven', name: 'Fictional oven', model: '001-X',
    serial: '0007-A/02', part: '002-P',
    archived: true, warranties: [{ scope: 'Heating element', term: '2 years' }], phone: '+1 202 555 0100',
    website: 'https://example.invalid', warrantyEnd: '2028-02-29' }],
    repairs: [{ ...repairFields, id: 'first', itemId: 'oven', issue: 'Loose knob',
      eventDate: '2026-12-01', serviceDate: '2026-12-02', ticket: '001', outcome: 'Reattached', cost: '0.00', currency: 'USD' }] }
}
function versionTwo() {
  const { items, repairs } = fixture()
  const item = { ...items[0], serial: undefined }
  return { format: 'MendMap', version: 2, items: [item], repairs }
}
function file(value: unknown) { return new File([JSON.stringify(value)], 'household.json', { type: 'application/json' }) }

beforeEach(() => { localStorage.clear(); history.replaceState(null, '', '/#backup') })
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

it.each(['getItem', 'key'] as const)('distinguishes a failed %s call from invalid data and retries in place', async method => {
  const key = 'mendmap.item.oven'
  const raw = JSON.stringify({ version: 1, fields: { name: 'Sample oven' } })
  localStorage.setItem(key, raw)
  const denied = vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new Error('Private fixture error')
  })
  const write = vi.spyOn(Storage.prototype, 'setItem')
  const remove = vi.spyOn(Storage.prototype, 'removeItem')
  const user = userEvent.setup()
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Browser storage unavailable' })).toBe(document.activeElement)
  expect(screen.getByRole('alert').textContent).toContain('site data permissions')
  expect(screen.queryByText(/Private fixture/)).toBeNull()
  expect(screen.queryByLabelText('Choose backup file')).toBeNull()
  const retry = screen.getByRole('button', { name: 'Retry' })
  await user.click(retry)
  expect(screen.getByText(/Still unable/)).toBeTruthy()
  expect(document.activeElement).toBe(retry)
  denied.mockRestore()
  await user.click(retry)
  expect(screen.getByRole('heading', { name: 'Household backup' })).toBe(document.activeElement)
  expect(localStorage.getItem(key)).toBe(raw)
  expect(write).not.toHaveBeenCalled()
  expect(remove).not.toHaveBeenCalled()
})

it.each([
  [collectionKey, 'PRIVATE SAMPLE malformed JSON'],
  [collectionKey, JSON.stringify({ ...fixture(), version: 99 })],
  [collectionKey, JSON.stringify({ ...fixture(), items: [] })],
  ['mendmap.item.oven', JSON.stringify({ version: 1, fields: { name: 42 } })],
])('keeps unreadable %s data intact during retry and rejected writes', async (key, raw) => {
  localStorage.setItem(key, raw)
  if (key === collectionKey) {
    localStorage.setItem('mendmap.item.old', JSON.stringify({ version: 1, fields: { name: 'Hidden oven' } }))
  }
  const write = vi.spyOn(Storage.prototype, 'setItem')
  const remove = vi.spyOn(Storage.prototype, 'removeItem')
  const user = userEvent.setup()
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Saved records unavailable' })).toBe(document.activeElement)
  expect(screen.getByText(/Do not clear MendMap site data/)).toBeTruthy()
  await user.click(screen.getByText('Recover from a JSON backup'))
  expect(screen.getByText(/separate browser profile/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Replace household' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  expect(document.body.textContent).not.toMatch(/PRIVATE SAMPLE|Hidden oven|Fictional oven|Loose knob/)
  await expect(saveItem({ ...emptyFields, name: 'New washer' })).rejects.toMatchObject({ reason: 'records' })
  await expect(restoreCollection(fixture(), emptyCollection())).rejects.toMatchObject({ reason: 'records' })
  expect(localStorage.getItem(key)).toBe(raw)
  expect(write).not.toHaveBeenCalled()
  expect(remove).not.toHaveBeenCalled()
})

it('reports a lost read permission during export without downloading an empty backup', async () => {
  const raw = JSON.stringify(fixture())
  localStorage.setItem(collectionKey, raw)
  const user = userEvent.setup()
  render(<App />)
  const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => { throw new DOMException('Blocked', 'SecurityError') })
  await user.click(screen.getByRole('button', { name: 'Download JSON backup' }))
  expect(screen.getByRole('alert').textContent).toContain('site data permissions')
  expect(download).not.toHaveBeenCalled()
  expect(localStorage.getItem(collectionKey)).toBe(raw)
})

it('keeps version 3 unchanged until saving and compares status changes in both directions', async () => {
  const old = { ...fixture(), version: 3 }
  localStorage.setItem(collectionKey, JSON.stringify(old))
  const current = await inspectBackup(file(old))
  expect(readHousehold()).toEqual({ collection: current, legacy: true })
  expect(current.repairs[0]).not.toHaveProperty('status')
  expect(localStorage.getItem(collectionKey)).toBe(JSON.stringify(old))
  const next = fixture()
  for (const status of ['Open', 'Scheduled', 'Completed', 'Cancelled']) {
    next.repairs[0].status = status
    const incoming = await inspectBackup(file(next))
    expect(describeRecords(compareBackup(current, incoming).records)[1].fields()).toEqual([
      { label: 'Repair status', current: undefined, incoming: status },
    ])
    expect(compareBackup(incoming, current).counts.repairs.changed).toBe(1)
    await restoreCollection(incoming, readCollection())
    expect(readHousehold()).toEqual({ collection: next, legacy: false })
    expect(await inspectBackup(file(JSON.parse(serializeRecord(readCollection()))))).toEqual(next)
  }
})

it('rejects invalid statuses, missing scheduled dates and unexpected status in older backups', async () => {
  const data = fixture()
  for (const status of ['', 'Unknown', 1, null]) {
    Object.assign(data.repairs[0], { status })
    await expect(inspectBackup(file(data))).rejects.toThrow()
  }
  Object.assign(data.repairs[0], { status: 'Scheduled', serviceDate: '' })
  await expect(inspectBackup(file(data))).rejects.toThrow(/service date/)
  data.repairs[0].status = 'Open'
  await expect(inspectBackup(file({ ...data, version: 3 }))).rejects.toThrow(/repair/)
})

it('moves scheduled repairs after their local service day and leaves historical dates alone', () => {
  const { items, repairs } = fixture()
  const item = { ...items[0], archived: false }
  const visit = { ...repairs[0], status: 'Scheduled' }
  const open = { ...visit, id: 'open', status: 'Open', serviceDate: '' }
  const entries = [visit, open, { ...visit, id: 'legacy', status: undefined },
    { ...visit, id: 'done', status: 'Completed' }, { ...visit, id: 'cancel', status: 'Cancelled' }]
  const today = dashboardRepairs([item], entries, visit.serviceDate)
  expect(today.upcoming.map(row => row.repair.id)).toEqual(['first', 'legacy'])
  expect(today.attention.map(row => row.repair.id)).toEqual(['open'])
  const after = dashboardRepairs([item], entries, '2026-12-03')
  expect(after.attention.map(row => row.repair.id)).toEqual(['open', 'first'])
  expect(after.upcoming).toEqual([])
  expect(dashboardRepairs([], entries, visit.serviceDate)).toEqual({ attention: [], upcoming: [] })
})

it('verifies older backups against archived items without migrating storage or returning record values', async () => {
  const raw = JSON.stringify(versionTwo())
  localStorage.setItem(collectionKey, raw)
  const result = await verifyBackup(file(versionTwo()))
  expect(result).toMatchObject({ version: 2, items: 1, repairs: 1, matches: true })
  expect(JSON.stringify(result)).not.toContain('Fictional oven')
  expect(localStorage.getItem(collectionKey)).toBe(raw)
  const incoming = fixture()
  incoming.items[0].serial = ''
  expect(await verifyBackup(file(incoming))).toMatchObject({ version: 5, matches: true })
  incoming.repairs[0].ticket = '002'
  expect(await verifyBackup(file(incoming))).toMatchObject({
    matches: false, changes: { items: { unchanged: 1 }, repairs: { changed: 1 } },
  })
  expect(localStorage.getItem(collectionKey)).toBe(raw)
})

it('handles an empty household and distinguishes unreadable storage from a damaged backup', async () => {
  expect(await verifyBackup(file(emptyCollection()))).toMatchObject({ matches: true, items: 0, repairs: 0 })
  expect(localStorage.length).toBe(0)
  vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => { throw new Error('private browser details') })
  const result = await verifyBackup(file(fixture()))
  expect(result).toHaveProperty('problem', expect.stringContaining('site data permissions'))
  expect(JSON.stringify(result)).not.toContain('private browser details')
  expect(result).not.toHaveProperty('matches')
  expect(result.items).toBe(1)
})

it('keeps file read failures separate from validation errors and supports a retry', async () => {
  vi.spyOn(FileReader.prototype, 'readAsText').mockImplementationOnce(() => { throw new Error('private filename') })
  await expect(verifyBackup(file(fixture()))).rejects.toBeInstanceOf(BackupReadError)
  await expect(verifyBackup(new File(['{'], 'bad.json'))).rejects.toThrow('valid MendMap JSON')
  await expect(verifyBackup(new File([new Uint8Array(maxBytes + 1)], 'large.json'))).rejects.toThrow('2 MiB')
  expect(await verifyBackup(file(fixture()))).toMatchObject({ matches: false, items: 1, repairs: 1 })
})

it('matches IDs independently of names, record order and key order, including older backups', async () => {
  const current = await inspectBackup(file(versionTwo()))
  const item = current.items[0]
  const repair = current.repairs[0]
  current.items.push({ ...item, id: 'second-oven' })
  current.repairs.push({ ...repair, id: 'second-repair' })
  const incoming = await inspectBackup(file({
    ...current,
    items: [current.items[1], { ...item, serial: undefined, warranties: [{ term: '2 years', scope: 'Heating element' }] }],
    repairs: [current.repairs[1], Object.fromEntries(Object.entries(repair).reverse())],
  }))
  const identical = { added: 0, changed: 0, removed: 0, unchanged: 2 }
  expect(compareBackup(current, incoming).counts).toEqual({ items: identical, repairs: identical })
  incoming.items[0].id = 'other'
  incoming.repairs[0].id = 'other-repair'
  incoming.repairs[1].itemId = 'other'
  expect(compareBackup(current, incoming).counts).toEqual({
    items: { added: 1, changed: 0, removed: 1, unchanged: 1 },
    repairs: { added: 1, changed: 1, removed: 1, unchanged: 0 },
  })
})

it('counts only records with changed fields, including archive status, serials and component terms', () => {
  const current = fixture()
  for (const change of [{ archived: false }, { serial: '007' }, { name: 'Other oven' },
    { warranties: [{ scope: 'Heating element', term: '1 year' }] }, { warranties: [] }]) {
    const incoming = fixture()
    Object.assign(incoming.items[0], change)
    expect(compareBackup(current, incoming).counts).toEqual({
      items: { added: 0, changed: 1, removed: 0, unchanged: 0 },
      repairs: { added: 0, changed: 0, removed: 0, unchanged: 1 },
    })
  }
})

it('compares only changed item fields and keeps each component scope with its term', () => {
  const current = fixture()
  const incoming = fixture()
  Object.assign(incoming.items[0], {
    archived: false, serial: '0007-A/03', phone: '',
    warranties: [{ scope: 'Heating element', term: '3 years' }, { scope: 'Timer', term: '' }],
  })
  const rows = describeRecords(compareBackup(current, incoming).records)
  expect(rows[0].fields()).toEqual([
    { label: 'Serial number', current: '0007-A/02', incoming: '0007-A/03' },
    { label: 'Support phone', current: '+1 202 555 0100', incoming: '' },
    { label: 'Archive status', current: 'Archived', incoming: 'Active' },
    { label: 'Warranty 1 scope', current: 'Heating element', incoming: 'Heating element' },
    { label: 'Warranty 1 term', current: '2 years', incoming: '3 years' },
    { label: 'Warranty 2 scope', current: undefined, incoming: 'Timer' },
    { label: 'Warranty 2 term', current: undefined, incoming: '' },
  ])
  expect(rows[1].status).toBe('unchanged')
})

it('identifies moved repairs even when both parents share a name and shows each cost with its currency', () => {
  const current = fixture()
  const incoming = fixture()
  incoming.items[0].id = 'other'
  Object.assign(incoming.repairs[0], { itemId: 'other', currency: 'INR', cost: '1250', serviceDate: '' })
  const rows = describeRecords(compareBackup(current, incoming).records)
  expect(rows.map(row => [row.id, row.status])).toEqual([['other', 'added'], ['oven', 'removed'], ['first', 'changed']])
  expect(rows[1].context).toBe('1 linked repair')
  expect(rows[2].fields()).toEqual([
    { label: 'Linked item', current: 'Fictional oven (oven)', incoming: 'Fictional oven (other)' },
    { label: 'Service date', current: '2026-12-02', incoming: '' },
    { label: 'Actual cost', current: 'USD 0.00', incoming: 'INR 1250' },
  ])
  current.repairs[0].cost = incoming.repairs[0].cost = ''
  expect(describeRecords(compareBackup(current, incoming).records)[2].fields()).toContainEqual({
    label: 'Cost currency', current: 'USD', incoming: 'INR',
  })
})

it('warns about losses despite equal totals and clears the preview on an invalid second file', async () => {
  const user = userEvent.setup()
  await restoreCollection(fixture(), emptyCollection())
  render(<App />)
  const choose = screen.getByLabelText('Choose backup file')
  const incoming = fixture()
  incoming.items[0].archived = false
  incoming.repairs[0].id = 'different'
  await user.upload(choose, file(incoming))
  await screen.findByRole('table', { name: 'What will change' })
  expect((choose as HTMLInputElement).files?.[0]?.name).toBe('household.json')
  expect(screen.getByText(/1 now, 0 after replacement/)).toBeTruthy()
  expect(screen.getByText('records marked Removed will be lost.')).toBeTruthy()
  expect(screen.getByRole('row', { name: 'Changed 1 0' })).toBeTruthy()
  expect(screen.getByRole('row', { name: 'Removed 0 1' })).toBeTruthy()
  expect(screen.getByRole('row', { name: 'Added 0 1' })).toBeTruthy()
  expect(screen.queryByText('Fictional oven')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'View differences' }))
  await user.click(screen.getByRole('button', { name: /Item · Changed.*Fictional oven/ }))
  expect(screen.getByRole('row', { name: 'Archive status Archived Active' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Recover this item' })).toBeNull()
  expect(screen.queryByText('0007-A/02')).toBeNull()
  await user.upload(choose, file({ ...incoming, items: [] }))
  expect((await screen.findByRole('alert')).textContent).toContain('missing item')
  expect(screen.queryByText('Fictional oven')).toBeNull()
  expect((choose as HTMLInputElement).files?.length).toBe(0)
  expect(document.activeElement).toBe(choose)
  expect(screen.queryByRole('table')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Replace household' })).toBeNull()
  expect(readCollection()).toEqual(fixture())
})

it('keeps the household and preview when a confirmed restore runs out of space', async () => {
  const user = userEvent.setup()
  const raw = JSON.stringify(fixture())
  localStorage.setItem(collectionKey, raw)
  render(<App />)
  await user.upload(screen.getByLabelText('Choose backup file'), file(emptyCollection()))
  const replace = await screen.findByRole('button', { name: 'Replace household' })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new DOMException('Quota', 'QuotaExceededError') })
  await user.click(replace)
  expect((await screen.findByRole('alert')).textContent).toContain('Do not clear MendMap site data')
  expect(screen.getByRole('row', { name: 'Removed 1 1' })).toBeTruthy()
  expect(localStorage.getItem(collectionKey)).toBe(raw)
  await user.click(replace)
  await screen.findByText('Household backup restored.')
  expect(readCollection()).toEqual(emptyCollection())
})

it.each(['current', 'edited version 2', 'edited Week 1'])('downloads and restores every field and ID from a %s record', async kind => {
  let source: Collection
  if (kind === 'current') {
    source = fixture()
    await restoreCollection(source, emptyCollection())
  } else if (kind === 'edited version 2') {
    const incoming = await inspectBackup(file(versionTwo()))
    expect(incoming.items[0].serial).toBe('')
    await restoreCollection(incoming, emptyCollection())
    const [original] = readCollection().items
    await saveItem({ ...original, serial: '0007-A/02' }, original)
    source = fixture()
  } else {
    const fields = { name: 'Sample washer', model: '007-W', part: '001-P', terms: '  As printed: 10 years  ' }
    localStorage.setItem('mendmap.item.washer', JSON.stringify({ version: 1, fields }))
    const [original] = readCollection().items
    expect(original.serial).toBe('')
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
  downloadBackup()
  expect(await inspectBackup(new File([exported!], 'again.json'))).toEqual(source)
})

it('upgrades version 2 only on a successful write and rejects stale serial edits', async () => {
  const raw = JSON.stringify(versionTwo())
  localStorage.setItem(collectionKey, raw)
  const { collection, legacy } = readHousehold()
  expect(legacy).toBe(true)
  const [original] = collection.items
  expect(original.serial).toBe('')
  expect(localStorage.getItem(collectionKey)).toBe(raw)
  const changed = { ...original, serial: '0007-A/02' }
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw Error('Quota') })
  await expect(saveItem(changed, original)).rejects.toThrow('Could not save')
  expect(localStorage.getItem(collectionKey)).toBe(raw)
  await saveItem(changed, original)
  expect(readHousehold()).toEqual({ collection: fixture(), legacy: false })
  await expect(saveItem(original, original)).rejects.toThrow('another tab')
  await expect(restoreCollection(emptyCollection(), collection)).rejects.toThrow('changed since preview')
  expect(readCollection()).toEqual(fixture())
})

it('keeps a legacy edit valid when a different item triggers migration', async () => {
  localStorage.setItem('mendmap.item.oven', JSON.stringify({ version: 1, fields: { name: 'Sample oven' } }))
  const [original] = readCollection().items
  await saveItem({ ...emptyFields, name: 'Sample kettle' })
  await saveItem({ ...original, serial: '0007-A' }, original)
  expect(readCollection().items.map(item => item.serial)).toEqual(['0007-A', ''])
})

it('keeps a version 2 backup at the byte limit readable and exportable', async () => {
  const data = versionTwo()
  data.items = Array.from({ length: 250 }, (_, index) => ({
    ...data.items[0], id: index ? 'extra' + index : 'oven', note: '',
  }))
  let remaining = maxBytes - file(data).size
  for (const item of data.items) {
    item.note = 'x'.repeat(Math.min(8192, remaining))
    remaining -= item.note.length
  }
  expect(file(data).size).toBe(maxBytes)
  const incoming = await inspectBackup(file(data))
  expect(new Blob([serializeRecord(incoming)]).size).toBe(maxBytes)
  expect(incoming.items.every(item => item.serial === '')).toBe(true)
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
  ['serial in version 2', data => Object.assign(data, { version: 2 })],
  ['numeric serial', data => Object.assign(data.items[0], { serial: 7 })],
  ['null serial', data => Object.assign(data.items[0], { serial: null })],
  ['multiline serial', data => { data.items[0].serial = '0007\nA' }],
  ['oversized serial', data => { data.items[0].serial = 'a'.repeat(8193) }],
  ['unexpected field', data => Object.assign(data.items[0], { receipt: 'raw text' })],
  ['wrong type', data => Object.assign(data.items[0], { archived: 'false' })],
  ['empty scope and term', data => { data.items[0].warranties = [{ scope: ' ', term: '' }] }],
  ['oversized warranty scope', data => { data.items[0].warranties[0].scope = 'x'.repeat(8193) }],
  ['excess warranty rows', data => { data.items[0].warranties = Array(101).fill({ scope: '', term: '1 year' }) }],
  ['oversized repair outcome', data => { data.repairs[0].outcome = 'x'.repeat(8193) }],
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
  await expect(verifyBackup(file(incoming))).rejects.toThrow()
  await expect(restoreCollection(incoming, readCollection())).rejects.toThrow()
  expect(localStorage.getItem(collectionKey)).toBe(before)
})

const recoverFirst = { history: false, recovery: { kind: 'Repair', id: 'first' } } as const

it('adds just the chosen repair to its original item despite renames, archive status and other backup changes', async () => {
  const current = fixture()
  current.items.unshift({ ...current.items[0], id: 'same-name' })
  Object.assign(current.items[1], { name: 'Updated oven', serial: '0004' })
  Object.assign(current.repairs[0], { id: 'newer', ticket: '002', eventDate: '2026-12-09' })
  await restoreCollection(current, emptyCollection())
  const incoming = fixture()
  incoming.items[0].archived = false
  const selected = incoming.repairs[0]
  incoming.repairs.unshift({ ...selected, id: 'other' }, { ...selected, id: 'newer', ticket: 'outdated' })
  const write = vi.spyOn(Storage.prototype, 'setItem')
  await restoreCollection(incoming, current, undefined, undefined, recoverFirst)
  expect(write).toHaveBeenCalledOnce()
  const expected = { ...current, repairs: [...current.repairs, selected] }
  expect(readCollection()).toEqual(expected)
  expect(await inspectBackup(file(readCollection()))).toEqual(expected)
  await expect(restoreCollection(incoming, expected, undefined, undefined, recoverFirst)).rejects.toThrow('already in use')
  expect(write).toHaveBeenCalledOnce()
})

it('blocks missing repair selections, same-name substitutes, cross-type IDs and changed households', async () => {
  const current = fixture()
  current.repairs = []
  await restoreCollection(current, emptyCollection())
  const recover = (source: Collection) => restoreCollection(source, current, undefined, undefined, recoverFirst)
  const write = vi.spyOn(Storage.prototype, 'setItem')
  await expect(recover(current)).rejects.toThrow('Repair missing')
  const source = fixture()
  source.items[0].id = 'other'
  source.repairs[0].itemId = 'other'
  await expect(recover(source)).rejects.toThrow('linked item is missing')
  source.repairs[0].eventDate = 'invalid'
  await expect(recover(source)).rejects.toThrow('event date')
  expect(write).not.toHaveBeenCalled()
  const changed = { ...current, items: [...current.items, { ...current.items[0], id: 'first' }] }
  await restoreCollection(changed, current)
  await expect(recover(fixture())).rejects.toThrow('changed since preview')
  await expect(restoreCollection(fixture(), changed, undefined, undefined, recoverFirst)).rejects.toThrow('already in use')
  expect(readCollection()).toEqual(changed)
})

it('does not use an existing repair ID as the recovered visit’s parent', async () => {
  const current = fixture()
  current.items[0].id = 'other'
  Object.assign(current.repairs[0], { id: 'oven', itemId: 'other' })
  await restoreCollection(current, emptyCollection())
  await expect(restoreCollection(fixture(), current, undefined, undefined, recoverFirst)).rejects.toThrow('linked item ID')
  expect(readCollection()).toEqual(current)
})

const recoverOven = { history: false, recovery: { kind: 'Item', id: 'oven' } } as const

it('recovers just one archived item and its repairs alongside a newer item of the same name', async () => {
  const current = fixture()
  current.items[0].id = 'newer'
  current.items[0].model = '0009'
  Object.assign(current.repairs[0], { id: 'new-visit', itemId: 'newer' })
  await restoreCollection(current, emptyCollection())
  const selected = fixture()
  selected.repairs.push({ ...selected.repairs[0], id: 'second', cost: '100.00', currency: 'INR' })
  const incoming = {
    ...selected, items: [...selected.items, { ...current.items[0], model: 'old' }],
    repairs: [...selected.repairs, { ...current.repairs[0], ticket: 'old' }],
  }
  const write = vi.spyOn(Storage.prototype, 'setItem')
  await restoreCollection(incoming, current, undefined, undefined, recoverOven)
  expect(write).toHaveBeenCalledTimes(1)
  expect(readCollection()).toEqual({ ...current, items: [...current.items, ...selected.items],
    repairs: [...current.repairs, ...selected.repairs] })
})

it.each([
  ['oven', 'visit'], ['first', 'visit'], ['local', 'first'], ['local', 'oven'],
])('blocks recovery when the household already uses item ID %s or repair ID %s', async (id, repairId) => {
  const current = fixture()
  current.items[0].id = id
  Object.assign(current.repairs[0], { id: repairId, itemId: id })
  await restoreCollection(current, emptyCollection())
  await expect(restoreCollection(fixture(), current, undefined, undefined, recoverOven)).rejects.toThrow('already in use')
  expect(readCollection()).toEqual(current)
})

it('rejects missing selections, invalid sources, stale households and a failed save without partial recovery', async () => {
  const recover = (data: Collection) => restoreCollection(data, emptyCollection(), undefined, undefined, recoverOven)
  await expect(recover(emptyCollection())).rejects.toThrow('Item missing')
  const invalid = fixture()
  invalid.repairs[0].itemId = 'absent'
  await expect(recover(invalid)).rejects.toThrow('missing item')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw Error('Quota') })
  await expect(recover(fixture())).rejects.toThrow('Could not save')
  expect(localStorage.getItem(collectionKey)).toBeNull()
  await saveItem({ ...emptyFields, name: 'Newer entry' })
  const newer = readCollection()
  await expect(recover(fixture())).rejects.toThrow('changed since preview')
  expect(readCollection()).toEqual(newer)
})

it('checks the combined item and byte limits before writing', async () => {
  const current = emptyCollection()
  const item = fixture().items[0]
  current.items = Array.from({ length: 2000 }, (_, i) => ({ ...item, id: 'item' + i }))
  await restoreCollection(current, emptyCollection())
  await expect(restoreCollection(fixture(), current, undefined, undefined, recoverOven)).rejects.toThrow('item limit')
  const incoming = fixture()
  const large = 'x'.repeat(8192)
  incoming.items[0].warranties = Array(100).fill({ scope: large, term: large })
  validateCollection(incoming)
  current.items.pop()
  await restoreCollection(current, readCollection())
  await expect(restoreCollection(incoming, current, undefined, undefined, recoverOven)).rejects.toThrow('2 MiB')
  expect(readCollection()).toEqual(current)
})

it('rejects a recovery that would exceed the repair limit', async () => {
  const current = fixture()
  current.items[0].id = 'a'
  current.repairs = Array.from({ length: 10000 }, (_, i) => ({
    ...repairFields, issue: 'A', eventDate: '2026-01-01', id: String(i), itemId: 'a',
  }))
  await restoreCollection(current, emptyCollection())
  await expect(restoreCollection(fixture(), current, undefined, undefined, recoverOven)).rejects.toThrow('repair limit')
  const source = fixture()
  source.items[0].id = 'a'
  source.repairs[0].itemId = 'a'
  await expect(restoreCollection(source, current, undefined, undefined, recoverFirst)).rejects.toThrow('repair limit')
  expect(localStorage.getItem(collectionKey)).toBe(serializeRecord(current))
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
