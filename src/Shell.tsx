import Link from './Link'
import type { ReactNode, Ref } from 'react'

export default function Shell({ children, mainRef, demo, account }: { account?: 'hosted' | 'emulator'; demo: boolean; children: ReactNode; mainRef: Ref<HTMLElement> }) {
  return <>
    <Link className="skip" href="#main" onClick={event => {
      event.preventDefault()
      document.getElementById('main')?.focus()
    }}>Skip to content</Link>
    <header><div className="bar">
      <Link className="brand" href="#home"><span className="mark" aria-hidden="true">m</span>MendMap</Link>
      <span className="local">{account === 'hosted' ? 'Private cloud household' :
        account === 'emulator' ? 'Emulator household' : demo ? 'Demo household' : 'Stored in this browser'}</span>
    </div></header>
    <main id="main" tabIndex={-1} ref={mainRef}>{children}</main>
  </>
}
