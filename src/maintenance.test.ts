// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { compareBackup, inspectBackup, verifyBackup } from './backup'
import { describeRecords } from './backupDetails'
import { decodeCollection, emptyCollection, serializeRecord } from './collection'
import { createDemo } from './demo'
import { emptyFields, nextMaintenanceDay, upcomingMaintenance } from './items'
import { repairFields } from './repairs'
import { collectionKey, readCollection, restoreCollection, saveItem, saveMaintenance, setArchived } from './repository'

const item = { ...emptyFields, id: 'washer', name: 'Sample washer', model: '0004', archived: false, warranties: [] }
const task = { id: 'filter', task: 'Check filter', due: '2028-02-29', months: 3, notes: 'Check label', paused: false }
const scheduled = { ...item, maintenance: [task] }
const sample = { ...emptyCollection(), items: [scheduled] }
const file = (value: unknown) => new File([serializeRecord(value)], 'fictional.json')
afterEach(() => localStorage.clear())

it.each([
  ['2028-01-31', 1, '2028-02-29'], ['2027-01-31', 1, '2027-02-28'],
  ['2028-02-29', 12, '2029-02-28'], ['2028-10-31', 6, '2029-04-30'],
  ['2028-12-15', 2, '2029-02-15'], ['9999-12-31', 1, ''],
] as const)('advances from %s by %i calendar months', (day, months, expected) => {
  expect(nextMaintenanceDay(day, months)).toBe(expected)
})

it('sorts tasks across items, hiding paused and archived reminders', () => {
  const earlier = { ...task, id: 'belt', due: '2027-05-01' }
  const rows = upcomingMaintenance([scheduled, { ...item, id: 'dryer', maintenance: [earlier, { ...task, paused: true }] },
    { ...scheduled, id: 'old', archived: true }])
  expect(rows.map(row => row.entry)).toEqual([earlier, task])
})

it.each([[], [task, task], ...[
  { task: ' ' }, { task: 'Check\nfilter' }, { months: 0 }, { months: 1.5 }, { months: '3' }, { due: '2027-02-29' },
  { paused: 'no' }, { id: '../' }, { notes: 'x'.repeat(8193) }, { raw: 'unrecognized' },
].map(change => [{ ...task, ...change }])].map(maintenance => ({ maintenance })))('rejects malformed schedule %#', async ({ maintenance }) => {
  await expect(inspectBackup(file({ ...sample, items: [{ ...item, maintenance }] }))).rejects.toThrow()
  expect(localStorage.getItem(collectionKey)).toBeNull()
})

it('reads version 4 without writing, preserves repair status and upgrades on save', async () => {
  const old = { ...emptyCollection(), version: 4, items: [item], repairs: [{ ...repairFields, id: 'r1',
    itemId: item.id, issue: 'Door', status: 'Scheduled', eventDate: '2027-01-01', serviceDate: '2027-02-01' }] }
  const raw = serializeRecord(old)
  localStorage.setItem(collectionKey, raw)
  expect(readCollection()).toEqual({ ...old, version: 5 })
  expect(await verifyBackup(file(old))).toMatchObject({ version: 4, matches: true })
  expect(localStorage.getItem(collectionKey)).toBe(raw)
  expect(() => decodeCollection({ ...old, items: [scheduled] })).toThrow()
  await saveMaintenance(item, undefined, task)
  const current = readCollection()
  expect(current.repairs).toEqual(old.repairs)
  expect(current.items[0].maintenance?.[0].task).toBe(task.task)
  expect(JSON.parse(localStorage.getItem(collectionKey)!).version).toBe(5)
  await expect(saveMaintenance(item, undefined, task)).rejects.toThrow(/changed/)
  expect(readCollection()).toEqual(current)
})

it('preserves schedules through item edits, archive, restore, re-export and removal', async () => {
  await restoreCollection(await inspectBackup(file(sample)), emptyCollection())
  await saveItem({ ...emptyFields, name: 'Edited washer', model: '0004' }, readCollection().items[0])
  await setArchived(readCollection().items[0], true)
  const saved = readCollection()
  expect(saved.items[0]).toMatchObject({ archived: true, model: '0004', maintenance: [task] })
  const restored = await inspectBackup(file(saved))
  await restoreCollection(restored, saved)
  expect(await inspectBackup(file(readCollection()))).toEqual(saved)
  await saveMaintenance(saved.items[0], task, null)
  expect(readCollection().items[0].maintenance).toBeUndefined()
  const changes = compareBackup(saved, readCollection())
  expect(changes.counts.items.changed).toBe(1)
  expect(describeRecords(changes.records)[0].fields()[0].current).toContain('Check filter')
  expect(await verifyBackup(file(saved))).toMatchObject({ matches: false })
})

it.each([2, 3, 4])('adds a schedule to version %i and recovers the item with its linked repair', async version => {
  const repair = { ...repairFields, id: 'visit', issue: 'Handle', eventDate: '2026-01-01', itemId: item.id, ticket: '007' }
  const old = { ...emptyCollection(), version, items: [item], repairs: [repair] }
  await restoreCollection(await inspectBackup(file(old)), emptyCollection())
  await saveMaintenance(readCollection().items[0], undefined, task)
  const saved = readCollection()
  const incoming = await inspectBackup(file(saved))
  await restoreCollection(emptyCollection(), saved)
  await restoreCollection(incoming, emptyCollection(), undefined, undefined, {
    history: false, recovery: { kind: 'Item', id: item.id },
  })
  expect(readCollection()).toEqual(saved)
  expect(readCollection().repairs).toEqual([repair])
  expect(await inspectBackup(file(readCollection()))).toEqual(saved)
})

it('rejects a stale edit or removal after another tab reschedules the task', async () => {
  await restoreCollection(sample, emptyCollection())
  await saveMaintenance(scheduled, task, { ...task, due: '2028-03-01' })
  const updated = readCollection()
  await expect(saveMaintenance(scheduled, task, null)).rejects.toThrow(/changed/)
  await expect(saveMaintenance(scheduled, task, { ...task, paused: true })).rejects.toThrow(/changed/)
  expect(readCollection()).toEqual(updated)
})

it('keeps a demo completion isolated', async () => {
  const demo = createDemo()
  const [{ item, entry }] = upcomingMaintenance(readCollection(demo).items)
  await saveMaintenance(item, entry, { ...entry, due: '2030-01-01' }, demo)
  expect(upcomingMaintenance(readCollection(demo).items)[0].entry.due).toBe('2030-01-01')
  expect(readCollection()).toEqual(emptyCollection())
})
