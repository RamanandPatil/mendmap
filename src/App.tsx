import Link from './Link'
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { DraftGuard, useLeaveGuard } from './DraftGuard'
import Backup from './BackupPage'
import { FileStatusLine } from './FileBackupPanel'
import { useFileBackup } from './useFileBackup'
import Calculator from './Calculator'
import MaintenancePanel from './MaintenancePanel'
import RepairRequest from './RepairRequest'
import Timeline, { RepairEditor, RepairSpending, type QuickAction } from './Timeline'
import { type AccountStorage, HouseholdReadError, readHousehold, setArchived } from './repository'
import StorageRecovery from './StorageRecovery'
import { createDemo } from './demo'
import { dashboardRepairs, defaultSpendingFilters, itemRepairs, type Repair } from './repairs'
import { SpendingOverview, SpendingReport } from './SpendingReport'
import Shell from './Shell'
import ItemForm from './ItemForm'
import { displayDate, localDay, searchItems, warrantyStatus, type Item } from './items'
import './App.css'

function Status({ end, today }: { end: string; today: string }) {
  const state = !end ? 'unknown' : end < today ? 'elapsed' : 'within'
  return <span className={'status ' + state}>{warrantyStatus(end, today)}</span>
}

function reminderDate(day: string, today: string) {
  // ISO date-only strings use UTC, so a local clock change cannot shorten a calendar day here.
  const days = (Date.parse(day) - Date.parse(today)) / 86_400_000
  const when = days < 0 ? `Visit date passed · ${-days} ${days === -1 ? 'day' : 'days'} ago`
    : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`
  return when + ' · ' + displayDate(day)
}

function RepairLists({ items, repairs, today, storage, refresh }: {
  items: Item[]; repairs: Repair[]; today: string; storage?: Storage; refresh: () => void
}) {
  const { attention, upcoming } = dashboardRepairs(items, repairs, today)
  const [editing, setEditing] = useState<{ repair: Repair; name: string; action: QuickAction }>()
  const [message, setMessage] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const outcome = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    if (!editing && trigger.current) {
      const target = trigger.current.isConnected ? trigger.current : message ? outcome.current : heading.current
      target?.focus()
      trigger.current = null
    }
  }, [editing, message])
  function repairDetails(item: Item, repair: Repair) {
    const ticket = repair.ticket && 'Ticket ' + repair.ticket
    const date = repair.status === 'Open' ? repair.eventDate : repair.serviceDate
    const context = [item.name, repair.issue, ticket, displayDate(date)].filter(Boolean).join(' · ')
    function button(action: QuickAction) {
      return <button className="secondary" aria-label={action + ': ' + context} onClick={event => {
        trigger.current = event.currentTarget
        setMessage('')
        setEditing({ repair, name: item.name, action })
      }}>{action}</button>
    }
    return <>
      <Link href={'#item/' + item.id}>{item.name}</Link>
      <div>{repair.issue}</div>
      {ticket && <small>{ticket}</small>}
      <div className="repair-actions">
        {button('Reschedule')}{button('Mark completed')}
        <Link href={'#item/' + item.id + '/repair/' + repair.id} aria-label={'View details: ' + context}>View details</Link>
      </div>
    </>
  }
  return <>
    <p ref={outcome} role="status" tabIndex={-1} className="repair-result">{message}</p>
    {editing && <RepairEditor quick={editing} original={editing.repair} itemId={editing.repair.itemId} storage={storage}
      close={saved => {
        if (saved) {
          refresh()
          setMessage(editing.action === 'Reschedule' ? 'Repair rescheduled.' : 'Repair marked completed.')
        }
        setEditing(undefined)
      }} />}
    {attention.length > 0 && <section className="sheet upcoming attention" aria-labelledby="attention-heading">
      <h2 id="attention-heading">Needs attention</h2>
      <ul>{attention.map(({ item, repair }) => <li key={repair.id}>
        {repair.status === 'Open'
          ? <time dateTime={repair.eventDate}>Open · {displayDate(repair.eventDate)}</time>
          : <time dateTime={repair.serviceDate}>{reminderDate(repair.serviceDate, today)}</time>}
        {repairDetails(item, repair)}
      </li>)}</ul>
    </section>}
    <section className="sheet upcoming" aria-labelledby="upcoming-repairs">
      <h2 ref={heading} tabIndex={-1} id="upcoming-repairs">Upcoming repairs</h2>
      {upcoming.length ? <ul>{upcoming.map(({ item, repair }) => <li key={repair.id}>
        <time dateTime={repair.serviceDate}>{reminderDate(repair.serviceDate, today)}</time>
        {repairDetails(item, repair)}
      </li>)}</ul> : <p>Set a repair’s service date to today or later and choose Scheduled to see it here.</p>}
    </section>
  </>
}

function ItemCollection({ items, today }: { items: Item[]; today: string }) {
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const searching = Boolean(query.trim())
  const matches = searchItems(items, query)
  const active = matches.filter(item => !item.archived)
  const archived = matches.filter(item => item.archived)
  function record(item: Item) {
    const details = [
      searching && item.brand, item.model && 'Model ' + item.model,
      searching && item.serial && 'Serial ' + item.serial, searching && item.part && 'Part ' + item.part,
    ].filter(Boolean).join(' · ')
    return <li key={item.id}>
      <Link href={'#item/' + item.id} aria-describedby={details ? 'details-' + item.id : undefined}>
        <strong>{item.name}</strong><span aria-hidden="true">↗</span>
      </Link>
      {details && <small id={'details-' + item.id}>{details}</small>}
      {!item.archived && <div className="status-line"><Status end={item.warrantyEnd} today={today} />
        {item.warrantyEnd && <time dateTime={item.warrantyEnd}>{displayDate(item.warrantyEnd)}</time>}</div>}
    </li>
  }
  return <section className="sheet collection" aria-labelledby="collection-heading">
    <h2 id="collection-heading">Your collection <span className="count">{active.length}</span></h2>
    {(items.length > 0 || query) && <div className="collection-search">
      <label htmlFor="item-search">Search items</label>
      <div className="search-controls">
        <input id="item-search" ref={input} type="search" autoComplete="off" spellCheck={false}
          aria-describedby="search-hint" value={query} onChange={event => setQuery(event.target.value)} />
        {query && <button type="button" className="secondary" aria-label="Clear search" onClick={() => {
          setQuery('')
          input.current?.focus()
        }}>Clear</button>}
      </div>
      <p id="search-hint">Search by name, brand, model, serial or part number.</p>
      <p role="status">{searching && (matches.length
        ? `${active.length} active · ${archived.length} archived`
        : 'No matching items. Try another name or number.')}</p>
    </div>}
    {active.length > 0 && <ul className="records">{active.map(record)}</ul>}
    {!searching && !active.length && <div className="empty"><div className="paper" aria-hidden="true"><i /></div>
      <h3>{archived.length ? 'No active items' : 'Your first repair passport'}</h3><p>Add an item by name. Keep its model, warranty date, and support contacts together here.</p>
      <Link href="#add">Add your first item <span aria-hidden="true">→</span></Link></div>}
    {archived.length > 0 && <details className="more" key={searching ? 'matches' : 'archive'} open={searching}>
      <summary>Archived items ({archived.length})</summary>
      <ul className="records">{archived.map(record)}</ul>
    </details>}
  </section>
}

function Dashboard({ items: allItems, today, repairs, demo, refresh, enterDemo, children }: {
  items: Item[]; today: string; repairs: Repair[]; demo?: Storage; refresh: () => void; enterDemo: () => void; children: ReactNode
}) {
  const items = allItems.filter(item => !item.archived)
  const upcoming = items.filter(item => item.warrantyEnd >= today)
    .sort((a, b) => a.warrantyEnd.localeCompare(b.warrantyEnd))
  return <>
    <div className="page-title"><div><h1 tabIndex={-1}>Household items</h1>
      <p className="hint">Your repair passports, from purchase to service.</p></div>
      <div className="actions"><Link className="button" href="#add"><span aria-hidden="true">＋ </span>Add item</Link>
        {!demo && <button className="secondary" onClick={enterDemo}>Explore fictional demo</button>}
      </div></div>
    {children}
    <div className="dashboard">
      <ItemCollection key={demo ? 'demo' : 'household'} items={allItems} today={today} />
      <div className="dashboard-dates">
      <RepairLists key={demo ? 'demo' : 'household'} items={items} repairs={repairs} today={today} storage={demo} refresh={refresh} />
      <MaintenancePanel key={demo ? 'demo-tasks' : 'tasks'} items={items} today={today} storage={demo} refresh={refresh} />
      <section className="sheet upcoming"><h2>Upcoming warranty dates</h2>
        {upcoming.length ? <ul>{upcoming.map(item => <li key={item.id}>
          <time dateTime={item.warrantyEnd}>{demo ? reminderDate(item.warrantyEnd, today) : displayDate(item.warrantyEnd)}</time>
          <Link href={'#item/' + item.id}>{item.name}</Link>
        </li>)}</ul> : <p>Items with a warranty end date of today or later will appear here.</p>}
      </section>
      </div>
    </div>
    <SpendingOverview items={allItems} repairs={repairs} />
  </>
}

function Detail({ item, repairs, today, onArchive, children, itemPath }: {
  itemPath: string
  item: Item; repairs: Repair[]; today: string; onArchive: () => Promise<void>; children: ReactNode
}) {
  const [error, setError] = useState('')
  const guard = useContext(DraftGuard)
  async function archive() {
    try {
      await onArchive()
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update archive status.')
    }
  }
  function fact(label: string, value: ReactNode) {
    return <div><dt>{label}</dt><dd>{value || 'Not recorded'}</dd></div>
  }
  function contact(value: string, href: string) {
    return value && <Link href={href}>{value}</Link>
  }
  return <>
    {itemPath.endsWith('/spending') ? <Link className="back" href="#spending">← Household spending</Link>
      : <Link className="back" href="#home">← Dashboard</Link>}
    <div className="page-title"><h1 tabIndex={-1}>{item.name}</h1><Link className="button" href={'#edit/' + itemPath}>Edit item</Link></div>
    {item.archived && <p className="archive-label">Archived item</p>}
    <article className="sheet detail">
      <div className="section-head"><h2>Request a repair</h2><RepairRequest item={item} repairs={repairs} /></div>
      <h3>Support contacts</h3><dl>
        {fact('Phone', contact(item.phone, 'tel:' + encodeURIComponent(item.phone)))}
        {fact('Email', contact(item.email, 'mailto:' + encodeURIComponent(item.email).replace('%40', '@')))}
        {fact('Support website', contact(item.website, item.website))}
        {fact('Direct service link', contact(item.serviceUrl, item.serviceUrl))}
        {item.note && fact('Support note', item.note)}
      </dl>
      <h3>Item and purchase</h3><dl>
        {fact('Model number', item.model)}{fact('Serial number', item.serial)}
        {fact('Part number', item.part)}{fact('Brand', item.brand)}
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
    <div className="calculator-link"><Link href={'#compare/' + itemPath}>Compare repair and replacement</Link></div>
    {children}
    <div className="actions"><button className="secondary" onClick={event => {
      if (!guard?.confirm(archive, event.currentTarget)) void archive()
    }}>{item.archived ? 'Return to collection' : 'Archive item'}</button>
      {error && <p role="alert">{error}</p>}</div>
  </>
}

function load(storage?: Storage) {
  try {
    const { collection, legacy } = readHousehold(storage)
    return { ...collection, legacy, items: [...collection.items].sort((a, b) => a.name.localeCompare(b.name)), error: undefined }
  } catch (cause) {
    const error = cause instanceof HouseholdReadError ? cause : new HouseholdReadError('access')
    return { items: [], repairs: [], legacy: false, error }
  }
}

export default function App({ account, hosted = false }: { account?: AccountStorage; hosted?: boolean } = {}) {
  const [view, setView] = useState<{ route: string; demo?: Storage }>(() => ({ route: location.hash, demo: account }))
  const activeView = useRef(view)
  const { route, demo } = view
  const [store, setStore] = useState(() => load(account))
  const [spendingFilters, setSpendingFilters] = useState(defaultSpendingFilters)
  const fileBackup = useFileBackup(Boolean(demo || store.error))
  const [notice, setNotice] = useState({ route: '', text: '' })
  const { watch, confirm, dismiss, dialog, draft } = useLeaveGuard()
  const position = useRef<number>(history.state?.mendmapPosition ?? 0)
  const commitRoute = useCallback(() => {
    const route = location.hash
    if (activeView.current.route !== route) {
      activeView.current = { ...activeView.current, route }
      setView(activeView.current)
    }
    setNotice(previous => previous.route === route ? previous : { route: '', text: '' })
  }, [])
  function follow(hash: string, link: HTMLAnchorElement) {
    return confirm(() => {
      location.hash = hash
      commitRoute()
    }, link)
  }
  function switchHousehold() {
    if (account) return
    setSpendingFilters(defaultSpendingFilters)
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
    // A hash traversal has already moved the history cursor. Remember the
    // entry number so Keep editing can undo Back or Forward without adding a visit.
    if (history.state?.mendmapPosition == null) {
      history.replaceState({ ...history.state, mendmapPosition: position.current }, '')
    }
    const navigate = () => {
      const previous = position.current
      const target = history.state?.mendmapPosition ?? previous + 1
      if (history.state?.mendmapPosition == null) {
        history.replaceState({ ...history.state, mendmapPosition: target }, '')
      }
      const accept = () => {
        position.current = target
        commitRoute()
      }
      const stay = () => {
        if (previous !== target) history.go(previous - target)
        else history.replaceState(history.state, '', location.pathname + location.search + activeView.current.route)
      }
      if (location.hash !== activeView.current.route && confirm(accept, undefined, stay)) return
      dismiss()
      accept()
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [commitRoute, confirm, dismiss])
  useLayoutEffect(() => {
    const refresh = () => setStore(load(demo))
    window.addEventListener('storage', refresh)
    // Reconcile any external write between the initial read and subscription.
    refresh()
    return () => window.removeEventListener('storage', refresh)
  }, [demo])
  useEffect(() => {
    const refresh = () => setToday(localDay())
    const midnight = new Date()
    midnight.setHours(24, 0, 0, 0)
    const timer = window.setTimeout(refresh, midnight.getTime() - Date.now() + 50)
    window.addEventListener('focus', refresh)
    return () => { window.clearTimeout(timer); window.removeEventListener('focus', refresh) }
  }, [today])
  const [screen, id, origin, entryId] = route.slice(1).split('/')
  const itemPath = id + (origin === 'spending' ? '/spending' : '')
  const item = store.items.find(entry => entry.id === id)
  const itemDetails = screen === 'item' && Boolean(item)
  useEffect(() => {
    const title = main.current?.querySelector('h1')
    const prefix = origin === 'maintenance' ? 'maintenance-task-' : origin === 'repair' ? 'repair-' : ''
    const target = itemDetails && prefix && entryId ? document.getElementById(prefix + entryId) : null
    const heading = target ?? title
    heading?.focus()
    if (target) target.scrollIntoView?.({ block: 'center' })
    document.title = (itemDetails ? 'Item details' : title?.textContent ?? 'Dashboard') + ' · MendMap'
  }, [route, store.error?.reason, itemDetails, origin, entryId])
  function afterWrite(destination?: string, message = '') {
    // A Web Lock may be granted after the user leaves this screen or household.
    if (activeView.current.demo !== demo) return
    setStore(load(demo))
    if (destination && activeView.current === view && location.hash === route) {
      setNotice({ route: destination, text: message })
      location.hash = destination
      commitRoute()
    }
  }
  let page: ReactNode
  const backupStatus = !demo && !store.error && <FileStatusLine status={fileBackup.status} shortcut />
  if (store.error) {
    page = <StorageRecovery key={store.error.reason} error={store.error} retry={() => setStore(load(demo))} />
  } else if (screen === 'add' || screen === 'edit') {
    page = <ItemForm key={route} editing={screen === 'edit'} storage={demo} item={screen === 'edit' ? item : undefined}
      cancel={screen === 'edit' ? '#item/' + itemPath : '#home'}
      onSave={savedId => afterWrite('#item/' + (screen === 'edit' ? itemPath : savedId), 'Item saved.')} />
  } else if (screen === 'spending') {
    page = <SpendingReport items={store.items} repairs={store.repairs} filters={spendingFilters} change={setSpendingFilters} />
  } else if (screen === 'backup' && !account) {
    page = <Backup storage={demo} fileBackup={fileBackup} onRestore={result => {
      if (!result) return afterWrite('#home', 'Household backup restored.')
      const message = result.kind === 'Repair' ? 'Repair recovered.' : 'Item recovered with all linked repairs.'
      afterWrite('#item/' + result.itemId, message)
    }} />
  } else if (screen === 'compare' && item) {
    page = <Calculator key={item.id} item={item} back={'#item/' + itemPath} />
  } else if (screen === 'item' && item) {
    const repairs = itemRepairs(item.id, store.repairs)
    page = <Detail key={item.id} item={item} repairs={repairs} today={today} itemPath={itemPath} onArchive={async () => {
      const editor = draft.current
      const approved = editor()
      await setArchived(item, !item.archived, demo)
      // A repair may have been started or changed while archive waited for a lock.
      const current = draft.current()
      if (current && (editor !== draft.current || current !== approved)) return afterWrite()
      afterWrite('#home', item.archived ? 'Item returned to collection.' : 'Item archived.')
    }}>
      <RepairSpending entries={repairs} />
      <Timeline item={item} today={today} entries={repairs} storage={demo} refresh={() => afterWrite()} />
    </Detail>
  } else if (!screen || screen === 'home') {
    page = <><Dashboard items={store.items} today={today} repairs={store.repairs} demo={demo} refresh={() => afterWrite()} enterDemo={switchHousehold}>
      {backupStatus}
    </Dashboard>
      {!account && <div className="dashboard-tools">
        <Link href="#backup">Household backup</Link>
        {!demo && <details>
          <summary>Where are my records stored?</summary>
          <p>Your household stays in this browser profile on this device. Anyone using this profile can see it.
            Clearing site data can erase your records. Use Household backup to save a copy before switching
            browsers or devices. Keep the file private because anyone with it can read it.</p>
        </details>}
      </div>}</>
  } else {
    page = <><h1 tabIndex={-1}>Page unavailable</h1><Link href="#home">Return to dashboard</Link></>
  }
  return <DraftGuard.Provider value={{ watch, confirm, follow }}>
    <Shell mainRef={main} account={account && (hosted ? 'hosted' : 'emulator')} demo={Boolean(demo)}>{demo && !account && <aside className="demo-banner"><span><strong>Fictional demo</strong> · Changes last until you leave.</span>
      <button className="secondary" onClick={event => {
        if (!confirm(switchHousehold, event.currentTarget)) switchHousehold()
      }}>Exit demo</button></aside>}{store.legacy && <p className="legacy-note">Reload any other open MendMap tabs before saving. Your next save upgrades this household. Older versions of MendMap cannot open the upgraded records.</p>}
      {page}<p role="status" className="notice">{!store.error && route === notice.route && notice.text}</p>
      {screen && screen !== 'home' && screen !== 'backup' && backupStatus}
      {dialog}
    </Shell>
  </DraftGuard.Provider>
}
