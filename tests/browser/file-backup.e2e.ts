import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { emptyCollection, serializeRecord } from '../../src/collection'
import { emptyFields } from '../../src/items'
import { repairFields } from '../../src/repairs'

const sample = { ...emptyCollection(), items: [{
  ...emptyFields, id: 'oven', name: 'Sample oven', model: '007', archived: false, warranties: [],
}] }

// Select only a disposable, origin-private test file. The handle, IndexedDB,
// writable stream and Web Locks are supplied by the browser.
async function setup(page: Page, browserName: string) {
  test.skip(browserName !== 'chromium', 'Direct file updates require the desktop file picker. WebKit uses manual backup.')
  await page.context().addInitScript(() => {
    Object.defineProperty(window, 'showOpenFilePicker', { configurable: true, value: async () => {
      if (sessionStorage.getItem('cancel')) throw new DOMException('Canceled', 'AbortError')
      const folder = await navigator.storage.getDirectory()
      return [await folder.getFileHandle('sample.json', { create: true })]
    } })
    Object.defineProperty(FileSystemFileHandle.prototype, 'queryPermission', {
      configurable: true, value: async () => sessionStorage.getItem('permission') ?? 'granted',
    })
    Object.defineProperty(FileSystemFileHandle.prototype, 'requestPermission', {
      configurable: true, value: async () => {
        sessionStorage.removeItem('permission')
        return 'granted'
      },
    })
  })
  await page.goto('/#backup')
  await page.evaluate(data => localStorage.setItem('mendmap.collection', JSON.stringify(data)), sample)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Household backup' })).toBeFocused()
}

async function contents(page: Page) {
  // Keep the file snapshot readable while an automatic replacement is queued.
  return page.evaluate(() => navigator.locks.request('mendmap.file', { mode: 'shared' }, async () => {
    const file = await (await navigator.storage.getDirectory()).getFileHandle('sample.json')
    return (await file.getFile()).text()
  }))
}

async function put(page: Page, text: string) {
  await page.evaluate(async text => {
    const handle = await (await navigator.storage.getDirectory()).getFileHandle('sample.json', { create: true })
    const stream = await handle.createWritable()
    await stream.write(text)
    await stream.close()
  }, text)
}

async function link(page: Page) {
  await page.getByRole('button', { name: 'Connect JSON file' }).press('Enter')
  await expect(page.getByText('Backup up to date')).toBeVisible()
  await expect(page.getByText('sample.json', { exact: false })).toBeVisible()
}

test('confirmed item recovery updates the connected file with the combined household', async ({ page, browserName }) => {
  await setup(page, browserName)
  await link(page)
  const item = { ...sample.items[0], id: 'second', model: '008' }
  await page.getByLabel('Choose backup file').setInputFiles({
    name: 'older.json', mimeType: 'application/json', buffer: Buffer.from(serializeRecord({ ...sample, items: [item] })),
  })
  await page.getByRole('button', { name: 'View differences' }).click()
  await page.getByRole('button', { name: /Item · Added.*Sample oven/ }).click()
  await page.getByRole('button', { name: 'Recover this item' }).click()
  await expect(page.getByRole('dialog')).toContainText('0 linked repairs')
  expect(await contents(page)).toBe(serializeRecord(sample))
  await page.getByRole('button', { name: 'Confirm recovery' }).click()
  await expect.poll(() => contents(page)).toBe(serializeRecord({ ...sample, items: [...sample.items, item] }))
})

test('a connected file receives only the confirmed repair and keeps the current item', async ({ page, browserName }) => {
  await setup(page, browserName)
  await link(page)
  const visit = { ...repairFields, id: 'visit', itemId: 'oven', issue: 'Loose handle', eventDate: '2026-06-01' }
  const backup = { ...sample, items: [{ ...sample.items[0], model: 'older' }], repairs: [visit, { ...visit, id: 'other' }] }
  await page.getByLabel('Choose backup file').setInputFiles({
    name: 'older.json', mimeType: 'application/json', buffer: Buffer.from(serializeRecord(backup)),
  })
  await page.getByRole('button', { name: 'View differences' }).click()
  await page.getByRole('button', { name: /Repair · Added.*Loose handle/ }).first().click()
  await page.getByRole('button', { name: 'Recover this repair' }).click()
  expect(await contents(page)).toBe(serializeRecord(sample))
  await page.getByRole('button', { name: 'Confirm recovery' }).click()
  await expect.poll(() => contents(page)).toBe(serializeRecord({ ...sample, repairs: [visit] }))
})

