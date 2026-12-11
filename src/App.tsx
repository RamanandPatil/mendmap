import Link from './Link'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import Backup from './BackupPage'
import Calculator from './Calculator'
import Timeline from './Timeline'
import { needsMigration, readCollection, setArchived } from './repository'
import { createDemo } from './demo'
import type { Repair } from './repairs'
import Shell from './Shell'
import ItemForm from './ItemForm'
import { displayDate, localDay, warrantyStatus, type Item } from './items'
import './App.css'

function Status({ end, today }: { end: string; today: string }) {
  const state = !end ? 'unknown' : end < today ? 'elapsed' : 'within'
  return <span className={'status ' + state}>{warrantyStatus(end, today)}</span>
}

function reminderDate(day: string, today: string) {
  // ISO date-only strings use UTC, so a local clock change cannot shorten a calendar day here.
  const days = (Date.parse(day) - Date.parse(today)) / 86_400_000
  const when = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`
  return when + ' · ' + displayDate(day)
}

function DemoRepairs({ items, repairs, today }: { items: Item[]; repairs: Repair[]; today: string }) {
  const active = new Map(items.map(item => [item.id, item]))
  const upcoming = repairs.filter(repair => repair.serviceDate >= today && active.has(repair.itemId))
    .sort((a, b) => a.serviceDate.localeCompare(b.serviceDate))
  return <section className="sheet upcoming"><h2>Upcoming repairs</h2>
    {upcoming.length ? <ul>{upcoming.map(repair => <li key={repair.id}>
      <time dateTime={repair.serviceDate}>{reminderDate(repair.serviceDate, today)}</time>
      <Link href={'#item/' + repair.itemId}>{active.get(repair.itemId)?.name}</Link>
      <div>{repair.issue}</div>
    </li>)}</ul> : <p>Set a service date on a repair to see an upcoming visit here.</p>}
  </section>
}

function Dashboard({ items: allItems, today, demoRepairs, enterDemo }: {
  items: Item[]; today: string; demoRepairs?: Repair[]; enterDemo: () => void
}) {
  const items = allItems.filter(item => !item.archived)
  const archived = allItems.filter(item => item.archived)
  const upcoming = items.filter(item => item.warrantyEnd >= today)
    .sort((a, b) => a.warrantyEnd.localeCompare(b.warrantyEnd))
  return <>
    <div className="page-title"><div><h1 tabIndex={-1}>Household items</h1>
      <p className="hint">Your repair passports, from purchase to service.</p></div>
      <div className="actions"><Link className="button" href="#add"><span aria-hidden="true">＋ </span>Add item</Link>
        {!demoRepairs && <button className="secondary" onClick={enterDemo}>Explore fictional demo</button>}
      </div></div>
    <div className="dashboard">
      <section className="sheet collection"><h2>Your collection <span className="count">{items.length}</span></h2>
        {items.length ? <ul className="records">{items.map(item => <li key={item.id}>
          <Link href={'#item/' + item.id}><strong>{item.name}</strong><span aria-hidden="true">↗</span></Link>
          {item.model && <small>Model {item.model}</small>}
          <div className="status-line"><Status end={item.warrantyEnd} today={today} />
            {item.warrantyEnd && <time dateTime={item.warrantyEnd}>{displayDate(item.warrantyEnd)}</time>}</div>
        </li>)}</ul> : <div className="empty"><div className="paper" aria-hidden="true"><i /></div>
          <h3>{archived.length ? 'No active items' : 'Your first repair passport'}</h3><p>Add an item by name. Keep its model, warranty date, and support contacts together here.</p>
          <Link href="#add">Add your first item <span aria-hidden="true">→</span></Link></div>}
        {archived.length > 0 && <details className="more"><summary>Archived items ({archived.length})</summary>
          <ul className="records">{archived.map(item => <li key={item.id}><Link href={'#item/' + item.id}>{item.name}</Link></li>)}</ul>
        </details>}
      </section>
      <div className="dashboard-dates">
      {demoRepairs && <DemoRepairs items={items} repairs={demoRepairs} today={today} />}
      <section className="sheet upcoming"><h2>Upcoming warranty dates</h2>
        {upcoming.length ? <ul>{upcoming.map(item => <li key={item.id}>
          <time dateTime={item.warrantyEnd}>{demoRepairs ? reminderDate(item.warrantyEnd, today) : displayDate(item.warrantyEnd)}</time>
          <Link href={'#item/' + item.id}>{item.name}</Link>
        </li>)}</ul> : <p>Items with a warranty end date of today or later will appear here.</p>}
      </section>
      </div>
    </div>
  </>
}

function Detail({ item, today, onArchive, children }: { item: Item; today: string; onArchive: () => Promise<void>; children: ReactNode }) {
  const [error, setError] = useState('')
  function fact(label: string, value: ReactNode) {
    return <div><dt>{label}</dt><dd>{value || 'Not recorded'}</dd></div>
  }
  function contact(value: string, href: string) {
    return value && <Link href={href}>{value}</Link>
  }
  return <>
    <Link className="back" href="#home">← Dashboard</Link>
    <div className="page-title"><h1 tabIndex={-1}>{item.name}</h1><Link className="button" href={'#edit/' + item.id}>Edit item</Link></div>
    {item.archived && <p className="archive-label">Archived item</p>}
    <article className="sheet detail"><h2>Request a repair</h2>
      <h3>Support contacts</h3><dl>
        {fact('Phone', contact(item.phone, 'tel:' + encodeURIComponent(item.phone)))}
        {fact('Email', contact(item.email, 'mailto:' + encodeURIComponent(item.email).replace('%40', '@')))}
        {fact('Support website', contact(item.website, item.website))}
        {fact('Direct service link', contact(item.serviceUrl, item.serviceUrl))}
        {item.note && fact('Support note', item.note)}
      </dl>
      <h3>Item and purchase</h3><dl>
        {fact('Model number', item.model)}{fact('Part number', item.part)}{fact('Brand', item.brand)}
        {fact('Purchase date', item.purchaseDate && displayDate(item.purchaseDate))}
        {fact('Purchase channel', item.channel)}{fact('Seller', item.seller)}
      </dl>
      <h3>Warranty</h3><dl>
        {fact('Recorded period', <Status end={item.warrantyEnd} today={today} />)}
        {fact('Whole-item warranty end date', item.warrantyEnd && displayDate(item.warrantyEnd))}
        {fact('Coverage notes', item.coverage)}
      </dl><h4>Component warranty terms</h4>
      {item.warranties.length ? <ul className="warranties">{item.warranties.map((row, index) => <li key={index}>
        <dl>{fact('Applies to', row.scope)}{fact('Warranty term', row.term)}</dl></li>)}</ul> : <p>Not recorded</p>}
      <p className="hint">The provider confirms whether a repair qualifies for coverage.</p>
    </article>
    <div className="calculator-link"><Link href={'#compare/' + item.id}>Compare repair and replacement</Link></div>
    {children}
    <div className="actions"><button className="secondary" onClick={async () => {
      try { await onArchive(); setError('') } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update archive status.') }
    }}>{item.archived ? 'Return to collection' : 'Archive item'}</button>
      {error && <p role="alert">{error}</p>}</div>
  </>
}

function load(storage?: Storage) {
  try {
    const collection = readCollection(storage)
    return { ...collection, legacy: needsMigration(storage), items: [...collection.items].sort((a, b) => a.name.localeCompare(b.name)), error: '' }
  } catch {
    return { items: [], repairs: [], legacy: false, error: 'Could not read saved items. Check browser storage access and retry. Existing records are preserved.' }
  }
}

export default function App() {
  const [view, setView] = useState<{ route: string; demo?: Storage }>(() => ({ route: location.hash }))
  const activeView = useRef(view)
  const { route, demo } = view
  const [store, setStore] = useState(() => load())
  const [notice, setNotice] = useState({ route: '', text: '' })
  function switchHousehold() {
    setNotice({ route: '', text: '' })
    const next = demo ? undefined : createDemo()
    activeView.current = { route: '#home', demo: next }
    setView(activeView.current)
    setStore(load(next))
    location.hash = 'home'
  }
  const [today, setToday] = useState(localDay)
  const main = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const navigate = () => {
      if (activeView.current.route !== location.hash) {
        activeView.current = { ...activeView.current, route: location.hash }
        setView(activeView.current)
      }
      setNotice(previous => previous.route === location.hash ? previous : { route: '', text: '' })
    }
    const refresh = () => setStore(load(demo))
    window.addEventListener('hashchange', navigate)
    window.addEventListener('storage', refresh)
    // Reconcile any external write between the initial read and subscription.
    refresh()
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('storage', refresh)
    }
  }, [demo])
  useEffect(() => {
    const refresh = () => setToday(localDay())
    const midnight = new Date()
    midnight.setHours(24, 0, 0, 0)
    const timer = window.setTimeout(refresh, midnight.getTime() - Date.now() + 50)
    window.addEventListener('focus', refresh)
    return () => { window.clearTimeout(timer); window.removeEventListener('focus', refresh) }
  }, [today])
  const [screen, id] = route.slice(1).split('/')
  const item = store.items.find(entry => entry.id === id)
  const itemDetails = screen === 'item' && Boolean(item)
  useEffect(() => {
    const title = main.current?.querySelector('h1')
    title?.focus()
    document.title = (itemDetails ? 'Item details' : title?.textContent ?? 'Dashboard') + ' · MendMap'
  }, [route, store.error, itemDetails])
  function afterWrite(destination?: string, message = '') {
    // A Web Lock may be granted after the user leaves this screen or household.
    if (activeView.current.demo !== demo) return
    setStore(load(demo))
    if (destination && activeView.current === view && location.hash === route) {
      setNotice({ route: destination, text: message })
      location.hash = destination
    }
  }
  let page: ReactNode
  if (store.error) {
    page = <><h1 tabIndex={-1}>Browser storage</h1><p role="alert">{store.error}</p>
      <button onClick={() => setStore(load(demo))}>Retry</button></>
  } else if (screen === 'add' || screen === 'edit') {
    page = <ItemForm key={route} editing={screen === 'edit'} storage={demo} item={screen === 'edit' ? item : undefined}
      onSave={savedId => afterWrite('#item/' + savedId, 'Item saved.')} />
  } else if (screen === 'backup') {
    page = <Backup storage={demo} onRestore={() => afterWrite('#home', 'Household backup restored.')} />
  } else if (screen === 'compare' && item) {
    page = <Calculator key={item.id} item={item} />
  } else if (screen === 'item' && item) {
    page = <Detail key={item.id} item={item} today={today} onArchive={async () => {
      await setArchived(item, !item.archived, demo)
      afterWrite('#home', item.archived ? 'Item returned to collection.' : 'Item archived.')
    }}><Timeline itemId={item.id} repairs={store.repairs} storage={demo} refresh={() => afterWrite()} /></Detail>
  } else if (!screen || screen === 'home') {
    page = <><Dashboard items={store.items} today={today} demoRepairs={demo ? store.repairs : undefined} enterDemo={switchHousehold} />
      <div className="dashboard-tools"><Link href="#backup">Household backup</Link></div></>
  } else {
    page = <><h1 tabIndex={-1}>Page unavailable</h1><Link href="#home">Return to dashboard</Link></>
  }
  return <Shell mainRef={main} demo={Boolean(demo)}>{demo && <aside className="demo-banner"><span><strong>Fictional demo</strong> · Changes last until you leave.</span>
    <button className="secondary" onClick={switchHousehold}>Exit demo</button></aside>}{store.legacy && <p className="legacy-note">Reload any other open MendMap tabs before saving. Your next save upgrades this household.</p>}
    {page}<p role="status" className="notice">{route === notice.route && notice.text}</p></Shell>
}
