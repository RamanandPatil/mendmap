// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { emptyFields } from './items'

import { readItems, saveItem } from './repository'

beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, '', '/')
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('provides a keyboard skip target without changing the route', async () => {
  render(<App />)
  await userEvent.click(screen.getByRole('link', { name: 'Skip to content' }))
  expect(document.activeElement).toBe(screen.getByRole('main'))
  expect(location.hash).toBe('')
})

it('saves a name-only item, reopens it after reload, and updates the repair summary', async () => {
  const user = userEvent.setup()
  const first = render(<App />)
  await user.click(screen.getByRole('link', { name: 'Add item' }))
  await user.type(await screen.findByLabelText('Item name (required)'), 'Fictional washing machine')
  await user.click(screen.getByRole('button', { name: 'Save item' }))
  await screen.findByRole('heading', { name: 'Request a repair' })
  expect(screen.getByText('Unknown')).toBeTruthy()
  expect(screen.queryByRole('link', { name: /555/ })).toBeNull()
  first.unmount()
  history.replaceState(null, '', '/')
  render(<App />)
  await user.click(screen.getByRole('link', { name: /Fictional washing machine/ }))
  await user.click(await screen.findByRole('link', { name: 'Edit item' }))
  await user.type(await screen.findByLabelText('Model number'), '007-A')
  await user.type(screen.getByLabelText('Support phone'), '+1 202 555 0146')
  await user.click(screen.getByText('More details'))
  await user.type(screen.getByLabelText('Part number'), 'P-01')
  await user.type(screen.getByLabelText('Warranty term 1'), '10 years on motor')
  await user.click(screen.getByRole('button', { name: 'Save item' }))
  await screen.findByText('007-A')
  expect(screen.getByText('P-01')).toBeTruthy()
  expect(screen.getByText('Unknown')).toBeTruthy()
  expect(screen.getByRole('link', { name: '+1 202 555 0146' }).getAttribute('href')).toMatch(/^tel:/)
  expect(readItems()).toHaveLength(1)
})

it('opens a fictional household, accepts sandbox edits and returns to real items', async () => {
  await saveItem({ ...emptyFields, name: 'Household oven' })
  const user = userEvent.setup()
  render(<App />)
  await user.click(screen.getByRole('button', { name: 'Explore fictional demo' }))
  expect(screen.queryByText('Household oven')).toBeNull()
  expect(screen.getByText('Kitchen kettle')).toBeTruthy()
  await user.click(screen.getByRole('link', { name: 'Add item' }))
  await user.type(await screen.findByLabelText('Item name (required)'), 'Demo toaster')
  await user.click(screen.getByRole('button', { name: 'Save item' }))
  await screen.findByRole('heading', { name: 'Demo toaster' })
  await user.click(screen.getByRole('button', { name: 'Exit demo' }))
  await screen.findByText('Household oven')
  expect(readItems().map(item => item.name)).toEqual(['Household oven'])
})

it('lists upcoming end dates in order and keeps elapsed and unknown items in the collection', async () => {
  for (const [name, warrantyEnd] of [['Later', '2099-10-01'], ['Sooner', '2099-03-01'],
    ['Elapsed', '2000-01-01'], ['Unknown date', '']]) await saveItem({ ...emptyFields, name, warrantyEnd })
  render(<App />)
  const upcoming = screen.getByRole('heading', { name: 'Upcoming warranty dates' }).parentElement!
  expect(within(upcoming).getAllByRole('link').map(el => el.textContent)).toEqual(['Sooner', 'Later'])
  expect(screen.getByText('Recorded period elapsed')).toBeTruthy()
  expect(screen.getByText('Unknown')).toBeTruthy()
})

it('shows editable repair and warranty reminders only in the fictional household', async () => {
  const user = userEvent.setup()
  render(<App />)
  const enter = () => user.click(screen.getByRole('button', { name: 'Explore fictional demo' }))
  const section = (name: string | RegExp) => within(screen.getByRole('heading', { name }).parentElement!)
  await enter()
  expect(section(/Your collection/).getByText('9')).toBeTruthy()
  expect(screen.getByText('Archived items (1)')).toBeTruthy()
  const repairs = section('Upcoming repairs')
  expect(repairs.getAllByRole('link').map(link => link.textContent)).toEqual([
    'Drawer dishwasher', 'Kitchen refrigerator', 'Cordless vacuum',
  ])
  expect(repairs.getByText(/^Today ·/)).toBeTruthy()
  const dates = section('Upcoming warranty dates')
  expect(dates.getAllByRole('link')[0].textContent).toBe('Drawer dishwasher')
  expect(dates.getByText(/^Today ·/)).toBeTruthy()
  expect(dates.queryByRole('link', { name: 'Air purifier' })).toBeNull()
  await user.click(repairs.getByRole('link', { name: 'Drawer dishwasher' }))
  await user.click(await screen.findByRole('button', { name: /Edit repair:/ }))
  fireEvent.change(screen.getByLabelText('Service date'), { target: { value: '2000-01-15' } })
  await user.click(screen.getByRole('button', { name: 'Save repair' }))
  await screen.findByText('Repair saved.')
  await user.click(screen.getByRole('link', { name: /Dashboard/ }))
  await screen.findByRole('heading', { name: 'Upcoming repairs' })
  expect(section('Upcoming repairs').queryByText('Drawer dishwasher')).toBeNull()
  expect(section('Upcoming warranty dates').getByText('Drawer dishwasher')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Exit demo' }))
  expect(screen.queryByRole('heading', { name: 'Upcoming repairs' })).toBeNull()
  expect(readItems()).toEqual([])
  await enter()
  expect(section('Upcoming repairs').getByText('Drawer dishwasher')).toBeTruthy()
})

it('archives an item, reopens its details, and returns it to upcoming dates', async () => {
  const id = await saveItem({ ...emptyFields, name: 'Fictional oven', warrantyEnd: '2099-04-01', model: '00-OV' })
  history.replaceState(null, '', '/#item/' + id)
  const user = userEvent.setup()
  render(<App />)
  await user.click(screen.getByRole('button', { name: 'Archive item' }))
  await user.click(await screen.findByText('Archived items (1)'))
  const dates = screen.getByRole('heading', { name: 'Upcoming warranty dates' }).parentElement!
  expect(within(dates).queryByRole('link')).toBeNull()
  await user.click(screen.getByRole('link', { name: 'Fictional oven' }))
  expect(await screen.findByText('00-OV')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Return to collection' }))
  await screen.findByRole('heading', { name: 'Household items' })
  expect(screen.getAllByRole('link', { name: /Fictional oven/ })).toHaveLength(2)
})

it('keeps a failed save editable and supports retry', async () => {
  history.replaceState(null, '', '/#add')
  const user = userEvent.setup()
  render(<App />)
  await user.type(screen.getByLabelText('Item name (required)'), 'Test toaster')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw Error('Quota') })
  await user.click(screen.getByRole('button', { name: 'Save item' }))
  expect(screen.getByRole('alert').textContent).toContain('Could not save')
  expect(readItems()).toHaveLength(0)
  await user.click(screen.getByRole('button', { name: 'Save item' }))
  await screen.findByRole('heading', { name: 'Test toaster' })
})