test('maintenance saves reach the connected file and keep repairs separate', async ({ page, browserName }) => {
  await setup(page, browserName)
  await link(page)
  await page.goto('/#item/oven')
  await page.getByRole('button', { name: 'Add task' }).click()
  await page.getByLabel('Task name').fill('Inspect seal')
  await page.getByLabel('Next due date').fill('2030-06-01')
  await page.getByRole('button', { name: 'Save task' }).click()
  await expect.poll(() => contents(page)).toContain('Inspect seal')
  await page.getByRole('button', { name: /Mark done: Inspect seal/ }).click()
  await page.getByLabel('Completion date').fill('2024-01-31')
  await page.getByLabel('Completion notes').fill('Seal intact')
  await page.getByRole('dialog').getByRole('button', { name: 'Mark done' }).click()
  await expect.poll(() => contents(page)).toContain('Seal intact')
  const saved = JSON.parse(await contents(page))
  expect(saved.items[0].maintenance[0]).toMatchObject({ due: '2024-02-29', months: 1, paused: false })
  expect(saved.items[0].maintenanceHistory[0]).toMatchObject({ completed: '2024-01-31', notes: 'Seal intact' })
  expect(saved.repairs).toEqual([])
  expect(saved).toEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!)))
  await page.getByRole('button', { name: /Edit completion 1/ }).click()
  await page.getByLabel('Completion notes').fill('Seal replaced')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect.poll(() => contents(page)).toContain('Seal replaced')
  await page.getByRole('button', { name: /Delete completion 1/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete completion' }).click()
  await expect.poll(() => contents(page)).not.toContain('maintenanceHistory')
  expect(JSON.parse(await contents(page)).items[0].maintenance).toEqual(saved.items[0].maintenance)
})

test('automatic file backup survives reload, sibling saves and demo isolation', async ({ page, context, browserName }) => {
  await setup(page, browserName)
  await page.evaluate(() => sessionStorage.setItem('permission', 'prompt'))
  await link(page)
  expect(await contents(page)).toBe(serializeRecord(sample))
  await expect(page.getByText(/Last confirmed write/)).toBeVisible()
  await page.reload()
  await expect(page.getByText('Backup up to date')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  const sibling = await context.newPage()
  await sibling.goto('/#edit/oven')
  await sibling.getByLabel('Serial number').fill('0009-X')
  await sibling.getByRole('button', { name: 'Save item' }).click()
  await expect.poll(() => contents(page)).toContain('0009-X')
  await sibling.getByRole('button', { name: 'Log repair' }).click()
  await sibling.getByLabel('Issue or event (required)').fill('Sample fault')
  await sibling.getByRole('button', { name: 'Save repair' }).click()
  await expect.poll(() => contents(page)).toContain('Sample fault')
  await sibling.getByRole('button', { name: 'Archive item' }).click()
  await expect.poll(() => contents(page)).toContain('"archived":true')
  const before = await contents(page)
  await sibling.getByRole('button', { name: 'Explore fictional demo' }).click()
  await sibling.getByRole('link', { name: 'Add item', exact: true }).click()
  await sibling.getByLabel('Item name (required)').fill('Demo only')
  await sibling.getByRole('button', { name: 'Save item' }).click()
  await expect(sibling.getByRole('heading', { name: 'Demo only' })).toBeVisible()
  await expect(sibling.getByText('Backup up to date')).toHaveCount(0)
  expect(await contents(page)).toBe(before)
  await page.getByRole('button', { name: 'Disconnect file' }).click()
  await expect(page.getByText(/File disconnected/)).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Connect JSON file' })).toBeVisible()
  await page.getByLabel('Choose backup file').setInputFiles({
    name: 'sample.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(sample)),
  })
  await page.getByRole('button', { name: 'Replace household' }).click()
  await expect(page.getByText('Household backup restored.')).toBeVisible()
  expect(await contents(page)).toBe(before)
})

test('automatic file backup detects external edits and preserves browser saves', async ({ page, browserName }) => {
  await setup(page, browserName)
  await put(page, JSON.stringify(sample))
  await link(page)
  const external = JSON.stringify({ ...sample, items: [{ ...sample.items[0], model: '008' }] })
  await put(page, external)
  await page.goto('/#edit/oven')
  await page.getByLabel('Model number').fill('009')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByText(/file changed outside MendMap/)).toBeVisible()
  await expect(page.getByText('009', { exact: true })).toBeVisible()
  await page.reload()
  await page.getByRole('link', { name: 'Manage backup' }).click()
  await page.getByRole('button', { name: 'Retry backup' }).click()
  await expect(page.getByText(/file changed outside MendMap/)).toBeVisible()
  expect(await contents(page)).toBe(external)
})

