import type { ComponentProps } from 'react'

// Explicitly include links in sequential keyboard navigation on touch-enabled WebKit.
export default function Link(props: ComponentProps<'a'>) {
  return <a tabIndex={0} {...props} />
}
