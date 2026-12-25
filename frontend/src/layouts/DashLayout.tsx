import { Bell, LogOut, Menu, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Search, Store, X } from 'lucide-react'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Loading } from '../components/ui'
import { useAgreements, useAuth, useFeedback, useOrders, useProducts } from '../hooks'
import { plural } from '../lib/format'
import { dashNav, dashTabs, ordersPath, profilePath, roleName, type DashRole } from '../lib/roles'
import type { Role } from '../types'
import { DemoBar, Logo } from './shared'

export function DashLayout() {
  const { user, logout } = useAuth()
  const go = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [slim, setSlim] = useState(false)
  useEffect(() => setOpen(false), [pathname])
  const role = user!.role as DashRole
  return (
    <div className={`dash ${slim ? 'slim' : ''} ${open ? 'open' : ''}`}>
      <aside>
        <div className="side-top"><Logo /><button type="button" className="icon only-phone" aria-label="Close menu" onClick={() => setOpen(false)}><X size={20} /></button></div>
        <nav aria-label="Dashboard">
          {dashNav[role].map((g) => (
            <div key={g.title}><h2>{g.title}</h2>{g.items.map(([path, label, Icon]) => (
              <NavLink key={path} end={!path} to={`/${role}${path && `/${path}`}`} title={label}><Icon size={19} aria-hidden /><span>{label}</span></NavLink>
            ))}</div>
          ))}
        </nav>
        <button type="button" className="slim-btn" onClick={() => setSlim(!slim)} aria-label={slim ? 'Expand menu' : 'Collapse menu'}>{slim ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}<span>Collapse</span></button>
      </aside>
      {open && <button type="button" className="scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className="dash-main">
        <DemoBar />
        <header className="dash-head">
          <button type="button" className="icon only-phone" aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={22} /></button>
          <GlobalSearch role={role} />
          <Link to="/shop" className="icon not-phone" aria-label="Go to the shop" title="Go to the shop"><Store size={20} /></Link>
          <Alerts role={role} />
          <Link to={profilePath(role)} className="me" aria-label={`Profile of ${user!.name}`}><i>{user!.name[0]}</i><span><b>{user!.name}</b>{roleName[role]}</span></Link>
          <button type="button" className="icon" aria-label="Log out" title="Log out" onClick={() => logout().then(() => go('/login'))}><LogOut size={20} /></button>
        </header>
        <main><Suspense fallback={<Loading />}><Outlet /></Suspense></main>
        <nav className="tabbar" aria-label="Quick links">
          {dashTabs[role].map(([path, label, Icon]) => <NavLink key={path} end={!path} to={`/${role}${path && `/${path}`}`}><Icon size={21} aria-hidden />{label}</NavLink>)}
          <button type="button" onClick={() => setOpen(true)}><MoreHorizontal size={21} aria-hidden />More</button>
        </nav>
      </div>
    </div>
  )
}

function useDismiss(close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && close()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  })
  return ref
}

function GlobalSearch({ role }: { role: Role }) {
  const [q, setQ] = useState('')
  const orders = useOrders()
  const products = useProducts()
  const ref = useDismiss(() => setQ(''))
  const hits = useMemo(() => {
    const w = q.trim().toLowerCase()
    if (w.length < 2) return []
    return [
      ...(orders.data ?? []).filter((o) => `${o.id} ${o.buyerName} ${o.farmName}`.toLowerCase().includes(w)).slice(0, 4).map((o) => ({ to: `${ordersPath(role)}/${o.id}`, a: o.id, b: `${role === 'farmer' ? o.buyerName : o.farmName}, ${o.status.toLowerCase()}` })),
      ...(products.data ?? []).filter((p) => p.name.toLowerCase().includes(w)).slice(0, 4).map((p) => ({ to: `/product/${p.id}`, a: p.name, b: p.farmer.farm })),
    ]
  }, [q, orders.data, products.data, role])
  return (
    <div className="global" ref={ref}>
      <label className="search"><Search size={18} aria-hidden /><input type="search" aria-label="Search orders and products" placeholder="Search orders and products" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {q.trim().length > 1 && <div className="drop">{hits.length ? hits.map((h) => <Link key={h.to} to={h.to} onClick={() => setQ('')}><b>{h.a}</b><span>{h.b}</span></Link>) : <p>No orders or products match.</p>}</div>}
    </div>
  )
}

function Alerts({ role }: { role: Role }) {
  const [open, setOpen] = useState(false)
  const ref = useDismiss(() => setOpen(false))
  const orders = useOrders()
  const feedback = useFeedback()
  const agreements = useAgreements()
  const items: { to: string; text: string }[] = []
  const count = (n: number | undefined, to: string, one: string, many?: string) => n && items.push({ to: `/${role}/${to}`, text: plural(n, one, many) })
  if (role !== 'business') count(orders.data?.filter((o) => o.status === 'Placed').length, 'orders', 'new order')
  if (role === 'business') count(orders.data?.filter((o) => o.status === 'Out for delivery').length, 'orders', 'order out for delivery', 'orders out for delivery')
  if (role === 'farmer') count(agreements.data?.filter((a) => a.status === 'Requested').length, 'prices', 'price request to answer', 'price requests to answer')
  if (role === 'business') count(agreements.data?.filter((a) => a.status === 'Countered').length, 'prices', 'counter-offer to answer', 'counter-offers to answer')
  if (role !== 'business') count(feedback.data?.filter((f) => f.kind === 'complaint' && f.status === 'New').length, 'feedback', 'new complaint')
  return (
    <div className="alerts" ref={ref}>
      <button type="button" className="icon" aria-label={`Notifications, ${items.length}`} aria-expanded={open} onClick={() => setOpen(!open)}><Bell size={20} />{items.length > 0 && <i>{items.length}</i>}</button>
      {open && <div className="drop">{items.length ? items.map((i) => <Link key={i.text} to={i.to} onClick={() => setOpen(false)}><b>{i.text}</b></Link>) : <p>You are up to date.</p>}</div>}
    </div>
  )
}
