// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { compareBackup, inspectBackup, verifyBackup } from './backup'
import { describeRecords } from './backupDetails'
import { decodeCollection, emptyCollection, serializeRecord } from './collection'
import { createDemo } from './demo'
import { emptyFields, nextMaintenanceDay, reminderAfterCorrection, upcomingMaintenance } from './items'
import { repairFields } from './repairs'
import { collectionKey, completeMaintenance, correctCompletion, readCollection, restoreCollection, saveItem, saveMaintenance, setArchived } from './repository'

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
  expect(readCollection()).toEqual({ ...old, version: 6 })
  expect(await verifyBackup(file(old))).toMatchObject({ version: 4, matches: true })
  expect(localStorage.getItem(collectionKey)).toBe(raw)
  expect(() => decodeCollection({ ...old, items: [scheduled] })).toThrow()
  await saveMaintenance(item, undefined, task)
  const current = readCollection()
  expect(current.repairs).toEqual(old.repairs)
  expect(current.items[0].maintenance?.[0].task).toBe(task.task)
  expect(JSON.parse(localStorage.getItem(collectionKey)!).version).toBe(6)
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

const record = { id: 'done', taskId: task.id, task: task.task, completed: '2024-02-29', notes: 'Replaced' }
it.each([[], [record, record], ...[
  { taskId: '/' }, { task: ' ' }, { completed: '2023-02-29' }, { notes: 3 }, { extra: true },
].map(change => [{ ...record, ...change }])].map(maintenanceHistory => ({ maintenanceHistory })))('rejects malformed history %#', async ({ maintenanceHistory }) => {
  await expect(inspectBackup(file({ ...sample, items: [{ ...item, maintenanceHistory }] }))).rejects.toThrow()
})

it('upgrades version 5 once and records completions atomically without rewinding later work', async () => {
  const raw = serializeRecord({ ...sample, version: 5 })
  localStorage.setItem(collectionKey, raw)
  expect(readCollection()).toEqual(sample)
  await expect(completeMaintenance(scheduled, task, '9999-12-31', '')).rejects.toThrow(/today/)
  await expect(completeMaintenance(scheduled, task, '2024-02-29', 'a'.repeat(8193))).rejects.toThrow()
  expect(localStorage.getItem(collectionKey)).toBe(raw)
  await completeMaintenance(scheduled, task, '2024-02-29', 'Replaced')
  await expect(completeMaintenance(scheduled, task, '2024-02-29', '')).rejects.toThrow(/changed/)
  const updated = readCollection().items[0]
  expect(updated.maintenanceHistory).toEqual([{ ...record, id: expect.any(String) }])
  expect(() => decodeCollection({ ...sample, version: 5, items: [updated] })).toThrow()
  const next = updated.maintenance![0]
  expect(next.due).toBe('2024-05-29')
  await saveMaintenance(updated, next, { ...next, task: 'New name' })
  const renamed = readCollection().items[0]
  await completeMaintenance(renamed, renamed.maintenance![0], '2023-12-01', '')
  const saved = readCollection().items[0]
  expect(saved.maintenance).toEqual(renamed.maintenance)
  await saveMaintenance(saved, saved.maintenance![0], null)
  await saveItem({ ...emptyFields, name: item.name, model: item.model }, readCollection().items[0])
  const result = readCollection()
  expect(result.repairs).toEqual([])
  expect(result.items[0].maintenanceHistory?.map(row => row.task)).toEqual([task.task, 'New name'])
  const changes = compareBackup(result, { ...sample, items: [item] })
  expect(changes.counts.items.changed).toBe(1)
  expect(describeRecords(changes.records)[0].fields()[0].current).toContain('Replaced')
  await restoreCollection(emptyCollection(), result)
  await restoreCollection(await inspectBackup(file(result)), emptyCollection())
  expect(readCollection()).toEqual(result)
})

