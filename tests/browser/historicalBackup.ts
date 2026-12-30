import { emptyFields } from '../../src/items'
import { serializeRecord } from '../../src/collection'
import { repairFields } from '../../src/repairs'

export function historical(version: number) {
  const task = { id: 'task', task: 'Check filter', due: '2025-03-01', months: 1, paused: true, notes: 'Check' }
  const done = { id: 'done', taskId: task.id, task: task.task, completed: '2025-02-01', notes: 'Inspected' }
  const item = { ...emptyFields, id: 'oven', name: 'Fixture oven ' + version, model: '0005', part: '004',
    archived: false, serial: version === 2 ? '' : '0006', warranties: [{ scope: 'Motor', term: 'Two years' }],
    ...(version >= 5 && { maintenance: [task] }), ...(version >= 6 && { maintenanceHistory: [done] }) }
  const repair = { ...repairFields, id: 'visit', itemId: item.id, eventDate: '2025-01-01', serviceDate: '2025-01-02',
    issue: 'Noise', cost: '2.50', ...(version >= 4 && { status: 'Completed' }) }
  return JSON.parse(serializeRecord({ format: 'MendMap', version, items: [item], repairs: [repair] }))
}
