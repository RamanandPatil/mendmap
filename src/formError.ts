import { useId, useLayoutEffect, useState, type RefObject } from 'react'

export function useFormError(form: RefObject<HTMLFormElement | null>) {
  const id = useId()
  const [issue, setIssue] = useState<{ message: string; field?: string }>()
  useLayoutEffect(() => {
    if (!issue) return
    const elements = form.current?.elements
    const control = issue.field ? elements?.namedItem(issue.field) : null
    if (control instanceof HTMLElement) {
      const details = control.closest('details')
      if (details) details.open = true
      control.focus()
    } else {
      document.getElementById(id)?.focus()
    }
  }, [form, id, issue])

  return {
    issue, id, setIssue,
    attributes: (field: string) => issue?.field === field ? { 'aria-invalid': true, 'aria-describedby': id } : {},
  }
}
