import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import type { Fields, Warranty } from './items'
import type { Suggestion } from './documentSuggestions'
import { DocumentReadError } from './documentError'

type Review = { suggestions: Suggestion[]; notes: string }
type Props = {
  current: (field: keyof Fields) => string
  apply: (fields: Partial<Fields>, warranties: Warranty[]) => void
  disabled: boolean
}

export default function DocumentImport({ current, apply, disabled }: Props) {
  const [open, setOpen] = useState(false)
  const [review, setReview] = useState<Review>()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const active = useRef<AbortController | undefined>(undefined)

  useEffect(() => () => active.current?.abort(), [])
  useLayoutEffect(() => {
    if (open) {
      if (!dialog.current?.open) dialog.current?.showModal()
      heading.current?.focus()
    }
  }, [open, review])

  function close() {
    active.current?.abort()
    active.current = undefined
    dialog.current?.close()
    setOpen(false)
    setReview(undefined)
    input.current?.focus()
  }

  async function select(file: File, trigger: HTMLInputElement) {
    active.current?.abort()
    const request = new AbortController()
    active.current = request
    input.current = trigger
    setOpen(true)
    setReview(undefined)
    setError('')
    setMessage('')
    const { signal } = request
    const timer = window.setTimeout(() => {
      close()
      setError('Reading took too long. Try fewer pages, a smaller image or manual entry.')
    }, 45_000)
    signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true })
    try {
      const { readDocument } = await import('./readDocument')
      if (signal.aborted) return
      const result = await readDocument(file, signal)
      if (signal.aborted) return
      if (!result.suggestions.length) {
        close()
        setError([result.notes, 'No recognizable fields were found. Try a clearer copy or enter details manually.'].filter(Boolean).join(' '))
        return
      }
      setReview(result)
    } catch (cause) {
      if (signal.aborted) return
      close()
      setError(cause instanceof DocumentReadError ? cause.message :
        'The document reader could not finish. Keep your draft and enter details manually, or try again when the app is available.')
    } finally {
      window.clearTimeout(timer)
    }
  }

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const fields: Partial<Fields> = {}
    const warranties: Warranty[] = []
    for (const [i, suggestion] of (review?.suggestions ?? []).entries()) {
      if (!data.has('use-' + i)) continue
      const value = String(data.get('value-' + i)).trim()
      if (!value) continue
      if (suggestion.key === 'warranties') warranties.push({ scope: String(data.get('scope-' + i)).trim(), term: value })
      else fields[suggestion.key] = value
    }
    apply(fields, warranties)
    setMessage(Object.keys(fields).length || warranties.length ? 'Selected details added to the editable form.' : 'No details applied.')
    close()
  }

  return <section className="document-import" aria-labelledby="document-import-heading">
    <h2 id="document-import-heading">Upload documents</h2>
    <p className="hint">Optional. Read a PDF, JPEG or PNG on this device, then choose what to add.</p>
    <div className="fields">{['receipt', 'warranty'].map(kind => <label key={kind}>Upload {kind}
      <input type="file" accept=".pdf,.jpeg,.jpg,.png,application/pdf,image/jpeg,image/png" disabled={disabled}
        onChange={event => {
          const trigger = event.currentTarget
          const file = trigger.files?.[0]
          trigger.value = ''
          if (file) void select(file, trigger)
        }} />
    </label>)}</div>
    <p role="status">{message}</p>
    {error && <p className="error" role="alert">{error}</p>}
    {open && <dialog ref={dialog} aria-labelledby="document-review-title" onCancel={event => {
      event.preventDefault()
      close()
    }}>
      <h2 id="document-review-title" ref={heading} tabIndex={-1}>{review ? 'Review document suggestions' : 'Reading document'}</h2>
      {review ? <form onSubmit={confirm}>
        <p className="hint">Select each detail you want to apply. You can correct the suggestion here or in the item form.</p>
        {review.notes && <p className="hint">{review.notes}</p>}
        {review.suggestions.map((row, i) => <fieldset key={i} className="terms">
          <legend>{row.label}{row.key === 'warranties' ? ' ' + (i + 1) : ''}</legend>
          <p className="document-source"><strong>Source</strong> {row.source}</p>
          {row.key !== 'warranties' && current(row.key) && <p><strong>Current value</strong> {current(row.key)}</p>}
          {row.key === 'warranties' && <label>Suggested scope<input name={'scope-' + i} defaultValue={row.value.scope} /></label>}
          <label>Suggested {row.key === 'warranties' ? 'warranty term' : row.label.toLowerCase()}
            <input name={'value-' + i} defaultValue={row.key === 'warranties' ? row.value.term : row.value}
              type={row.key === 'purchaseDate' || row.key === 'warrantyEnd' ? 'date' : 'text'} maxLength={8192} />
          </label>
          <label className="document-choice"><input type="checkbox" name={'use-' + i} />
            {row.key !== 'warranties' && current(row.key) ? 'Replace current ' : 'Use '}{row.label.toLowerCase()}
          </label>
        </fieldset>)}
        <div className="actions"><button type="submit">Apply selected details</button>
          <button type="button" className="secondary" onClick={close}>Cancel import</button></div>
      </form> : <><p role="status">Reading on this device. Scanned pages and photos can take longer.</p>
        <button type="button" className="secondary" onClick={close}>Cancel import</button></>}
    </dialog>}
  </section>
}
