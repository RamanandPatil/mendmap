import { emptyFields, localDay, saveItem } from './items'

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

export function createDemo() {
  const storage = new DemoStorage()
  const end = new Date()
  end.setDate(end.getDate() + 28)
  saveItem({ ...emptyFields, name: 'Laundry washer', brand: 'Fernworks', model: '007-FW',
    seller: 'Fable Home Store', channel: 'In store', warrantyEnd: localDay(end),
    website: 'https://support.example.invalid' }, undefined, storage)
  saveItem({ ...emptyFields, name: 'Kitchen kettle', brand: 'Alder & Ash', model: 'K-02' }, undefined, storage)
  return storage
}
