import { ClipboardList, Home, LayoutDashboard, LogOut, MessageSquareText, Search, ShoppingBasket, Store, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth, useCart } from '../hooks'
import { homeFor } from '../lib/roles'
import { DemoBar, Logo } from './shared'

export function ShopLayout() {
  const { user, logout } = useAuth()
  const { count } = useCart()
  const go = useNavigate()
  const [q, setQ] = useState('')
  const seller = user && user.role !== 'customer'
  return (
    <div className="shop">
      <DemoBar />
      <header className="shop-head">
        <div className="wrap">
          <Logo />
          <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); go(`/shop?q=${encodeURIComponent(q.trim())}`) }}>
            <Search size={18} aria-hidden /><input type="search" aria-label="Search produce or farms" placeholder="Search tomatoes, rice, a farm…" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>
          <nav aria-label="Main">
            <NavLink to="/shop"><Store size={19} aria-hidden />Shop</NavLink>
            {user?.role === 'customer' && <><NavLink to="/orders"><ClipboardList size={19} aria-hidden />Orders</NavLink><NavLink to="/feedback"><MessageSquareText size={19} aria-hidden />Feedback</NavLink></>}
            {seller && <NavLink to={homeFor[user.role]}><LayoutDashboard size={19} aria-hidden />Dashboard</NavLink>}
          </nav>
          <Link to="/cart" className="cart-link" aria-label={`Cart, ${count} items`}><ShoppingBasket size={22} aria-hidden />{count > 0 && <b>{count}</b>}</Link>
          {user
            ? <button type="button" className="who" onClick={() => logout().then(() => go('/login'))} title={`Signed in as ${user.name}`}><LogOut size={18} aria-hidden /><span>Log out</span></button>
            : <Link className="btn primary small" to="/login">Log in</Link>}
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="shop-foot">
        <div className="wrap">
          <Logo />
          <p>Produce goes from the farm to your door, with the farmer’s name on it.</p>
          <p className="muted">Demo project. The farms, people and reviews are made up, and no real payment is taken.</p>
        </div>
      </footer>
      <nav className="tabbar" aria-label="Quick links">
        <NavLink to="/" end><Home size={21} aria-hidden />Home</NavLink>
        <NavLink to="/shop"><Store size={21} aria-hidden />Shop</NavLink>
        {seller ? <NavLink to={homeFor[user.role]}><LayoutDashboard size={21} aria-hidden />Dashboard</NavLink>
          : user ? <><NavLink to="/orders"><ClipboardList size={21} aria-hidden />Orders</NavLink><NavLink to="/feedback"><MessageSquareText size={21} aria-hidden />Feedback</NavLink></>
            : <NavLink to="/login"><UserRound size={21} aria-hidden />Log in</NavLink>}
      </nav>
    </div>
  )
}
