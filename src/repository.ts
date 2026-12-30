import { collectionVersion, decodeCollection, emptyCollection, serializeRecord, validateCollection, type Collection } from './collection'
import {
  completionIssue, dueAfterCompletion, emptyFields, localDay, reminderAfterCorrection, validDay,
  type Fields, type Item, type Maintenance, type MaintenanceCompletion, type Warranty,
} from './items'
import type { Repair, RepairFields } from './repairs'
import { captureSnapshot, historyEnabled, historyKey, historyUnavailable, listSnapshots, readSnapshot, removeSnapshot } from './backupHistory'

export const collectionKey = 'mendmap.collection'
export const householdSaved = 'mendmap:household-saved'
const prefix = 'mendmap.item.'
const staleMessage = 'This record changed in another tab. Reopen it to review the latest details.'

export class HouseholdReadError extends Error {
  readonly reason: 'access' | 'records'
  constructor(reason: 'access' | 'records') {
    super(reason === 'access'
      ? 'Could not access browser storage. Check site data permissions for MendMap and try again.'
      : 'Could not read saved items. The records may be damaged or use a format this version cannot open.')
    this.reason = reason
  }
}

// Keep storage access separate from parsing. Even obtaining localStorage can throw.
function readSource(demo?: Storage) {
  try {
    const storage = demo ?? localStorage
    const raw = storage.getItem(collectionKey)
    const legacy: [string, string][] = []
    if (raw === null) {
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index)
        if (key === null) throw new HouseholdReadError('access')
        if (!key.startsWith(prefix)) continue
        const value = storage.getItem(key)
        if (value === null) throw new HouseholdReadError('access')
        legacy.push([key, value])
      }
    }
    return { storage, raw, legacy }
  } catch {
    throw new HouseholdReadError('access')
  }
}

function legacyCollection(entries: [string, string][]) {
  const collection = emptyCollection()
  for (const [key, raw] of entries) {
    const record = JSON.parse(raw)
    if (record?.version !== 1 || !record.fields || typeof record.fields !== 'object' || Array.isArray(record.fields)) {
      throw new Error('Unsupported legacy item.')
    }
    const fields = { ...emptyFields }
    for (const field of Object.keys(fields) as (keyof Fields)[]) {
      if (field !== 'serial' && Object.hasOwn(record.fields, field)) fields[field] = record.fields[field]
    }
    const term = record.fields.terms
    if (term !== undefined && typeof term !== 'string') throw new Error('Invalid legacy warranty term.')
    collection.items.push({ ...fields, id: key.slice(prefix.length), archived: record.archived ?? false,
      warranties: term?.trim() ? [{ scope: '', term }] : [] })
  }
  return collection
}

function decodeHousehold({ raw, legacy }: ReturnType<typeof readSource>) {
  try {
    if (raw === null) {
      const collection = legacyCollection(legacy)
      validateCollection(collection)
      return { collection, legacy: collection.items.length > 0 }
    }
    const value = JSON.parse(raw)
    return { collection: decodeCollection(value), legacy: value.version !== collectionVersion }
  } catch {
    // Parser messages can include excerpts from a household record.
    throw new HouseholdReadError('records')
  }
}

export function readHousehold(storage?: Storage) {
  return decodeHousehold(readSource(storage))
}

export function readCollection(storage?: Storage): Collection {
  return readHousehold(storage).collection
}

export function readItems(storage?: Storage) {
  return readCollection(storage).items.sort((a, b) => a.name.localeCompare(b.name))
}

async function locked<T>(write: () => T | Promise<T>, signal?: AbortSignal) {
  if (!navigator.locks) throw new Error('Saving requires browser locks. Open MendMap on HTTPS or localhost. You can still export your records.')
  return navigator.locks.request(collectionKey, { signal }, () => {
    signal?.throwIfAborted()
    return write()
  })
}

export const commitHousehold = Symbol('commitHousehold')
export type AccountStorage = Storage & {
  [commitHousehold]: (next: Collection, signal?: AbortSignal) => Promise<void>
}

