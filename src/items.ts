import { lengthIssue, maxWarrantyRows } from './limits'

export const emptyFields = {
  name: '', model: '', serial: '', purchaseDate: '', channel: '', seller: '',
  warrantyEnd: '', phone: '', brand: '', part: '', coverage: '',
  email: '', website: '', serviceUrl: '', note: '',
}

export type Fields = typeof emptyFields
export type Warranty = { scope: string; term: string }
export type Maintenance = { id: string; task: string; due: string; months: number; notes: string; paused: boolean }
export type MaintenanceCompletion = { id: string; taskId: string; task: string; completed: string; notes: string }
export type Item = Fields & {
  id: string; archived: boolean; warranties: Warranty[]
  maintenance?: Maintenance[]; maintenanceHistory?: MaintenanceCompletion[]
}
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

export function maintenanceIssue(entry: Omit<Maintenance, 'id'>) {
  if (!entry.task.trim()) return { field: 'task', message: 'Enter a maintenance task.' }
  if (/[\r\n]/.test(entry.task)) return { field: 'task', message: 'Enter the maintenance task on one line.' }
  const length = lengthIssue({ task: entry.task, notes: entry.notes })
  if (length) return length
  if (!validDay(entry.due)) return { field: 'due', message: 'Enter a valid next due date.' }
  if (!Number.isSafeInteger(entry.months) || entry.months < 1) {
    return { field: 'months', message: 'Enter a positive whole number of months.' }
  }
  if (entry.months >= 9999 * 12) {
    return { field: 'months', message: 'Choose a shorter interval within the supported calendar.' }
  }
}

// Find the last day of the target month before applying the completion day.
// Use UTC for calendar arithmetic only.
export function nextMaintenanceDay(done: string, months: number) {
  const date = new Date(done + 'T00:00:00Z')
  const day = date.getUTCDate()
  date.setUTCMonth(date.getUTCMonth() + months + 1, 0)
  if (!(date.getUTCFullYear() <= 9999)) return ''
  date.setUTCDate(Math.min(day, date.getUTCDate()))
  return date.toISOString().slice(0, 10)
}

export function completionIssue(completed: string, notes: string, today: string) {
  if (!validDay(completed) || completed > today) {
    return { field: 'completed', message: 'Enter a valid completion date of today or earlier.' }
  }
  return lengthIssue({ notes })
}

export function lastCompletions(item: Item) {
  const dates = new Map<string, string>()
  for (const { taskId, completed } of item.maintenanceHistory ?? []) {
    if (completed > (dates.get(taskId) ?? '')) dates.set(taskId, completed)
  }
  return dates
}

export function dueAfterCompletion(item: Item, entry: Maintenance, completed: string) {
  if (!validDay(completed)) return ''
  const last = lastCompletions(item).get(entry.id)
  return last && completed < last ? entry.due : nextMaintenanceDay(completed, entry.months)
}

// History can outlive its schedule. Only a change to the latest day can
// offer a new reminder, and the current date may have been set manually.
export function reminderAfterCorrection(item: Item, row: MaintenanceCompletion, completed: string | null) {
  const entry = item.maintenance?.find(task => task.id === row.taskId)
  if (!entry) return
  let other = ''
  for (const record of item.maintenanceHistory ?? []) {
    if (record.taskId === row.taskId && record.id !== row.id && record.completed > other) other = record.completed
  }
  const previous = row.completed > other ? row.completed : other
  const latest = completed && completed > other ? completed : other
  const suggested = latest && latest !== previous ? nextMaintenanceDay(latest, entry.months) : ''
  return { entry, latest, suggested }
}

export function upcomingMaintenance(items: Item[]) {
  return items.flatMap(item => item.archived ? [] : (item.maintenance ?? [])
    .filter(entry => !entry.paused).map(entry => ({ item, entry })))
    .sort((a, b) => a.entry.due.localeCompare(b.entry.due))
}

const months = ['january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december']

function calendarDay(year: string, month: string, day: string) {
  const iso = [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')
  return validDay(iso) ? iso : undefined
}

function namedMonthDay(year: string, name: string, day: string) {
  const token = name === 'sept' ? 'sep' : name
  const month = months.findIndex(full => token === full || token === full.slice(0, 3))
  if (month < 0) return
  return calendarDay(year, String(month + 1), day)
}

// Only document suggestions accept printed formats. Never use the browser's
// locale to decide which number is the day.
export function documentDay(value: string): string | undefined {
  const text = value.trim().toLowerCase()
  const yearFirst = /^(\d{4})([-/])(\d{1,2})\2(\d{1,2})$/.exec(text)
  if (yearFirst) return calendarDay(yearFirst[1], yearFirst[3], yearFirst[4])

  const numeric = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4})$/.exec(text)
  if (numeric) {
    const [, first, , second, year] = numeric
    const dayFirst = calendarDay(year, second, first)
    const monthFirst = calendarDay(year, first, second)
    if (dayFirst && monthFirst && dayFirst !== monthFirst) return
    return dayFirst ?? monthFirst
  }

  const dayFirst = /^(\d{1,2})(?:\s+|-)([a-z]+)\.?(?:\s+|-)(\d{4})$/.exec(text)
  if (dayFirst) return namedMonthDay(dayFirst[3], dayFirst[2], dayFirst[1])
  const monthFirst = /^([a-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec(text)
  if (monthFirst) return namedMonthDay(monthFirst[3], monthFirst[1], monthFirst[2])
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
