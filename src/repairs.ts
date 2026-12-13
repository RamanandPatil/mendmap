import { displayDate, validDay, type Item } from './items'
import { currencies, minorUnits, type Currency } from './money'
import { lengthIssue } from './limits'

export const repairFields = {
  issue: '', eventDate: '', part: '', contact: '', ticket: '', serviceDate: '', outcome: '', cost: '', currency: 'INR',
}
export type RepairFields = typeof repairFields
export type Repair = RepairFields & { id: string; itemId: string }

export function itemRepairs(itemId: string, repairs: Repair[]) {
  return repairs.filter(entry => entry.itemId === itemId).sort((a, b) => b.eventDate.localeCompare(a.eventDate))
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

export function upcomingVisits(activeItems: Item[], repairs: Repair[], today: string) {
  const active = new Map(activeItems.map(item => [item.id, item]))
  const visits: { item: Item; repair: Repair }[] = []
  for (const repair of repairs) {
    if (repair.serviceDate < today) continue
    const item = active.get(repair.itemId)
    if (item) visits.push({ item, repair })
  }
  return visits.sort((a, b) => a.repair.serviceDate.localeCompare(b.repair.serviceDate))
}

export function repairIssue(fields: RepairFields): { field: keyof RepairFields; message: string } | undefined {
  if (!fields.issue.trim()) return { field: 'issue', message: 'Enter the issue or event description.' }
  const problem = lengthIssue(fields, repairFields)
  if (problem) return problem
  if (!validDay(fields.eventDate)) return { field: 'eventDate', message: 'Enter a valid event date.' }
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
