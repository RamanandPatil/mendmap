// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest'
import { checkFile, connectionKey, connect, type BackupHandle } from './fileBackup'
import { maxBytes } from './collection'

beforeEach(() => localStorage.clear())

it('does not read a household or open a file without an active connection', async () => {
  const latest = vi.fn(() => 'private fixture')
  expect(await checkFile(latest, true)).toEqual({})
  expect(latest).not.toHaveBeenCalled()
})

it.each(['{', 'null', '{"id":"unknown","hash":"bad"}', JSON.stringify({
  id: 'test', hash: '0'.repeat(64), written: 1e17,
})])('fails closed on damaged connection metadata %#', async raw => {
  const latest = vi.fn(() => 'private fixture')
  localStorage.setItem(connectionKey, raw)
  expect((await checkFile(latest, true)).problem).toContain('unreadable')
  expect(latest).not.toHaveBeenCalled()
  expect(localStorage.getItem(connectionKey)).toBe(raw)
})

it('rejects a non-JSON name and an oversized selection without reading or writing their contents', async () => {
  const text = vi.fn()
  const createWritable = vi.fn()
  const getFile = vi.fn(async () => ({ size: maxBytes + 1, text }))
  const handle = { name: 'sample.txt', queryPermission: async () => 'granted', getFile, createWritable }
  expect(await connect(handle as unknown as BackupHandle, '{}')).toContain('Choose a JSON file')
  expect(getFile).not.toHaveBeenCalled()
  handle.name = 'sample.json'
  expect(await connect(handle as unknown as BackupHandle, '{}')).toContain('left unchanged')
  expect(text).not.toHaveBeenCalled()
  expect(createWritable).not.toHaveBeenCalled()
  expect(localStorage.length).toBe(0)
})
