import { expect, test } from '@playwright/test'

test('temporary CI failure probe', async ({ page }) => {
  await page.goto('/')
  expect(await page.title()).toBe('Deliberately incorrect title for CI verification')
})
