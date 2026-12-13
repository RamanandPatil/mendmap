import { useContext, type ComponentProps } from 'react'
import { DraftGuard } from './DraftGuard'

// Explicitly include links in sequential keyboard navigation on touch-enabled WebKit.
export default function Link({ onClick, ...props }: ComponentProps<'a'>) {
  const guard = useContext(DraftGuard)
  return <a tabIndex={0} {...props} onClick={event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    onClick?.(event)
    if (!event.defaultPrevented && props.href?.startsWith('#') && props.href !== location.hash &&
      guard?.follow(props.href, event.currentTarget)) {
      event.preventDefault()
    }
  }} />
}
