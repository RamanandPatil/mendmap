import { useEffect, useRef, useState, type ReactNode } from 'react'
import ItemForm from './ItemForm'
import { displayDate, localDay, readItems, warrantyStatus, type Item } from './items'
import './App.css'

function Status({ end, today }: { end: string; today: string }) {
  const state = !end ? 'unknown' : end < today ? 'elapsed' : 'within'
  return <span className={'status ' + state}>{warrantyStatus(end, today)}</span>
}

function Dashboard({ items, today }: { items: Item[]; today: string }) {
  const upcoming = items.filter(item => item.warrantyEnd >= today)
    .sort((a, b) => a.warrantyEnd.localeCompare(b.warrantyEnd))
  return <>
    <div className="page-title"><div><h1 tabIndex={-1}>Household items</h1>
      <p className="hint">Your repair passports, from purchase to service.</p></div>
      <a className="button" href="#add"><span aria-hidden="true">＋ </span>Add item</a></div>
    <div className="dashboard">
      <section className="sheet collection"><h2>Your collection <span className="count">{items.length}</span></h2>
        {items.length ? <ul className="records">{items.map(item => <li key={item.id}>
          <a href={'#item/' + item.id}><strong>{item.name}</strong><span aria-hidden="true">↗</span></a>
          {item.model && <small>Model {item.model}</small>}
          <div className="status-line"><Status end={item.warrantyEnd} today={today} />
            {item.warrantyEnd && <time dateTime={item.warrantyEnd}>{displayDate(item.warrantyEnd)}</time>}</div>
        </li>)}</ul> : <div className="empty"><div className="paper" aria-hidden="true"><i /></div>
          <h3>Your first repair passport</h3><p>Add an item by name. Keep its model, warranty date, and support contacts together here.</p>
          <a href="#add">Add your first item <span aria-hidden="true">→</span></a></div>}
      </section>
      <section className="sheet upcoming"><h2>Upcoming warranty dates</h2>
        {upcoming.length ? <ul>{upcoming.map(item => <li key={item.id}>
          <time dateTime={item.warrantyEnd}>{displayDate(item.warrantyEnd)}</time>
          <a href={'#item/' + item.id}>{item.name}</a>
        </li>)}</ul> : <p>Items with a warranty end date of today or later will appear here.</p>}
      </section>
    </div>
  </>
}

function Detail({ item, today }: { item: Item; today: string }) {
  function fact(label: string, value: ReactNode) {
    return <div><dt>{label}</dt><dd>{value || 'Not recorded'}</dd></div>
  }
  function contact(value: string, href: string) {
    return value && <a href={href}>{value}</a>
  }
  return <>
    <a className="back" href="#home">← Dashboard</a>
    <div className="page-title"><h1 tabIndex={-1}>{item.name}</h1><a className="button" href={'#edit/' + item.id}>Edit item</a></div>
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
        {fact('Warranty end date', item.warrantyEnd && displayDate(item.warrantyEnd))}
        {fact('Warranty terms', item.terms)}{fact('Coverage notes', item.coverage)}
      </dl><p className="hint">The provider confirms whether a repair qualifies for coverage.</p>
    </article>
  </>
}

function load() {
  try {
    return { items: readItems(), error: '' }
  } catch {
    return { items: [], error: 'Could not read saved items. Check browser storage access and retry. Existing records are preserved.' }
  }
}

export default function App() {
  const [route, setRoute] = useState(() => location.hash)
  const [store, setStore] = useState(load)
  const [today, setToday] = useState(localDay)
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    const navigate = () => setRoute(location.hash)
    const refresh = () => setStore(load())
    window.addEventListener('hashchange', navigate)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('storage', refresh)
    }
  }, [])
  useEffect(() => {
    const refresh = () => setToday(localDay())
    const midnight = new Date()
    midnight.setHours(24, 0, 0, 0)
    const timer = window.setTimeout(refresh, midnight.getTime() - Date.now() + 50)
    window.addEventListener('focus', refresh)
    return () => { window.clearTimeout(timer); window.removeEventListener('focus', refresh) }
  }, [today])
  useEffect(() => {
    const title = main.current?.querySelector('h1')
    title?.focus()
    document.title = (title?.textContent ?? 'Dashboard') + ' · MendMap'
  }, [route, store.error])
  const [screen, id] = route.slice(1).split('/')
  const item = store.items.find(entry => entry.id === id)
  function saved(id: string) {
    setStore(load())
    location.hash = 'item/' + id
  }
  let page: ReactNode
  if (store.error) {
    page = <><h1 tabIndex={-1}>Browser storage</h1><p role="alert">{store.error}</p>
      <button onClick={() => setStore(load())}>Retry</button></>
  } else if (screen === 'add' || (screen === 'edit' && item)) {
    page = <ItemForm key={route} item={screen === 'edit' ? item : undefined} onSave={saved} />
  } else if (screen === 'item' && item) {
    page = <Detail item={item} today={today} />
  } else if (!screen || screen === 'home') {
    page = <Dashboard items={store.items} today={today} />
  } else {
    page = <><h1 tabIndex={-1}>Page unavailable</h1><a href="#home">Return to dashboard</a></>
  }
  return <><header><div className="bar"><a className="brand" href="#home"><span className="mark" aria-hidden="true">m</span>MendMap</a>
    <span className="local">Stored in this browser</span></div></header>
    <main ref={main}>{page}</main></>
}
