import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { emptyCollection, serializeRecord } from '../../src/collection'
import { emptyFields } from '../../src/items'
import { repairFields } from '../../src/repairs'

const sample = { ...emptyCollection(), items: [{
  ...emptyFields, id: 'dryer', name: 'Test dryer', serial: '0003', archived: true,
  warranties: [{ scope: 'Motor', term: 'Two years' }],
}], repairs: [{ ...repairFields, id: 'repair', itemId: 'dryer', issue: 'Vibration', eventDate: '2026-01-01' }] }

function historyPanel(page: Page) {
  return page.getByRole('region', { name: 'Backup history' })
}

async function setup(page: Page) {
  await page.goto('/#backup')
  await page.evaluate(data => localStorage.setItem('mendmap.collection', data), serializeRecord(sample))
  await page.reload()
  const history = historyPanel(page)
  await expect(history.getByText('Off', { exact: true })).toBeVisible()
  const enable = history.getByRole('button', { name: 'Turn on history' })
  await expect(enable).toBeEnabled()
  await enable.press('Enter')
  await expect(history.getByText('No snapshots yet.')).toBeVisible()
  return history
}

async function selectEmpty(page: Page) {
  await page.getByLabel('Choose backup file').setInputFiles({
    name: 'empty.json', mimeType: 'application/json', buffer: Buffer.from(serializeRecord(emptyCollection())),
  })
  await expect(page.getByText('This backup will empty the household.')).toBeVisible()
}

const household = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))

test('recover one repair from history into an archived item and keep the pre-recovery household', async ({ page }) => {
  const history = await setup(page)
  await history.getByRole('button', { name: 'Save snapshot' }).click()
  await expect(history.getByRole('listitem')).toHaveCount(1)
  const newer = { ...sample, items: [{ ...sample.items[0], name: 'Renamed dryer' }],
    repairs: [{ ...sample.repairs[0], id: 'later', issue: 'Door latch', eventDate: '2026-02-12' }] }
  await page.evaluate(data => localStorage.setItem('mendmap.collection', data), serializeRecord(newer))
  await history.getByRole('button', { name: /Preview snapshot/ }).press('Enter')
  await page.getByRole('button', { name: 'View differences' }).press('Enter')
  await page.getByRole('button', { name: /Repair · Added.*Vibration/ }).press('Enter')
  await page.keyboard.press('Tab')
  const trigger = page.getByRole('button', { name: 'Recover this repair' })
  await expect(trigger).toBeFocused()
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Recover this repair?' })
  await expect(dialog.getByRole('heading')).toBeFocused()
  await expect(dialog).toContainText('Renamed dryer · Archived')
  await expect(dialog.getByText('Not recorded')).toHaveCount(3)
  await expect(dialog).toContainText('recovery snapshot')
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(history.getByRole('listitem')).toHaveCount(1)
  expect(await household(page)).toEqual(newer)
  await trigger.press('Enter')
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Confirm recovery' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Repair recovered.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Renamed dryer' })).toBeFocused()
  await page.reload()
  await expect(page.locator('.timeline h3')).toHaveText(['Door latch', 'Vibration'])
  expect(await household(page)).toEqual({ ...newer, repairs: [...newer.repairs, ...sample.repairs] })
  await page.goto('/#backup')
  await expect(history.getByRole('listitem')).toHaveCount(2)
  await history.getByRole('button', { name: /Preview snapshot 1 / }).click()
  await expect(page.getByRole('row', { name: 'Removed 0 1' })).toBeVisible()
  await expect(page.getByRole('row', { name: 'Unchanged 1 1' })).toBeVisible()
})

