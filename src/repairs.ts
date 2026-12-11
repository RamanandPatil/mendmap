import { validDay } from './items'
import { currencies, minorUnits, type Currency } from './money'

export const repairFields = {
  issue: '', eventDate: '', part: '', contact: '', ticket: '', serviceDate: '', outcome: '', cost: '', currency: 'INR',
}
export type RepairFields = typeof repairFields
export type Repair = RepairFields & { id: string; itemId: string }

export function repairIssue(fields: RepairFields): { field: keyof RepairFields; message: string } | undefined {
  if (!fields.issue.trim()) return { field: 'issue', message: 'Enter the issue or event description.' }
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
