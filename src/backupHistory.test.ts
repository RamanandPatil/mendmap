// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import * as history from './backupHistory'
import { emptyCollection, serializeRecord } from './collection'
import { emptyFields } from './items'
import { repairFields } from './repairs'
import { collectionKey, readCollection, restoreCollection, saveItem, saveSnapshot, setHistoryEnabled } from './repository'

const household = { ...emptyCollection(), items: [
  { ...emptyFields, id: 'lamp', name: 'Sample lamp', serial: '00045', warranties: [], archived: false },
] }

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(collectionKey, serializeRecord(household))
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('leaves history off by default and keeps ordinary saves working without IndexedDB', async () => {
  vi.stubGlobal('indexedDB', undefined)
  await expect(saveSnapshot()).rejects.toThrow('Turn on backup history')
  await expect(setHistoryEnabled(true)).rejects.toThrow(history.historyUnavailable)
  expect(localStorage.getItem(history.historyKey)).toBeNull()
  await restoreCollection(emptyCollection(), household)
  expect(readCollection()).toEqual(emptyCollection())
  localStorage.setItem(history.historyKey, 'on')
  await saveItem({ ...emptyFields, name: 'Test lamp' })
  expect(readCollection().items).toHaveLength(1)
  await expect(restoreCollection(emptyCollection(), readCollection())).rejects.toThrow('Replacement stopped')
  expect(readCollection().items).toHaveLength(1)
  await setHistoryEnabled(false)
  await restoreCollection(emptyCollection(), readCollection())
  expect(readCollection()).toEqual(emptyCollection())
})

it('does not create a snapshot for invalid data, a stale preview or a changed preference', async () => {
  localStorage.setItem(history.historyKey, 'on')
  const capture = vi.spyOn(history, 'captureSnapshot').mockResolvedValue(undefined)
  await expect(restoreCollection({ ...household, items: [...household.items, ...household.items] }, household))
    .rejects.toThrow('duplicate')
  await expect(restoreCollection(emptyCollection(), emptyCollection())).rejects.toThrow('changed since preview')
  await expect(restoreCollection(emptyCollection(), household, undefined, undefined, { history: false }))
    .rejects.toThrow('settings changed')
  expect(capture).not.toHaveBeenCalled()
  expect(readCollection()).toEqual(household)
})

it('checks the whole snapshot, history setting and item conflicts before saving a recovery copy', async () => {
  const source = { ...household, items: [...household.items, { ...household.items[0], id: 'second' }] }
  const recover = (id: string) => restoreCollection(source, household, undefined, undefined,
    { history: true, snapshotId: 'snapshot', recovery: { kind: 'Item', id } })
  const capture = vi.spyOn(history, 'captureSnapshot').mockResolvedValue(undefined)
  await expect(recover('second')).rejects.toThrow('settings changed')
  localStorage.setItem(history.historyKey, 'on')
  await expect(recover('lamp')).rejects.toThrow('already in use')
  vi.spyOn(history, 'readSnapshot').mockResolvedValueOnce({ ...source, items: source.items.slice(1) })
    .mockResolvedValue(source)
  await expect(recover('second')).rejects.toThrow('Snapshot changed')
  expect(capture).not.toHaveBeenCalled()
  capture.mockRejectedValueOnce(new Error('blocked'))
  await expect(recover('second')).rejects.toThrow('Item recovery stopped')
  expect(readCollection()).toEqual(household)
  const undo = vi.fn().mockResolvedValue(undefined)
  capture.mockResolvedValueOnce(undo)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw Error('Quota') })
  await expect(recover('second')).rejects.toThrow('Could not save')
  expect(undo).toHaveBeenCalledOnce()
  expect(readCollection()).toEqual(household)
})

it('rechecks a repair snapshot and keeps the household intact on snapshot or write failure before retry', async () => {
  localStorage.setItem(history.historyKey, 'on')
  const source = { ...household, repairs: [{ ...repairFields, id: 'visit', itemId: 'lamp', issue: 'Flicker', eventDate: '2026-08-01' }] }
  const recover = () => restoreCollection(source, household, undefined, undefined,
    { history: true, snapshotId: 'backup', recovery: { kind: 'Repair', id: 'visit' } })
  vi.spyOn(history, 'readSnapshot').mockResolvedValueOnce(household).mockResolvedValue(source)
  const undo = vi.fn().mockResolvedValue(undefined)
  const capture = vi.spyOn(history, 'captureSnapshot').mockRejectedValueOnce(new Error('Quota')).mockResolvedValue(undo)
  await expect(recover()).rejects.toThrow('Snapshot changed')
  expect(capture).not.toHaveBeenCalled()
  await expect(recover()).rejects.toThrow('Repair recovery stopped')
  expect(readCollection()).toEqual(household)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw Error('Quota') })
  await expect(recover()).rejects.toThrow('Could not save')
  expect(undo).toHaveBeenCalledOnce()
  expect(readCollection()).toEqual(household)
  await recover()
  expect(capture).toHaveBeenLastCalledWith(household, undefined)
  expect(readCollection()).toEqual(source)
})

it('protects the current household even when cancellation arrives during snapshot creation', async () => {
  localStorage.setItem(history.historyKey, 'on')
  const controller = new AbortController()
  const capture = vi.spyOn(history, 'captureSnapshot').mockImplementation(async () => {
    controller.abort()
    return undefined
  })
  await expect(restoreCollection(emptyCollection(), household, undefined, controller.signal))
    .rejects.toMatchObject({ name: 'AbortError' })
  expect(capture).toHaveBeenCalledWith(household, controller.signal)
  expect(readCollection()).toEqual(household)
})

it('rechecks the household after snapshot work and stops if the source has changed', async () => {
  localStorage.setItem(history.historyKey, 'on')
  const newer = { ...household, items: [{ ...household.items[0], serial: '00046' }] }
  vi.spyOn(history, 'captureSnapshot').mockImplementation(async () => {
    localStorage.setItem(collectionKey, serializeRecord(newer))
    return undefined
  })
  await expect(restoreCollection(emptyCollection(), household)).rejects.toThrow('changed since preview')
  expect(readCollection()).toEqual(newer)
})