it('recovers history with an archived item and detects a notes-only backup change', async () => {
  const archived = { ...scheduled, archived: true, maintenanceHistory: [record] }
  const incoming = await inspectBackup(file({ ...sample, items: [archived] }))
  await restoreCollection(incoming, emptyCollection(), undefined, undefined, {
    history: false, recovery: { kind: 'Item', id: item.id },
  })
  expect(readCollection()).toEqual(incoming)
  const changed = { ...archived, maintenanceHistory: [{ ...record, notes: 'Cleaned' }] }
  expect(await verifyBackup(file({ ...sample, items: [changed] }))).toMatchObject({
    matches: false, changes: { items: { changed: 1 } },
  })
})

const older = { ...record, id: 'older', completed: '2024-01-31' }
const logged = { ...scheduled, maintenanceHistory: [record, older] }

it('only offers recalculation for a change to the latest day, including ties and reordered history', () => {
  expect(reminderAfterCorrection(logged, older, '2024-02-01')?.suggested).toBe('')
  expect(reminderAfterCorrection(logged, older, '2024-03-31')?.suggested).toBe('2024-06-30')
  expect(reminderAfterCorrection(logged, record, '2023-12-31')?.suggested).toBe('2024-04-30')
  const tied = { ...logged, maintenanceHistory: [record, { ...older, completed: record.completed }] }
  expect(reminderAfterCorrection(tied, record, null)?.suggested).toBe('')
  expect(reminderAfterCorrection(logged, record, null)?.suggested).toBe('2024-04-30')
})

it('preserves the saved due date by default, checks stale corrections and validates both changes together', async () => {
  await restoreCollection({ ...sample, items: [logged] }, emptyCollection())
  const edit = { completed: '2024-03-31', notes: 'Corrected' }
  for (const completed of ['', '2023-02-29', '9999-12-31']) {
    await expect(correctCompletion(logged, record, { ...edit, completed }, undefined)).rejects.toThrow()
  }
  await expect(correctCompletion(logged, record, edit, '2024-05-01')).rejects.toThrow()
  await expect(correctCompletion(logged, record, { ...edit, notes: 'x'.repeat(8193) }, undefined)).rejects.toThrow()
  expect(readCollection().items[0]).toEqual(logged)
  await correctCompletion(logged, record, edit, undefined)
  await expect(correctCompletion(logged, record, null, undefined)).rejects.toThrow(/changed/)
  const saved = readCollection().items[0]
  expect(saved.maintenance).toEqual([task])
  expect(saved.maintenanceHistory).toEqual([{ ...record, ...edit }, older])
  await correctCompletion(saved, saved.maintenanceHistory![0], null, '2024-04-30')
  const updated = readCollection().items[0]
  expect(updated.maintenance?.[0].due).toBe('2024-04-30')
  await expect(correctCompletion(updated, older, null, '')).rejects.toThrow()
  await correctCompletion(updated, older, null, '2024-05-20')
  expect(readCollection().items[0].maintenanceHistory).toBeUndefined()
  expect(readCollection().items[0].maintenance).toEqual([{ ...task, due: '2024-05-20' }])
  expect(await inspectBackup(file(readCollection()))).toEqual(readCollection())
})

it('edits and deletes orphaned history without linking a new task of the same name', async () => {
  const original = { ...logged, maintenance: [{ ...task, id: 'replacement' }] }
  await restoreCollection({ ...sample, items: [original] }, emptyCollection())
  await correctCompletion(original, older, { completed: older.completed, notes: 'Repaired' }, undefined)
  const saved = readCollection()
  expect(saved.items[0].maintenanceHistory?.[1].notes).toBe('Repaired')
  expect(await inspectBackup(file(saved))).toEqual(saved)
  await correctCompletion(saved.items[0], record, null, undefined)
  expect(readCollection().items[0].maintenance).toEqual(original.maintenance)
})

it('keeps a demo completion isolated', async () => {
  const demo = createDemo()
  const [{ item, entry }] = upcomingMaintenance(readCollection(demo).items)
  await completeMaintenance(item, entry, '2024-01-01', 'Demo only', demo)
  expect(upcomingMaintenance(readCollection(demo).items)[0].item.maintenanceHistory?.at(-1)?.notes).toBe('Demo only')
  expect(readCollection()).toEqual(emptyCollection())
})
