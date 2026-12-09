import { validDay } from './items'
import { currencies, minorUnits, type Currency } from './money'

export const repairFields = {
  issue: '', eventDate: '', part: '', contact: '', ticket: '', serviceDate: '', outcome: '', cost: '', currency: 'INR',
}
export type RepairFields = typeof repairFields
export type Repair = RepairFields & { id: string; itemId: string }

export function validateRepair(fields: RepairFields) {
  if (!fields.issue.trim()) return 'Enter the issue or event description.'
  if (!validDay(fields.eventDate)) return 'Enter a valid event date.'
  if (fields.serviceDate && !validDay(fields.serviceDate)) return 'Enter a valid service date.'
  if (!currencies.includes(fields.currency as Currency)) return 'Choose a listed currency.'
  if (fields.cost && minorUnits(fields.cost, fields.currency as Currency) === null) {
    return 'Enter a nonnegative actual cost at the selected currency’s precision.'
  }
  return ''
}
