import type { compareBackup } from './backup'

export default function BackupComparison({ items, repairs, verifying }: ReturnType<typeof compareBackup> & {
  verifying?: boolean
}) {
  return <table className="restore-changes">
    <caption>{verifying ? 'Record comparison' : 'What will change'}</caption>
    <thead><tr><th scope="col">{verifying ? 'Records' : 'Change'}</th><th scope="col">Items</th><th scope="col">Repairs</th></tr></thead>
    <tbody>
      <tr><th scope="row">{verifying ? 'Only in file' : 'Added'}</th><td>{items.added}</td><td>{repairs.added}</td></tr>
      <tr><th scope="row">{verifying ? 'Different' : 'Changed'}</th><td>{items.changed}</td><td>{repairs.changed}</td></tr>
      <tr><th scope="row">{verifying ? 'Only in household' : 'Removed'}</th><td>{items.removed}</td><td>{repairs.removed}</td></tr>
      <tr><th scope="row">{verifying ? 'Identical' : 'Unchanged'}</th><td>{items.unchanged}</td><td>{repairs.unchanged}</td></tr>
    </tbody>
  </table>
}