async function change(update: (current: Collection) => Collection, demo?: Storage, signal?: AbortSignal,
  prepare?: () => Promise<(() => Promise<void>) | undefined>) {
  function write() {
    const source = readSource(demo)
    const { storage, legacy } = source
    const next = update(decodeHousehold(source).collection)
    validateCollection(next)
    if (demo && commitHousehold in demo) {
      signal?.throwIfAborted()
      return (demo as AccountStorage)[commitHousehold](next, signal)
    }
    const raw = serializeRecord(next)
    try {
      storage.setItem(collectionKey, raw)
    } catch {
      throw new Error('Could not save to this browser. Check available space and site data permissions, then try again. Do not clear MendMap site data.')
    }
    // Only remove verified legacy copies. A cleanup failure cannot undo a committed save.
    if (legacy.length) {
      try {
        if (storage.getItem(collectionKey) === raw) {
          for (const [key, previous] of legacy) if (storage.getItem(key) === previous) storage.removeItem(key)
        }
      } catch { /* The new collection remains authoritative. */ }
    }
    if (!demo) window.dispatchEvent(new Event(householdSaved))
  }
  if (demo) return write()
  const commit = async () => {
    const undo = prepare && await prepare()
    try {
      // Re-read and check the household after any asynchronous snapshot work.
      signal?.throwIfAborted()
      write()
    } catch (cause) {
      if (undo) {
        try { await undo() }
        catch {
          notifyHistory()
          throw new Error('Restore stopped. The household was not changed. Check backup history before retrying.')
        }
      }
      throw cause
    }
    if (undo) notifyHistory()
  }
  if (!prepare || !navigator.locks) return locked(commit, signal)
  // Never authorize a reviewed replacement with a lock acquired after
  // contention. Another tab's storage notification can arrive after its lock releases.
  // Web Locks disallows combining ifAvailable with an AbortSignal.
  signal?.throwIfAborted()
  return navigator.locks.request(collectionKey, { ifAvailable: true }, async lock => {
    signal?.throwIfAborted()
    if (lock !== null) return commit()
    // Keep the waiting operation cancelable. This turn can only invalidate.
    await locked(() => {
      throw new StalePreviewError('Household changed since preview or was busy. Review the backup again.')
    }, signal)
  })
}

function notifyHistory() {
  window.dispatchEvent(new Event(historyKey))
  try {
    const channel = new BroadcastChannel(historyKey)
    channel.postMessage('refresh')
    channel.close()
  } catch { /* Other tabs also refresh on focus. */ }
}

export function setHistoryEnabled(enabled: boolean) {
  return locked(async () => {
    if (enabled) await listSnapshots()
    try { localStorage.setItem(historyKey, enabled ? 'on' : 'off') }
    catch { throw new Error(historyUnavailable) }
    notifyHistory()
  })
}

export function saveSnapshot() {
  return locked(async () => {
    if (!historyEnabled()) throw new Error('Turn on backup history before saving a snapshot.')
    await captureSnapshot(readCollection())
    notifyHistory()
  })
}

export function deleteSnapshot(id: string) {
  return locked(async () => {
    await removeSnapshot(id)
    notifyHistory()
  })
}

function upsert<T extends { id: string }>(entries: T[], next: T, original?: T) {
  if (!original) { entries.push(next); return }
  const index = entries.findIndex(entry => entry.id === original.id)
  if (serializeRecord(entries[index]) !== serializeRecord(original)) throw new Error(staleMessage)
  entries[index] = next
}

export class StalePreviewError extends Error {}

export type RecoveryTarget = { kind: 'Item' | 'Repair'; id: string }

// Item and repair IDs share a namespace. Never drop a conflicting repair or
// give it a new identity to make the recovery fit.
export function prepareRecovery(current: Collection, incoming: Collection, { kind, id }: RecoveryTarget) {
  const ids = new Set([...current.items, ...current.repairs].map(entry => entry.id))
  if (kind === 'Repair') {
    const repair = incoming.repairs.find(entry => entry.id === id)
    if (!repair) throw new StalePreviewError('Repair missing from the backup. Review the backup again.')
    if (ids.has(id)) throw new Error('Cannot recover this repair. Its ID is already in use in this household.')
    const item = current.items.find(entry => entry.id === repair.itemId)
    if (!item && ids.has(repair.itemId)) throw new Error('Cannot recover this repair. A repair already uses the linked item ID.')
    if (!item) throw new Error('The linked item is missing. Open the added item to recover it with all its repairs.')
    return { item, repair, next: { ...current, repairs: [...current.repairs, repair] } }
  }
  const item = incoming.items.find(entry => entry.id === id)
  if (!item) throw new StalePreviewError('Item missing from the backup. Review the backup again.')
  const repairs = incoming.repairs.filter(entry => entry.itemId === id)
  if (ids.has(id) || repairs.some(entry => ids.has(entry.id))) {
    throw new Error('Cannot recover this item. Its ID or a linked repair ID is already in use in this household.')
  }
  return { item, next: { ...current, items: [...current.items, item], repairs: [...current.repairs, ...repairs] } }
}

