import { lengthIssue, maxWarrantyRows } from './limits'

export const emptyFields = {
  name: '', model: '', serial: '', purchaseDate: '', channel: '', seller: '',
  warrantyEnd: '', phone: '', brand: '', part: '', coverage: '',
  email: '', website: '', serviceUrl: '', note: '',
}

export type Fields = typeof emptyFields
export type Warranty = { scope: string; term: string }
export type Item = Fields & { id: string; archived: boolean; warranties: Warranty[] }
export const channels = ['Online', 'In store', 'Other']

export function searchItems(items: Item[], query: string) {
  const text = query.trim().toLowerCase()
  if (!text) return items
  return items.filter(item => [item.name, item.brand, item.model, item.serial, item.part]
    .some(value => value.toLowerCase().includes(text)))
}

export function validDay(day: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !day.startsWith('0000') && localDay(new Date(day + 'T12:00:00')) === day
}

export function localDay(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear().toString().padStart(4, '0')}-${month}-${day}`
}

export function warrantyStatus(end: string, today = localDay()) {
  if (!end) return 'Unknown'
  return end < today ? 'Recorded period elapsed' : 'Within recorded period'
}

export function displayDate(day: string) {
  return new Date(day + 'T12:00:00').toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

function validWebAddress(value: string) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) && Boolean(url.hostname)
  } catch {
    return false
  }
}

export function filledWarranty(row: Warranty) {
  return Boolean(row.scope.trim() || row.term.trim())
}

export function warrantyIssue(rows: Warranty[]) {
  let filled = 0
  for (const [row, pair] of rows.entries()) {
    if (!filledWarranty(pair)) continue
    filled++
    if (filled > maxWarrantyRows) return {
      field: pair.scope.trim() ? 'scope' : 'term', row,
      message: `Warranty row ${row + 1} exceeds the limit of ${maxWarrantyRows} filled rows. Clear or remove a filled row.`,
    }
    const problem = lengthIssue(pair)
    if (problem) return { ...problem, row }
  }
}

export function itemIssue(fields: Fields): { field: keyof Fields; message: string } | undefined {
  if (!fields.name.trim()) return { field: 'name', message: 'Enter an item name.' }
  const problem = lengthIssue(fields, emptyFields)
  if (problem) return problem
  if (/[\r\n]/.test(fields.serial)) {
    return { field: 'serial', message: 'Enter a serial number on one line.' }
  }
  for (const field of ['purchaseDate', 'warrantyEnd'] as const) {
    if (fields[field] && !validDay(fields[field])) return { field, message: 'Enter a valid calendar date.' }
  }
  if (fields.channel && !channels.includes(fields.channel)) return { field: 'channel', message: 'Choose a listed purchase channel.' }
  for (const field of ['website', 'serviceUrl'] as const) {
    if (fields[field] && !validWebAddress(fields[field])) return {
      field, message: 'Enter a support website or direct service link beginning with https:// or http://.',
    }
  }
  if (fields.email && !/^[^\s@?#,;]+@[^\s@?#,;]+$/.test(fields.email)) {
    return { field: 'email', message: 'Enter a single support email address.' }
  }
}

export function validate(fields: Fields) {
  return itemIssue(fields)?.message ?? ''
}
