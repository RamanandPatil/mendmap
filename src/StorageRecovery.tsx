import { useState } from 'react'
import type { HouseholdReadError } from './repository'

export default function StorageRecovery({ error, retry }: { error: HouseholdReadError; retry: () => void }) {
  const [attempts, setAttempts] = useState(0)
  const blocked = error.reason === 'access'
  return <div className="recovery">
    <h1 tabIndex={-1}>{blocked ? 'Browser storage unavailable' : 'Saved records unavailable'}</h1>
    <div className="sheet">
      <p role="alert">{error.message}</p>
      <p className="notice"><strong>Do not clear MendMap site data.</strong> This browser profile may hold your only copy.</p>
      <h2>Try opening your household again</h2>
      {blocked
        ? <p>In this browser’s settings, allow this site to store data. Return to the same site address and browser profile, then choose Retry.</p>
        : <p>Choose Retry to read the records again. If a newer version of MendMap saved them, open that version at the same site address in this browser profile.</p>}
      <button type="button" onClick={() => {
        setAttempts(count => count + 1)
        retry()
      }}>Retry</button>
      <p role="status" className="hint">{attempts > 0 && <span key={attempts}>Still unable to open this household. MendMap hasn’t changed any records.</span>}</p>
      <details className="more">
        <summary>Recover from a JSON backup</summary>
        <p>Keep this profile intact. MendMap has no cloud copy. A backup can only recover records it contains.</p>
        <ol>
          <li>Open MendMap in a separate browser profile with site storage enabled. Use a version that supports your backup.</li>
          <li>Outside the demo, open <strong>Household backup</strong> and select <strong>Choose backup file</strong>. Pick your saved MendMap JSON file.</li>
          <li>Check that <strong>Current household</strong> shows 0 items and 0 repairs and that the incoming counts look right. If unsure, choose <strong>Cancel</strong>.</li>
          <li>Choose <strong>Replace household</strong> only when ready. This replaces all records in that profile for this site. Check your items and repairs after reloading.</li>
        </ol>
      </details>
    </div>
  </div>
}