export function restoreCollection(incoming: Collection, previewed: Collection, demo?: Storage, signal?: AbortSignal,
  review?: { snapshotId?: string; history: boolean; recovery?: RecoveryTarget }) {
  const recovery = review?.recovery
  function checked(current: Collection) {
    if (serializeRecord(current) !== serializeRecord(previewed)) {
      throw new StalePreviewError('Household changed since preview. Review the backup again.')
    }
    if (!demo && review && review.history !== historyEnabled()) {
      throw new StalePreviewError('Backup history settings changed. Review the backup again.')
    }
    if (!recovery) return incoming
    validateCollection(incoming)
    return prepareRecovery(current, incoming, recovery).next
  }
  return change(checked, demo, signal, async () => {
    if (!review?.snapshotId && !historyEnabled()) return
    const current = readCollection()
    validateCollection(checked(current))
    if (review?.snapshotId) {
      const source = await readSnapshot(review.snapshotId)
      if (serializeRecord(source) !== serializeRecord(incoming)) {
        throw new StalePreviewError('Snapshot changed. Review backup history again.')
      }
    }
    if (historyEnabled()) {
      try { return await captureSnapshot(current, signal) }
      catch {
        const stopped = recovery ? recovery.kind + ' recovery stopped.' : 'Replacement stopped.'
        throw new Error(stopped + ' Could not save a recovery snapshot. Check storage space and permissions, then retry.')
      }
    }
  })
}

export async function saveItem(fields: Fields, original?: Item, demo?: Storage,
  archived = original?.archived ?? false, warranties: Warranty[] = original?.warranties ?? [], signal?: AbortSignal) {
  let savedId = ''
  await change(current => {
    savedId = original?.id ?? crypto.randomUUID()
    const next: Item = { ...fields, id: savedId, archived, warranties }
    if (original?.maintenance) next.maintenance = original.maintenance
    if (original?.maintenanceHistory) next.maintenanceHistory = original.maintenanceHistory
    upsert(current.items, next, original)
    return current
  }, demo, signal)
  return savedId
}

export function saveMaintenance(item: Item, original: Maintenance | undefined, fields: Omit<Maintenance, 'id'> | null,
  demo?: Storage, signal?: AbortSignal) {
  return change(current => {
    const next = { ...item }
    const tasks = [...(item.maintenance ?? [])]
    if (fields) upsert(tasks, { ...fields, id: original?.id ?? crypto.randomUUID() }, original)
    else if (original) {
      const index = tasks.findIndex(entry => entry.id === original.id)
      if (serializeRecord(tasks[index]) !== serializeRecord(original)) throw new Error(staleMessage)
      tasks.splice(index, 1)
    }
    if (tasks.length) next.maintenance = tasks
    else delete next.maintenance
    upsert(current.items, next, item)
    return current
  }, demo, signal)
}

export function completeMaintenance(item: Item, entry: Maintenance, completed: string, notes: string,
  demo?: Storage, signal?: AbortSignal) {
  return change(current => {
    const issue = completionIssue(completed, notes, localDay())
    if (issue) throw new Error(issue.message)
    const due = dueAfterCompletion(item, entry, completed)
    if (!due) throw new Error('Edit the interval to keep the next date within year 9999.')
    const maintenance = [...(item.maintenance ?? [])]
    upsert(maintenance, { ...entry, due }, entry)
    const record = { id: crypto.randomUUID(), taskId: entry.id, task: entry.task, completed, notes }
    const maintenanceHistory = [...(item.maintenanceHistory ?? []), record]
    upsert(current.items, { ...item, maintenance, maintenanceHistory }, item)
    return current
  }, demo, signal)
}

export function correctCompletion(item: Item, row: MaintenanceCompletion,
  edit: Pick<MaintenanceCompletion, 'completed' | 'notes'> | null, due: string | undefined,
  demo?: Storage, signal?: AbortSignal) {
  return change(current => {
    const history = [...(item.maintenanceHistory ?? [])]
    const index = history.findIndex(record => record.id === row.id)
    if (index < 0 || serializeRecord(history[index]) !== serializeRecord(row)) throw new Error(staleMessage)
    if (edit) {
      const issue = completionIssue(edit.completed, edit.notes, localDay())
      if (issue) throw new Error(issue.message)
      history[index] = { ...row, completed: edit.completed, notes: edit.notes }
    } else history.splice(index, 1)
    const next = { ...item }
    if (history.length) next.maintenanceHistory = history
    else delete next.maintenanceHistory
    const reminder = reminderAfterCorrection(item, row, edit?.completed ?? null)
    if (due !== undefined && due !== reminder?.entry.due) {
      if (!reminder || !validDay(due) || (reminder.latest && due !== reminder.suggested)) {
        throw new Error('Review the next due date.')
      }
      next.maintenance = item.maintenance?.map(task => task.id === row.taskId ? { ...task, due } : task)
    }
    upsert(current.items, next, item)
    return current
  }, demo, signal)
}

export function setArchived(item: Item, archived: boolean, demo?: Storage) {
  return saveItem(item, item, demo, archived)
}

export async function saveRepair(itemId: string, fields: RepairFields, original?: Repair, demo?: Storage, signal?: AbortSignal) {
  await change(current => {
    upsert(current.repairs, { ...fields, id: original?.id ?? crypto.randomUUID(), itemId }, original)
    return current
  }, demo, signal)
}
