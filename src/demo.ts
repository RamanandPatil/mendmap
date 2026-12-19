import { emptyFields, localDay, type Item } from './items'

import { emptyCollection, serializeRecord } from './collection'
import { collectionKey } from './repository'
import { repairFields } from './repairs'

// A separate in-memory storage area lasts for one visit to the demo.
class DemoStorage implements Storage {
  private records = new Map<string, string>()
  get length() { return this.records.size }
  key(index: number) { return [...this.records.keys()][index] ?? null }
  getItem(key: string) { return this.records.get(key) ?? null }
  setItem(key: string, value: string) { this.records.set(key, value) }
  removeItem(key: string) { this.records.delete(key) }
  clear() { this.records.clear() }
}

export function createDemo(today = new Date()) {
  const storage = new DemoStorage()
  function day(offset: number) {
    const date = new Date(today)
    date.setDate(date.getDate() + offset)
    return localDay(date)
  }
  function item(id: string, name: string, details: Partial<Omit<Item, 'id' | 'name'>>): Item {
    return { ...emptyFields, archived: false, warranties: [], ...details, id, name }
  }
  const collection = emptyCollection()
  collection.items = [
    item('demo-washer', 'Laundry washer', {
      brand: 'Fernworks', model: '007-FW', serial: '00073-AX-9281', part: 'DG-003', seller: 'Fable Home Store',
      channel: 'In store', purchaseDate: day(-337), warrantyEnd: day(28),
      warranties: [{ scope: 'Motor only', term: '10 years' }, { scope: 'Control board', term: '1 year' }],
      website: 'https://support.example.invalid', note: 'Model label is inside the door.',
    }),
    item('demo-kettle', 'Kitchen kettle', { brand: 'Alder & Ash', model: 'K-02' }),
    item('demo-dishwasher', 'Drawer dishwasher', {
      brand: 'Wrenwell', model: 'DW-40', part: 'DS-04', purchaseDate: day(-365), warrantyEnd: day(0),
      email: 'service@wrenwell.example.invalid', coverage: 'Door seals are listed separately on the warranty card.',
    }),
    item('demo-fridge', 'Kitchen refrigerator', {
      brand: 'Northwick', model: 'NF-218', seller: 'Fable Home Store', channel: 'In store',
      purchaseDate: day(-730), warrantyEnd: day(-365), warranties: [{ scope: 'Compressor', term: '5 years from purchase' }],
      phone: '+1 202 555 0146', note: 'The rating plate is behind the lower drawer.',
    }),
    item('demo-vacuum', 'Cordless vacuum', {
      brand: 'Bramble Works', model: 'BV-09', channel: 'Online', purchaseDate: day(-358),
      warrantyEnd: day(7), part: 'BR-09', serviceUrl: 'https://bramble.example.invalid/repairs',
    }),
    item('demo-lamp', 'Reading lamp', { channel: 'Other', note: 'Received as a gift. Check under the base for the model.' }),
    item('demo-mixer', 'Stand mixer', {
      brand: 'Alder & Ash', model: 'MX-05', part: 'G-05', seller: 'Copper Shelf Kitchen',
      channel: 'In store', purchaseDate: day(-120), warrantyEnd: day(245),
    }),
    item('demo-purifier', 'Air purifier', {
      maintenance: [{ id: 'filter', task: 'Check air filter', due: day(3), months: 3, notes: 'Check the replacement indicator.', paused: false }],
      maintenanceHistory: [
        { id: 'filter-check', taskId: 'filter', task: 'Check air filter', completed: day(-88), notes: 'Replaced the filter.' },
        { id: 'filter-clean', taskId: 'filter', task: 'Check air filter', completed: day(-180), notes: 'Cleaned the pre-filter.' },
      ],
      brand: 'Mossfield', model: 'MF-31', part: 'F-31', purchaseDate: day(-280),
      warranties: [{ scope: 'Fan assembly', term: '2 years' }], email: 'help@mossfield.example.invalid',
    }),
    item('demo-oven', 'Countertop oven', {
      brand: 'Copper Finch', model: 'CF-16', channel: 'Online', purchaseDate: day(-364), warrantyEnd: day(1),
      coverage: 'Keep the purchase receipt with the warranty card.',
    }),
    item('demo-fan', 'Retired desk fan', {
      archived: true, brand: 'Fernworks', model: 'FD-12', purchaseDate: day(-800), warrantyEnd: day(-435),
      note: 'Donated after the switch was replaced.',
    }),
  ]
  collection.repairs = [
    { ...repairFields, id: 'demo-visit', itemId: 'demo-washer', issue: 'Drum made a clicking sound',
      eventDate: day(-16), serviceDate: day(-12), outcome: 'Technician reseated the drum guard.', cost: '80', currency: 'USD' },
    { ...repairFields, id: 'demo-seal', itemId: 'demo-dishwasher', issue: 'Water collecting below the door',
      eventDate: day(-4), status: 'Scheduled', serviceDate: day(0), part: 'DS-04', contact: 'Support email', ticket: 'WR-104' },
    { ...repairFields, id: 'demo-fridge-visit', itemId: 'demo-fridge', issue: 'Fresh-food drawer is freezing',
      eventDate: day(-2), serviceDate: day(1), contact: 'Support phone', ticket: 'NW-218' },
    { ...repairFields, id: 'demo-brush', itemId: 'demo-vacuum', issue: 'Brush roller stops turning',
      eventDate: day(-1), serviceDate: day(5), part: 'BR-09', contact: 'Service form', ticket: 'BW-009' },
    { ...repairFields, id: 'demo-filter', itemId: 'demo-purifier', issue: 'Filter indicator stays on',
      eventDate: day(-2), status: 'Open', contact: 'Asked support for the reset procedure' },
    { ...repairFields, id: 'demo-fan-switch', itemId: 'demo-fan', issue: 'Speed switch stuck',
      eventDate: day(-90), status: 'Completed', serviceDate: day(-84), outcome: 'Switch replaced.', cost: '24', currency: 'USD' },
  ]
  storage.setItem(collectionKey, serializeRecord(collection))
  return storage
}
