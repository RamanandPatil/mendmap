import { useCallback, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'

type Issue = { message: string; field?: string; row?: number }

type Check = (element: HTMLFormElement, submitted: boolean) => Issue | undefined

export function useFormError(form: RefObject<HTMLFormElement | null>, check: Check) {
  const id = useId()
  const submitted = useRef(false)
  const [issue, setIssue] = useState<Issue & { focus?: boolean }>()
  // Show limits during editing, but only move focus after a save attempt.
  const recheck = useCallback(() => {
    if (!form.current) return
    const next = check(form.current, submitted.current)
    setIssue(previous => {
      if (!next && !previous?.field) return previous
      if (previous?.field === next?.field && previous?.row === next?.row && previous?.message === next?.message) return previous
      return next
    })
  }, [check, form])
  useLayoutEffect(() => {
    if (!issue) return
    const control = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
    if (control) {
      const details = control.closest('details')
      if (details) details.open = true
      if (issue.focus) control.focus()
    } else if (issue.focus) {
      document.getElementById(id)?.focus()
    }
  }, [form, id, issue])

  function matches(field?: string, row?: number) {
    return issue && issue.field === field && issue.row === row
  }
  return {
    recheck,
    report(problem?: Issue) {
      submitted.current = true
      setIssue(problem && { ...problem, focus: true })
    },
    attributes: (field: string, row?: number) => matches(field, row) ? { 'aria-invalid': true, 'aria-describedby': id } : {},
    message: (field?: string, row?: number) => matches(field, row) &&
      <p id={id} tabIndex={-1} className="error" role="alert">{issue?.message}</p>,
  }
}
