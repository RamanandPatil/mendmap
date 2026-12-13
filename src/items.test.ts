// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { emptyFields, itemIssue, localDay, validate, warrantyIssue, warrantyStatus } from './items'
import { repairFields, repairIssue } from './repairs'

import { readItems, saveItem } from './repository'

beforeEach(() => localStorage.clear())

describe('recorded warranty period', () => {
  it('includes the local end date and elapses the following day', () => {
    const end = localDay(new Date(2028, 1, 29, 23, 59))
    expect(end).toBe('2028-02-29')
    expect(warrantyStatus('', end)).toBe('Unknown')
    expect(warrantyStatus(end, '2028-02-28')).toBe('Within recorded period')
    expect(warrantyStatus(end, end)).toBe('Within recorded period')
    expect(warrantyStatus(end, '2028-03-01')).toBe('Recorded period elapsed')
  })
})

describe('item records', () => {
  const fields = { ...emptyFields, name: 'Test washer' }
  it('checks item and repair text against the stored UTF-16 length', () => {
    const limit = 'x'.repeat(8190) + '🧰'
    const repair = { ...repairFields, issue: 'Test fault', eventDate: '2026-12-01' }
    for (const field of ['name', 'model', 'serial', 'seller', 'phone', 'brand', 'part', 'coverage', 'note']) {
      expect(itemIssue({ ...fields, [field]: limit })).toBeUndefined()
      expect(itemIssue({ ...fields, [field]: limit + 'x' })).toMatchObject({ field, message: expect.stringContaining('8,192') })
    }
    for (const field of ['issue', 'part', 'contact', 'ticket', 'outcome']) {
      expect(repairIssue({ ...repair, [field]: limit })).toBeUndefined()
      expect(repairIssue({ ...repair, [field]: limit + 'x' })).toMatchObject({ field, message: expect.stringContaining('8,192') })
    }
  })
  it('counts partial warranties and keeps the visible row index across empty pairs', () => {
    const rows = Array.from({ length: 100 }, () => ({ scope: 'Motor', term: '' }))
    const blank = { scope: ' ', term: '' }
    expect(warrantyIssue([blank, ...rows])).toBeUndefined()
    expect(warrantyIssue([blank, ...rows, { scope: '', term: '1 year' }])).toMatchObject({ row: 101, field: 'term' })
    for (const field of ['scope', 'term']) {
      const pair = { ...blank, [field]: 'x'.repeat(8192) }
      expect(warrantyIssue([blank, pair])).toBeUndefined()
      expect(warrantyIssue([blank, { ...pair, [field]: 'x'.repeat(8193) }])).toMatchObject({ row: 1, field })
    }
  })
  it('rejects invalid manual fields before writing', async () => {
    for (const invalid of [{ name: ' ' }, { website: 'ftp://example.invalid' },
      { serviceUrl: '/relative' }, { warrantyEnd: '2027-02-29' },
      { email: 'missing-address' }, { channel: 'Unknown channel' }]) {
      await expect(saveItem({ ...fields, ...invalid })).rejects.toThrow()
    }
    expect(readItems()).toEqual([])
    expect(validate({ ...fields, warrantyEnd: '2028-02-29' })).toBe('')
  })
  it('preserves separate records and detects stale edits to the same record', async () => {
    await saveItem(fields)
    const [original] = readItems()
    await saveItem({ ...fields, name: 'Second washer' })
    await saveItem({ ...fields, model: '007-A' }, original)
    await expect(saveItem({ ...fields, name: 'Stale edit' }, original)).rejects.toThrow('another tab')
    expect(readItems()).toHaveLength(2)
    expect(readItems().find(item => item.id === original.id)?.model).toBe('007-A')
  })
  it('reads missing optional fields and preserves unrecognized record versions', () => {
    localStorage.setItem('other.app', 'unrelated')
    localStorage.setItem('mendmap.item.old', JSON.stringify({ version: 1, fields: { name: 'Older item' } }))
    expect(readItems()[0]).toEqual({ ...emptyFields, name: 'Older item', id: 'old', archived: false, warranties: [] })
    const future = JSON.stringify({ version: 2, fields })
    localStorage.setItem('mendmap.item.future', future)
    expect(() => readItems()).toThrow()
    expect(localStorage.getItem('mendmap.item.future')).toBe(future)
  })
})