test('automatic file backup checks before connecting, restores explicitly and retries permission', async ({ page, browserName }) => {
  await setup(page, browserName)
  const file = JSON.stringify({ ...sample, items: [{ ...sample.items[0], name: 'Recovered oven' }] })
  await put(page, file)
  await page.getByRole('button', { name: 'Connect JSON file' }).click()
  await expect(page.getByText(/does not match your household/)).toBeVisible()
  expect(await contents(page)).toBe(file)
  await page.getByLabel('Choose backup file').setInputFiles({
    name: 'sample.json', mimeType: 'application/json', buffer: Buffer.from(file),
  })
  await expect(page.getByRole('button', { name: 'Replace household' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(JSON.stringify(sample))
  await page.getByRole('button', { name: 'Replace household' }).click()
  await page.getByRole('link', { name: 'Household backup' }).click()
  await link(page)
  await page.evaluate(() => sessionStorage.setItem('permission', 'prompt'))
  await page.goto('/#add')
  await page.getByLabel('Item name (required)').fill('Sample kettle')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByText(/File access needs permission/)).toBeVisible()
  expect(await contents(page)).toBe(file)
  await page.getByRole('link', { name: 'Manage backup' }).click()
  await page.getByRole('button', { name: 'Retry backup' }).click()
  await expect(page.getByText('Backup up to date')).toBeVisible()
  expect(await contents(page)).toContain('Sample kettle')
})

test('automatic file backup leaves canceled, denied and invalid selections untouched', async ({ page, browserName }) => {
  await setup(page, browserName)
  const connect = page.getByRole('button', { name: 'Connect JSON file' })
  await page.evaluate(() => sessionStorage.setItem('cancel', '1'))
  await connect.click()
  await expect(page.getByText('File selection canceled.')).toBeVisible()
  await page.evaluate(() => {
    sessionStorage.removeItem('cancel')
    sessionStorage.setItem('permission', 'denied')
  })
  await put(page, 'PRIVATE SAMPLE invalid file')
  await connect.click()
  await expect(page.getByText(/Allow read and write access/)).toBeVisible()
  await page.evaluate(() => sessionStorage.removeItem('permission'))
  await connect.click()
  await expect(page.getByText(/does not match your household/)).toBeVisible()
  await expect(page.locator('body')).not.toContainText('PRIVATE SAMPLE')
  expect(await contents(page)).toBe('PRIVATE SAMPLE invalid file')
  expect(await page.evaluate(() => localStorage.getItem('mendmap.file'))).toBeNull()
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(JSON.stringify(sample))
})

test('automatic file backup aborts a staged conflict and verifies a later retry after a disk failure', async ({ page, browserName }) => {
  await setup(page, browserName)
  await link(page)
  const before = await contents(page)
  const metadata = await page.evaluate(() => localStorage.getItem('mendmap.file'))
  await page.evaluate(() => {
    const write = FileSystemWritableFileStream.prototype.write
    const original = FileSystemFileHandle.prototype.getFile
    let staged = false
    FileSystemWritableFileStream.prototype.write = async function (data) {
      if (sessionStorage.getItem('failure')) throw new DOMException('Private disk error', 'QuotaExceededError')
      await write.call(this, data)
      staged = true
    }
    FileSystemFileHandle.prototype.getFile = async function () {
      if (staged) {
        staged = false
        FileSystemFileHandle.prototype.getFile = original
        return new File(['external edit'], 'sample.json')
      }
      return original.call(this)
    }
  })
  await page.goto('/#edit/oven')
  await page.getByLabel('Model number').fill('0002')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByText(/file changed outside MendMap/)).toBeVisible()
  expect(await contents(page)).toBe(before)
  await page.getByRole('link', { name: 'Manage backup' }).click()
  await page.evaluate(() => sessionStorage.setItem('failure', '1'))
  await page.getByRole('button', { name: 'Retry backup' }).click()
  await expect(page.getByText(/Could not verify the backup/)).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('mendmap.file'))).toBe(metadata)
  expect(await contents(page)).toBe(before)
  await page.evaluate(() => sessionStorage.removeItem('failure'))
  await page.getByRole('button', { name: 'Retry backup' }).click()
  await expect(page.getByText('Backup up to date')).toBeVisible()
  expect(await contents(page)).toContain('0002')
})

