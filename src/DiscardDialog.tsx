import { useLayoutEffect, useRef } from 'react'

export default function DiscardDialog({ decide }: { decide: (discard: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  function finish(discard: boolean) {
    dialog.current?.close()
    decide(discard)
  }
  useLayoutEffect(() => {
    const element = dialog.current!
    if (!element.open) element.showModal()
    element.querySelector('button')?.focus()
    return () => element.close()
  }, [])
  return <dialog ref={dialog} aria-labelledby="discard-title" aria-describedby="discard-description"
    onCancel={event => { event.preventDefault(); finish(false) }}>
    <h2 id="discard-title">Discard unsaved changes?</h2>
    <p className="hint" id="discard-description">Your changes haven’t been saved. Leaving now will discard them.</p>
    <div className="actions">
      <button type="button" onClick={() => finish(false)}>Keep editing</button>
      <button type="button" className="secondary" onClick={() => finish(true)}>Discard changes</button>
    </div>
  </dialog>
}
