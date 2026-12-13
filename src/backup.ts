import { decodeCollection, maxBytes, serializeRecord, type Collection } from './collection'
import { localDay } from './items'
import { readCollection } from './repository'

export async function inspectBackup(file: File): Promise<Collection> {
  if (file.size > maxBytes) throw new Error('Choose a JSON backup of 2 MiB or less.')
  const reader = new FileReader()
  const raw = await new Promise<string>((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read the selected file. Choose it again.'))
    reader.readAsText(file, 'UTF-8')
  })
  let value: unknown
  try { value = JSON.parse(raw) } catch { throw new Error('Choose a valid MendMap JSON backup.') }
  return decodeCollection(value)
}

export function downloadBackup(demo?: Storage) {
  const data = serializeRecord(readCollection(demo))
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json;charset=utf-8' }))
  const link = document.createElement('a')
  try {
    link.href = url
    link.download = (demo ? 'mendmap-demo-' : 'mendmap-') + localDay() + '.json'
    document.body.append(link)
    link.click()
  } finally {
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