test('recover a missing archived item from history and retain the newer household and a recovery copy', async ({ page }) => {
  const history = await setup(page)
  await history.getByRole('button', { name: 'Save snapshot' }).click()
  await expect(history.getByRole('listitem')).toHaveCount(1)
  const newer = { ...sample, items: [{ ...sample.items[0], id: 'other', serial: '0008', archived: false }],
    repairs: [{ ...sample.repairs[0], id: 'later', itemId: 'other' }] }
  await page.evaluate(data => localStorage.setItem('mendmap.collection', data), serializeRecord(newer))
  await history.getByRole('button', { name: /Preview snapshot/ }).press('Enter')
  await page.getByRole('button', { name: 'View differences' }).press('Enter')
  await page.getByRole('button', { name: /Item · Added.*Test dryer/ }).press('Enter')
  await page.keyboard.press('Tab')
  const trigger = page.getByRole('button', { name: 'Recover this item' })
  await expect(trigger).toBeFocused()
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Recover this item?' })
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await expect(dialog).toContainText('Test dryer · Archived')
  await expect(dialog).toContainText('1 linked repair')
  await expect(dialog).toContainText('recovery snapshot')
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  expect(await household(page)).toEqual(newer)
  await expect(history.getByRole('listitem')).toHaveCount(1)
  await trigger.press('Enter')
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Confirm recovery' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Item recovered with all linked repairs.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Test dryer' })).toBeFocused()
  await page.reload()
  await expect(page.getByText('Archived item', { exact: true })).toBeVisible()
  await expect(page.getByText('0003')).toBeVisible()
  expect(await household(page)).toEqual({ ...sample, items: [...newer.items, ...sample.items],
    repairs: [...newer.repairs, ...sample.repairs] })
  await page.goto('/#backup')
  await expect(history.getByRole('listitem')).toHaveCount(2)
  await history.getByRole('button', { name: /Preview snapshot 1 / }).click()
  await expect(page.getByRole('row', { name: 'Removed 1 1' })).toBeVisible()
  await expect(page.getByRole('row', { name: 'Unchanged 1 1' })).toBeVisible()
})

test('a confirmed replacement keeps a downloadable recovery snapshot and restores it through review', async ({ page }) => {
  const history = await setup(page)
  await selectEmpty(page)
  await page.getByRole('link', { name: 'Cancel' }).click()
  await page.getByRole('link', { name: 'Household backup' }).click()
  await expect(history.getByText('No snapshots yet.')).toBeVisible()
  await selectEmpty(page)
  await page.getByRole('button', { name: 'Replace household' }).click()
  await expect(page.getByText('Household backup restored.')).toBeVisible()
  await page.reload()
  await page.getByRole('link', { name: 'Household backup' }).click()
  await expect(history.getByText('1 item · 1 repair')).toBeVisible()
  const download = page.waitForEvent('download')
  await history.getByRole('button', { name: /Download snapshot/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^mendmap-snapshot-.*\.json$/)
  const parts = []
  for await (const part of await file.createReadStream()) parts.push(part)
  expect(JSON.parse(Buffer.concat(parts).toString())).toEqual(sample)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])

  await history.getByRole('button', { name: /Preview snapshot/ }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Review replacement' })).toBeFocused()
  await expect(page.getByRole('row', { name: 'Added 1 1' })).toBeVisible()
  expect(await household(page)).toEqual(emptyCollection())
  await page.keyboard.press('Tab')
  const view = page.getByRole('button', { name: 'View differences' })
  await expect(view).toBeFocused()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: /Item · Added.*Test dryer/ }).press('Enter')
  await expect(page.getByRole('row', { name: 'Serial number Absent 0003' })).toBeVisible()
  await page.getByRole('button', { name: 'Hide differences' }).press('Enter')
  await expect(page.getByText('0003')).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Replace household' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Household backup restored.')).toBeVisible()
  await page.reload()
  expect(await household(page)).toEqual(sample)
  await page.getByRole('link', { name: 'Household backup' }).click()
  await expect(history.getByRole('listitem')).toHaveCount(2)
  await expect(history.getByRole('listitem').first()).toContainText('0 items · 0 repairs')
})

