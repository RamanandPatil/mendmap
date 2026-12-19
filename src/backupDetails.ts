import type { compareBackup } from './backup'
import type { Fields, Item, Maintenance, MaintenanceCompletion } from './items'
import type { Repair, RepairFields } from './repairs'

export type Records = ReturnType<typeof compareBackup>['records']
type ItemPair = Records['items'][number]
type RepairPair = Records['repairs'][number]
type Field = { label: string; current?: string; incoming?: string }

const itemLabels: Record<keyof Fields, string> = {
  name: 'Item name', model: 'Model number', serial: 'Serial number', brand: 'Brand', part: 'Part number',
  phone: 'Support phone', email: 'Support email', website: 'Support website', serviceUrl: 'Direct service link',
  note: 'Support note', purchaseDate: 'Purchase date', channel: 'Purchase channel', seller: 'Seller',
  warrantyEnd: 'Whole-item warranty end date', coverage: 'Coverage notes',
}
const repairLabels: Record<Exclude<keyof RepairFields, 'currency' | 'cost'>, string> = {
  issue: 'Issue or event', eventDate: 'Event date', serviceDate: 'Service date', part: 'Affected part number',
  contact: 'Contact route used', ticket: 'Ticket reference', status: 'Repair status', outcome: 'Outcome',
}

function fields<K extends string>(labels: Record<K, string>, before?: Partial<Record<K, string>>, after?: Partial<Record<K, string>>) {
  return (Object.keys(labels) as K[]).map(key => ({
    label: labels[key], current: before?.[key], incoming: after?.[key],
  }))
}

function visible(rows: Field[], changed: boolean) {
  return rows.filter(row => (row.current || row.incoming) && (!changed || row.current !== row.incoming))
}

function itemFields({ before, after, status }: ItemPair) {
  const state = (item?: Item) => item && (item.archived ? 'Archived' : 'Active')
  const rows = visible([
    ...fields(itemLabels, before, after),
    { label: 'Archive status', current: state(before), incoming: state(after) },
  ], status === 'changed')
  // Warranty rows have no IDs. Compare by position and keep both halves of a changed pair together.
  const previous = before?.warranties ?? []
  const next = after?.warranties ?? []
  for (let i = 0; i < Math.max(previous.length, next.length); i++) {
    const a = previous[i]
    const b = next[i]
    if (status === 'changed' && a?.scope === b?.scope && a?.term === b?.term) continue
    const label = 'Warranty ' + (i + 1)
    rows.push({ label: label + ' scope', current: a?.scope, incoming: b?.scope },
      { label: label + ' term', current: a?.term, incoming: b?.term })
  }
  const tasks = new Map(before?.maintenance?.map(entry => [entry.id, entry]))
  const incoming = new Map(after?.maintenance?.map(entry => [entry.id, entry]))
  const describe = (entry?: Maintenance) => entry && [
    entry.task, 'Due ' + entry.due, 'Interval in months: ' + entry.months,
    entry.paused ? 'Paused' : 'Active', entry.notes,
  ].filter(Boolean).join('\n')
  let position = 0
  for (const id of new Set([...tasks.keys(), ...incoming.keys()])) {
    position++
    const current = describe(tasks.get(id))
    const nextTask = describe(incoming.get(id))
    if (status !== 'changed' || current !== nextTask) rows.push({ label: 'Maintenance task ' + position, current, incoming: nextTask })
  }
  const completions = (item?: Item) => new Map(item?.maintenanceHistory?.map(row => [row.id, row]))
  const saved = completions(before)
  const restored = completions(after)
  const summary = (row?: MaintenanceCompletion) => row &&
    [row.task, 'Completed ' + row.completed, 'Task ID ' + row.taskId, row.notes].filter(Boolean).join('\n')
  let number = 0
  for (const id of new Set([...saved.keys(), ...restored.keys()])) {
    const current = summary(saved.get(id))
    const incoming = summary(restored.get(id))
    number++
    if (status !== 'changed' || current !== incoming) rows.push({ label: 'Maintenance completion ' + number, current, incoming })
  }
  return rows
}

function index(records: Records, side: 'before' | 'after') {
  const items = new Map<string, { name: string; repairs: number }>()
  for (const pair of records.items) {
    const item = pair[side]
    if (item) items.set(item.id, { name: item.name, repairs: 0 })
  }
  for (const pair of records.repairs) {
    const repair = pair[side]
    if (repair) items.get(repair.itemId)!.repairs++
  }
  return items
}

function repairFields({ before, after, status }: RepairPair, current: ReturnType<typeof index>, incoming: ReturnType<typeof index>) {
  const price = (repair?: Repair) => repair?.cost ? repair.currency + ' ' + repair.cost : undefined
  const rows = visible([
    ...fields(repairLabels, before, after),
    { label: 'Actual cost', current: price(before), incoming: price(after) },
  ], status === 'changed')
  if (!before?.cost && !after?.cost && before && after && before.currency !== after.currency) {
    rows.push({ label: 'Cost currency', current: before.currency, incoming: after.currency })
  }
  if (before?.itemId !== after?.itemId) {
    rows.unshift({
      label: 'Linked item',
      current: before && current.get(before.itemId)!.name + ' (' + before.itemId + ')',
      incoming: after && incoming.get(after.itemId)!.name + ' (' + after.itemId + ')',
    })
  }
  return rows
}

// Only build the list when requested, and generate value rows for the open record alone.
export function describeRecords(records: Records) {
  const current = index(records, 'before')
  const incoming = index(records, 'after')
  const items = records.items.map(pair => {
    const item = pair.before ?? pair.after!
    const before = current.get(item.id)?.repairs
    const after = incoming.get(item.id)?.repairs
    const count = before ?? after
    const context = before !== undefined && after !== undefined && before !== after
      ? 'Linked repairs · ' + before + ' current, ' + after + ' in backup'
      : count + (count === 1 ? ' linked repair' : ' linked repairs')
    return {
      kind: 'Item' as const, id: item.id, title: item.name, status: pair.status, context,
      fields: () => itemFields(pair),
    }
  })
  const repairs = records.repairs.map(pair => {
    const repair = pair.before ?? pair.after!
    const parent = (pair.before ? current : incoming).get(repair.itemId)!
    return {
      kind: 'Repair' as const, id: repair.id, title: repair.issue, status: pair.status,
      context: parent.name + ' · ' + repair.eventDate,
      fields: () => repairFields(pair, current, incoming),
    }
  })
  return [...items, ...repairs]
}
