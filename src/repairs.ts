import { displayDate, validDay, type Item } from './items'
import { currencies, minorUnits, type Currency } from './money'
import { lengthIssue } from './limits'

export const repairFields = {
  issue: '', eventDate: '', part: '', contact: '', ticket: '', serviceDate: '', outcome: '', cost: '', currency: 'INR',
}
export const repairStatuses = ['Open', 'Scheduled', 'Completed', 'Cancelled']
export type RepairFields = typeof repairFields & { status?: string }
export type Repair = RepairFields & { id: string; itemId: string }

export function itemRepairs(itemId: string, repairs: Repair[]) {
  return repairs.filter(entry => entry.itemId === itemId).sort((a, b) => b.eventDate.localeCompare(a.eventDate))
}

export function repairSpending(entries: Pick<Repair, 'cost' | 'currency'>[]) {
  const totals = new Map<Currency, bigint>()
  let recorded = 0
  for (const { cost, currency } of entries) {
    if (!cost) continue
    const code = currency as Currency
    const amount = minorUnits(cost, code)
    if (amount === null) continue
    totals.set(code, (totals.get(code) ?? 0n) + BigInt(amount))
    recorded++
  }
  return { totals, recorded, missing: entries.length - recorded }
}

export const defaultSpendingFilters = { year: '', archived: false, sort: '' }

export function householdSpending(items: Item[], repairs: Repair[], filters = defaultSpendingFilters) {
  const groups = new Map<string, Repair[]>()
  for (const repair of repairs) {
    if (filters.year && repair.eventDate.slice(0, 4) !== filters.year) continue
    const entries = groups.get(repair.itemId) ?? []
    entries.push(repair)
    groups.set(repair.itemId, entries)
  }
  const totals = new Map<Currency, bigint>()
  let recorded = 0
  let missing = 0
  const rows = items.flatMap(item => {
    const entries = groups.get(item.id)
    if (!entries || (item.archived && !filters.archived)) return []
    const spending = repairSpending(entries)
    recorded += spending.recorded
    missing += spending.missing
    for (const [code, amount] of spending.totals) totals.set(code, (totals.get(code) ?? 0n) + amount)
    return [{ item, ...spending }]
  })
  const code = currencies.find(currency => currency === filters.sort)
  if (code) rows.sort((a, b) => {
    // Keep unrecorded amounts below recorded zeroes. Never rank different currencies together.
    const left = a.totals.get(code) ?? -1n
    const right = b.totals.get(code) ?? -1n
    return left === right ? 0 : left > right ? -1 : 1
  })
  return { rows, totals, recorded, missing }
}

export function requestDetails(item: Item, repair?: Repair) {
  const fields = [
    ['Brand', item.brand], ['Model number', item.model], ['Serial number', item.serial],
    ['Part number', item.part], ['Purchase date', item.purchaseDate && displayDate(item.purchaseDate)],
    ['Purchase channel', item.channel], ['Seller', item.seller],
  ]
  const extra = [
    ['Support phone', item.phone], ['Support email', item.email], ['Support note', item.note],
  ]
  if (repair && repair.itemId === item.id) {
    fields.push(['Affected part', repair.part])
    extra.push(['Ticket reference', repair.ticket], ['Actual cost', repair.cost && repair.currency + ' ' + repair.cost])
  }
  return {
    fields: fields.filter(([, value]) => value.trim()),
    extra: extra.filter(([, value]) => value.trim()),
  }
}

export function requestMessage(name: string, details: string[][], issue?: string) {
  const lines = details.map(([label, value]) => label + ': ' + value)
  if (issue) lines.push('Issue: ' + issue)
  return [
    'Hello, I’d like to request a repair for my ' + name + '.',
    lines.join('\n'),
    'Please let me know the next steps for arranging service.',
  ].filter(Boolean).join('\n\n')
}

export function dashboardRepairs(activeItems: Item[], repairs: Repair[], today: string) {
  const active = new Map(activeItems.map(item => [item.id, item]))
  const upcoming: { item: Item; repair: Repair }[] = []
  const attention: typeof upcoming = []
  for (const repair of repairs) {
    const item = active.get(repair.itemId)
    if (!item || repair.status === 'Completed' || repair.status === 'Cancelled') continue
    if (repair.status === 'Open' || (repair.status === 'Scheduled' && repair.serviceDate < today)) {
      attention.push({ item, repair })
    } else if (repair.serviceDate >= today) upcoming.push({ item, repair })
  }
  const since = (repair: Repair) => repair.status === 'Open' ? repair.eventDate : repair.serviceDate
  attention.sort((a, b) => since(a.repair).localeCompare(since(b.repair)))
  upcoming.sort((a, b) => a.repair.serviceDate.localeCompare(b.repair.serviceDate))
  return { attention, upcoming }
}

export function repairIssue(fields: RepairFields, earliestVisit?: string): { field: keyof RepairFields; message: string } | undefined {
  if (!fields.issue.trim()) return { field: 'issue', message: 'Enter the issue or event description.' }
  const problem = lengthIssue(fields, repairFields)
  if (problem) return problem
  if (!validDay(fields.eventDate)) return { field: 'eventDate', message: 'Enter a valid event date.' }
  if (fields.status !== undefined && !repairStatuses.includes(fields.status)) {
    return { field: 'status', message: 'Choose a listed repair status.' }
  }
  if (earliestVisit && (!fields.serviceDate || fields.serviceDate < earliestVisit)) {
    return { field: 'serviceDate', message: 'Choose today or a later service date.' }
  }
  if (fields.status === 'Scheduled' && !fields.serviceDate) {
    return { field: 'serviceDate', message: 'Enter a service date or change the repair status.' }
  }
  if (fields.serviceDate && !validDay(fields.serviceDate)) {
    return { field: 'serviceDate', message: 'Enter a valid service date.' }
  }
  if (!currencies.includes(fields.currency as Currency)) return { field: 'currency', message: 'Choose a listed currency.' }
  if (fields.cost && minorUnits(fields.cost, fields.currency as Currency) === null) {
    return { field: 'cost', message: 'Enter a nonnegative actual cost at the selected currency’s precision.' }
  }
}

export function validateRepair(fields: RepairFields) {
  return repairIssue(fields)?.message ?? ''
}