test('automatic file backup follows confirmed replacements and reconnects after browser data loss', async ({ page, browserName }) => {
  await setup(page, browserName)
  await link(page)
  const restored = serializeRecord({ ...sample, items: [{ ...sample.items[0], name: 'Updated oven' }] })
  const connection = await page.evaluate(() => localStorage.getItem('mendmap.file'))
  await page.getByRole('button', { name: 'Verify backup' }).click()
  const dialog = page.getByRole('dialog', { name: 'Verify backup' })
  await dialog.getByLabel('Choose file to verify').setInputFiles({
    name: 'different.json', mimeType: 'application/json', buffer: Buffer.from(restored),
  })
  await expect(dialog.getByRole('status')).toHaveText('Valid but different')
  await dialog.getByRole('button', { name: 'Close' }).click()
  expect(await contents(page)).toBe(serializeRecord(sample))
  expect(await page.evaluate(() => localStorage.getItem('mendmap.file'))).toBe(connection)
  const restore = async () => {
    await page.getByLabel('Choose backup file').setInputFiles({
      name: 'sample.json', mimeType: 'application/json', buffer: Buffer.from(restored),
    })
    await expect(page.getByText(/Any connected backup file/)).toBeVisible()
    await page.getByRole('button', { name: 'Replace household' }).click()
    await expect(page.getByText('Household backup restored.')).toBeVisible()
  }
  await restore()
  await expect.poll(() => contents(page)).toBe(restored)
  await page.evaluate(async () => {
    await navigator.locks.request('mendmap.file', () => localStorage.clear())
  })
  await page.reload()
  await page.getByRole('link', { name: 'Household backup' }).click()
  await page.getByRole('button', { name: 'Connect JSON file' }).click()
  await expect(page.getByText(/does not match your household/)).toBeVisible()
  expect(await contents(page)).toBe(restored)
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await restore()
  await page.getByRole('link', { name: 'Household backup' }).click()
  await link(page)
  expect(await contents(page)).toBe(restored)
})

test('manual JSON controls remain available without a file picker', async ({ page, browserName }) => {
  if (browserName === 'chromium') {
    await page.addInitScript(() => Object.defineProperty(window, 'showOpenFilePicker', { value: undefined }))
  }
  await page.goto('/#backup')
  await expect(page.getByText(/Direct file updates are unavailable/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Connect JSON file' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Download JSON backup' })).toBeEnabled()
  await expect(page.getByLabel('Choose backup file')).toBeEnabled()
})
