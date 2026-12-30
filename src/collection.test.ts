import { expect, it, vi } from 'vitest'
import { decodeCollection, emptyCollection, serializeRecord } from './collection'
import { emptyFields } from './items'

it('captures exactly the validated UTF-8 receipt including leading zeroes and omitted serial', () => {
  const value = emptyCollection()
  value.items.push({ ...emptyFields, id: 'lamp', name: 'Lampe 💡', model: '0006', archived: false, warranties: [] })
  const capture = vi.fn()
  const restored = decodeCollection(value, capture)
  const json = serializeRecord(restored)
  expect(json).toContain('"model":"0006"')
  expect(json).not.toContain('"serial"')
  expect(capture).toHaveBeenCalledExactlyOnceWith(json, new TextEncoder().encode(json))
})

it('does not supply receipt bytes for an invalid household', () => {
  const capture = vi.fn()
  expect(() => decodeCollection({ ...emptyCollection(), items: [null] }, capture)).toThrow()
  expect(capture).not.toHaveBeenCalled()
})