test('history retains five distinct saves, stays isolated from the demo and supports confirmed deletion while off', async ({ page }) => {
  const history = await setup(page)
  const save = history.getByRole('button', { name: 'Save snapshot' })
  for (let i = 1; i <= 6; i++) {
    await page.evaluate(data => localStorage.setItem('mendmap.collection', data), serializeRecord({
      ...sample, repairs: Array.from({ length: i }, (_, n) => ({ ...sample.repairs[0], id: 'repair-' + n })),
    }))
    await save.click()
    await expect(history.getByRole('listitem').first()).toContainText(i + (i === 1 ? ' repair' : ' repairs'))
  }
  await save.click()
  await expect(save).toBeEnabled()
  await expect(history.getByRole('listitem')).toHaveCount(5)
  await expect(history.getByRole('listitem').last()).toContainText('2 repairs')
  await page.getByRole('link', { name: /Dashboard/ }).click()
  await page.getByRole('button', { name: 'Explore fictional demo' }).click()
  await page.getByRole('link', { name: 'Household backup' }).click()
  await expect(history).toHaveCount(0)
  await selectEmpty(page)
  await page.getByRole('button', { name: 'Replace household' }).click()
  await page.getByRole('button', { name: 'Exit demo' }).click()
  await page.getByRole('link', { name: 'Household backup' }).click()
  await expect(history.getByRole('listitem').first()).toContainText('6 repairs')
  await history.getByRole('button', { name: 'Turn off history' }).click()
  await expect(save).toHaveCount(0)
  const remove = history.getByRole('button', { name: /Delete snapshot 1 / })
  await remove.press('Enter')
  await expect(page.getByRole('button', { name: 'Keep snapshot' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(remove).toBeFocused()
  await expect(history.getByRole('listitem')).toHaveCount(5)
  await remove.click()
  await page.getByRole('button', { name: 'Delete permanently' }).click()
  await expect(history.getByRole('listitem')).toHaveCount(4)
  await selectEmpty(page)
  await page.getByRole('button', { name: 'Replace household' }).click()
  await expect(page.getByText('Household backup restored.')).toBeVisible()
  await page.getByRole('link', { name: 'Household backup' }).click()
  await expect(history.getByRole('listitem')).toHaveCount(4)
  await expect(history.getByRole('listitem').first()).toContainText('5 repairs')
})

test('an aborted snapshot transaction prevents replacement, preserves earlier copies and allows retry', async ({ page }) => {
  const history = await setup(page)
  await history.getByRole('button', { name: 'Save snapshot' }).click()
  await expect(history.getByRole('listitem')).toHaveCount(1)
  const edited = { ...sample, repairs: [] }
  await page.evaluate(data => {
    localStorage.setItem('mendmap.collection', data)
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args)
      if (this.name === 'snapshots') {
        IDBObjectStore.prototype.put = put
        this.transaction.abort()
      }
      return request
    }
  }, serializeRecord(edited))
  await selectEmpty(page)
  const replace = page.getByRole('button', { name: 'Replace household' })
  await replace.click()
  await expect(page.getByRole('alert')).toContainText('Replacement stopped')
  expect(await household(page)).toEqual(edited)
  await expect(history.getByRole('listitem')).toHaveCount(1)
  await replace.click()
  await expect(page.getByText('Household backup restored.')).toBeVisible()
  await page.getByRole('link', { name: 'Household backup' }).click()
  await expect(history.getByRole('listitem')).toHaveCount(2)
})

test('a sibling deletion invalidates a snapshot before replacement', async ({ page, context }) => {
  const history = await setup(page)
  await history.getByRole('button', { name: 'Save snapshot' }).click()
  await page.evaluate(data => localStorage.setItem('mendmap.collection', data), serializeRecord(emptyCollection()))
  await history.getByRole('button', { name: /Preview snapshot/ }).click()
  const sibling = await context.newPage()
  await sibling.goto('/#backup')
  await historyPanel(sibling).getByRole('button', { name: /Delete snapshot/ }).click()
  await sibling.getByRole('button', { name: 'Delete permanently' }).click()
  await expect(history.getByRole('listitem')).toHaveCount(0)
  await page.getByRole('button', { name: 'Replace household' }).click()
  await expect(page.getByRole('alert')).toContainText('no longer available')
  await expect(page.getByRole('button', { name: 'Replace household' })).toHaveCount(0)
  expect(await household(page)).toEqual(emptyCollection())
})

test('failed household write restores all five prior copies, including the selected oldest snapshot', async ({ page }) => {
  const history = await setup(page)
  const save = history.getByRole('button', { name: 'Save snapshot' })
  for (let i = 1; i <= 5; i++) {
    await page.evaluate(data => localStorage.setItem('mendmap.collection', data), serializeRecord({
      ...sample, items: [{ ...sample.items[0], serial: '0' + i }],
    }))
    await save.click()
    await expect(history.getByRole('listitem')).toHaveCount(i)
  }
  await page.evaluate(data => {
    localStorage.setItem('mendmap.collection', data)
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'mendmap.collection') {
        Storage.prototype.setItem = set
        throw new DOMException('Simulated storage limit', 'QuotaExceededError')
      }
      set.call(this, key, value)
    }
  }, serializeRecord(emptyCollection()))
  await history.getByRole('button', { name: /Preview snapshot 5 / }).click()
  const replace = page.getByRole('button', { name: 'Replace household' })
  await replace.click()
  await expect(page.getByRole('alert')).toContainText('Could not save to this browser')
  expect(await household(page)).toEqual(emptyCollection())
  await replace.click()
  await expect(page.getByText('Household backup restored.')).toBeVisible()
  expect((await household(page)).items[0].serial).toBe('01')
  await page.getByRole('link', { name: 'Household backup' }).click()
  await expect(history.getByRole('listitem')).toHaveCount(5)
  await expect(history.getByRole('listitem').first()).toContainText('0 items · 0 repairs')
})
