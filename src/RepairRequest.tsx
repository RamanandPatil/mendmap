import { useLayoutEffect, useRef, useState } from 'react'
import { displayDate, type Item } from './items'
import { requestDetails, requestMessage, type Repair } from './repairs'

type Source = { item: Item; repairs: Repair[] }

export default function RepairRequest({ item, repairs }: Source) {
  const trigger = useRef<HTMLButtonElement>(null)
  // Keep the reviewed values stable if another tab edits the household.
  const [source, setSource] = useState<Source>()
  return <>
    <button ref={trigger} className="secondary" aria-haspopup="dialog"
      onClick={() => setSource({ item, repairs })}>Prepare repair request</button>
    {source && <RequestDialog {...source} close={() => {
      setSource(undefined)
      trigger.current?.focus()
    }} />}
  </>
}

function RequestDialog({ item, repairs, close }: Source & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const [repair, setRepair] = useState<Repair>()
  const [selected, setSelected] = useState<string[]>([])
  const [edits, setEdits] = useState<string>()
  const [status, setStatus] = useState('')
  const [copying, setCopying] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const { fields, extra } = requestDetails(item, repair)
  const included = [...fields, ...extra].filter(([label]) => selected.includes(label))
  const generated = requestMessage(item.name, included, repair?.issue)
  const message = edits ?? generated

  useLayoutEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
    heading.current?.focus()
  }, [])

  function dismiss() {
    dialog.current?.close()
    close()
  }

  function choices(rows: string[][]) {
    return rows.map(([label, value]) => <label key={label} className="request-choice">
      <input type="checkbox" checked={selected.includes(label)} onChange={event => {
        setSelected(event.target.checked ? [...selected, label] : selected.filter(key => key !== label))
        setStatus('')
      }} />
      <span>{label}<small>{value}</small></span>
    </label>)
  }

  async function copy() {
    if (!message.trim()) {
      setInvalid(true)
      editor.current?.focus()
      return
    }
    setCopying(true)
    setStatus('Copying…')
    try {
      await navigator.clipboard.writeText(message)
      setStatus('Message copied. Paste it where you want to send it.')
    } catch {
      editor.current?.focus()
      editor.current?.select()
      setStatus('Could not copy automatically. Use your device’s Copy command on the selected text.')
    } finally {
      setCopying(false)
    }
  }

  return <dialog className="request-dialog" ref={dialog} aria-labelledby="request-title"
    onCancel={event => { event.preventDefault(); dismiss() }}>
    <h2 id="request-title" ref={heading} tabIndex={-1}>Prepare repair request</h2>
    <p className="hint">Choose details, then edit the message. Copying won’t send it or change your records.</p>
    <fieldset disabled={copying || edits !== undefined}>
      <legend>Include in message</legend>
      {repairs.length > 0 && <label>Saved issue
        <select value={repair?.id ?? ''} onChange={event => {
          const next = repairs.find(entry => entry.id === event.target.value)
          const base = requestDetails(item)
          const itemLabels = new Set([...base.fields, ...base.extra].map(([label]) => label))
          setSelected(selected.filter(key => itemLabels.has(key)))
          setRepair(next)
          setStatus('')
        }}>
          <option value="">No saved issue</option>
          {repairs.map(entry => <option key={entry.id} value={entry.id}>{displayDate(entry.eventDate)} · {entry.issue}</option>)}
        </select>
      </label>}
      {fields.length > 0 && <div className="request-options">{choices(fields)}</div>}
      {extra.length > 0 && <details><summary>Other saved details</summary>
        <div className="request-options">{choices(extra)}</div>
      </details>}
      {!repairs.length && !fields.length && !extra.length && <p>Describe the issue in the message below.</p>}
    </fieldset>
    <label>Message
      <textarea rows={9} ref={editor} value={message} readOnly={copying} spellCheck={false}
        aria-invalid={invalid} aria-describedby={invalid ? 'message-error' : undefined}
        onChange={event => {
          const value = event.target.value
          setEdits(value === generated ? undefined : value)
          setStatus('')
          setInvalid(false)
        }} />
    </label>
    {invalid && <p id="message-error" role="alert" className="error">Enter a message before copying.</p>}
    {edits !== undefined && <button className="secondary reset-message" disabled={copying} onClick={() => {
      setEdits(undefined)
      setStatus('')
      setInvalid(false)
      heading.current?.focus()
    }}>Discard edits and change details</button>}
    <div className="actions">
      <button disabled={copying} onClick={copy}>Copy message</button>
      <button className="secondary" onClick={dismiss}>Close</button>
    </div>
    <p className="notice" role="status">{status}</p>
  </dialog>
}
