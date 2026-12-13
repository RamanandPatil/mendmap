import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import DiscardDialog from './DiscardDialog'

type Decision = { leave: () => void; stay?: () => void; trigger: HTMLElement | null }
type Confirm = (leave: () => void, trigger?: HTMLElement | null, stay?: () => void) => boolean
type ReadDraft = () => string | undefined

export const DraftGuard = createContext<{
  watch: (read: ReadDraft) => () => void
  confirm: Confirm
  follow: (hash: string, link: HTMLAnchorElement) => boolean
} | null>(null)

// Compare actual controls, including programmatically applied document fields.
// Empty warranty rows do not contribute to a saved item.
function snapshot(form: HTMLFormElement) {
  const data = new FormData(form)
  const terms = data.getAll('term')
  const rows = data.getAll('scope').map((scope, i) => [String(scope), String(terms[i])])
    .filter(([scope, term]) => scope.trim() || term.trim())
  data.delete('scope')
  data.delete('term')
  return JSON.stringify([Array.from(data.entries()), rows])
}

export function useDraftForm(form: RefObject<HTMLFormElement | null>, pending: boolean) {
  const guard = useContext(DraftGuard)
  const watch = guard?.watch
  const initial = useRef<string | null>(null)
  useLayoutEffect(() => {
    const element = form.current
    if (!element || !watch || pending) return
    initial.current ??= snapshot(element)
    return watch(() => {
      const current = snapshot(element)
      const dates = element.querySelectorAll<HTMLInputElement>('input[type=date]')
      if (current !== initial.current || Array.from(dates).some(input => input.validity.badInput)) return current
    })
  }, [form, pending, watch])
  return guard?.confirm
}

export function useLeaveGuard() {
  const draft = useRef<ReadDraft>(() => undefined)
  const [decision, setDecision] = useState<Decision>()
  const watch = useCallback((read: ReadDraft) => {
    draft.current = read
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!read()) return
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => {
      window.removeEventListener('beforeunload', beforeUnload)
      draft.current = () => undefined
      setDecision(undefined)
    }
  }, [])
  const confirm = useCallback<Confirm>((leave, trigger = document.activeElement as HTMLElement, stay) => {
    if (!draft.current()) return false
    setDecision({ leave, trigger, stay })
    return true
  }, [])
  const dismiss = useCallback(() => setDecision(undefined), [])
  const dialog = decision && <DiscardDialog decide={discard => {
    dismiss()
    if (discard) decision.leave()
    else {
      decision.stay?.()
      decision.trigger?.focus()
    }
  }} />
  return { watch, confirm, dismiss, dialog, draft }
}
