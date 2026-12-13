import { useMemo, useState, type ReactNode } from 'react'
import type { compareBackup } from './backup'
import { describeRecords, type Records } from './backupDetails'
import type { RecoveryTarget } from './repository'

const restoreLabels = { added: 'Added', changed: 'Changed', removed: 'Removed', unchanged: 'Unchanged' }
const verifyLabels = { added: 'Only in file', changed: 'Different', removed: 'Only in household', unchanged: 'Identical' }
const pageSize = 10

export type RecoveryAction = (target: RecoveryTarget) => ReactNode

function Differences({ records, labels, recovery }: {
  records: Records; labels: typeof restoreLabels; recovery?: RecoveryAction
}) {
  const rows = useMemo(() => describeRecords(records), [records])
  const [filter, setFilter] = useState('differences')
  const [page, setPage] = useState(0)
  const [expanded, setExpanded] = useState('')
  const filtered = rows.filter(row => filter === 'differences' ? row.status !== 'unchanged' : row.status === filter)
  const start = page * pageSize
  function go(next: number) {
    setPage(next)
    setExpanded('')
  }
  return <div className="difference-list">
    <label>Show records
      <select value={filter} onChange={event => { setFilter(event.target.value); go(0) }}>
        <option value="differences">All differences</option>
        {Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
    <p className="hint" role="status" aria-label="Records shown">{filtered.length
      ? 'Showing ' + (start + 1) + '–' + Math.min(start + pageSize, filtered.length) + ' of ' + filtered.length
      : 'No records in this group.'}</p>
    {filtered.length > pageSize && <div className="file-actions">
      <button className="secondary" disabled={!page} onClick={() => go(page - 1)}>Previous</button>
      <button className="secondary" disabled={start + pageSize >= filtered.length} onClick={() => go(page + 1)}>Next</button>
    </div>}
    <ul>{filtered.slice(start, start + pageSize).map((row, i) => {
      const key = row.kind + row.id
      const open = expanded === key
      return <li key={key}>
        <button className="secondary record-toggle" aria-expanded={open} onClick={() => setExpanded(open ? '' : key)}>
          <span>{start + i + 1}. {row.kind} · {labels[row.status]}</span>
          <strong>{row.title}</strong>
          <span>{row.context}</span>
        </button>
        {open && <div className="record-fields">
          <p className="hint">Record ID {row.id}</p>
          <table className="restore-changes">
            <caption>{row.status === 'changed' ? 'Changed fields' : 'Record details'}</caption>
            <thead><tr><th scope="col">Field</th><th scope="col">Current household</th><th scope="col">Backup</th></tr></thead>
            <tbody>{row.fields().map(field => <tr key={field.label}>
              <th scope="row">{field.label}</th>
              <td>{field.current || <em>{row.status === 'added' ? 'Absent' : 'Blank'}</em>}</td>
              <td>{field.incoming || <em>{row.status === 'removed' ? 'Absent' : 'Blank'}</em>}</td>
            </tr>)}</tbody>
          </table>
          {row.status === 'added' && recovery?.(row)}
        </div>}
      </li>
    })}</ul>
  </div>
}

export default function BackupComparison({ items, repairs, verifying, records, recovery }: ReturnType<typeof compareBackup>['counts'] & {
  verifying?: boolean; records?: Records; recovery?: RecoveryAction
}) {
  const [open, setOpen] = useState(false)
  const labels = verifying ? verifyLabels : restoreLabels
  const different = items.added + items.removed + items.changed + repairs.added + repairs.removed + repairs.changed
  return <>
    <table className="restore-changes">
      <caption>{verifying ? 'Record comparison' : 'What will change'}</caption>
      <thead><tr><th scope="col">{verifying ? 'Records' : 'Change'}</th><th scope="col">Items</th><th scope="col">Repairs</th></tr></thead>
      <tbody>
        <tr><th scope="row">{labels.added}</th><td>{items.added}</td><td>{repairs.added}</td></tr>
        <tr><th scope="row">{labels.changed}</th><td>{items.changed}</td><td>{repairs.changed}</td></tr>
        <tr><th scope="row">{labels.removed}</th><td>{items.removed}</td><td>{repairs.removed}</td></tr>
        <tr><th scope="row">{labels.unchanged}</th><td>{items.unchanged}</td><td>{repairs.unchanged}</td></tr>
      </tbody>
    </table>
    {records && different > 0 && <div className="backup-details">
      <button className="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Hide differences' : 'View differences'}
      </button>
      {open && <Differences records={records} labels={labels} recovery={verifying ? undefined : recovery} />}
    </div>}
  </>
}
