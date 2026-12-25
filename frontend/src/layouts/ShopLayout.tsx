import { ClipboardList, Heart, Home, LayoutDashboard, LogOut, Search, ShoppingBasket, Store, UserRound } from 'lucide-react'
import { Suspense, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Loading } from '../components/ui'
import { useAuth, useCart, useWishlist } from '../hooks'
import { homeFor } from '../lib/roles'
import { DemoBar, Logo } from './shared'

export function ShopLayout() {
  const { user, logout } = useAuth()
  const { count } = useCart()
  const saved = useWishlist().data?.length ?? 0
  const go = useNavigate()
  const [q, setQ] = useState('')
  const customer = user?.role === 'customer'
  const staff = user && !customer
  return (
    <div className="shop">
      <DemoBar />
      <header className="shop-head">
        <div className="wrap">
          <Logo />
          <nav aria-label="Main">
            <NavLink to="/shop">Shop</NavLink>
            <NavLink to="/farms">Our farms</NavLink>
            {customer && <><NavLink to="/orders">Orders</NavLink><NavLink to="/feedback">Feedback</NavLink></>}
            {staff && <NavLink to={homeFor[user.role]}>Dashboard</NavLink>}
          </nav>
          <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); go(`/shop?q=${encodeURIComponent(q.trim())}`) }}>
            <Search size={18} aria-hidden /><input type="search" aria-label="Search produce or farms" placeholder="Search produce or farms" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>
          <div className="actions">
            {(!user || customer || user.role === 'business') && <Link to="/wishlist" className="icon" aria-label={`Wishlist, ${saved} items`}><Heart size={21} />{saved > 0 && <i>{saved}</i>}</Link>}
            <Link to="/cart" className="icon" aria-label={`Cart, ${count} items`}><ShoppingBasket size={21} />{count > 0 && <i>{count}</i>}</Link>
            {customer && <Link to="/profile" className="icon not-phone" aria-label="Your profile"><UserRound size={21} /></Link>}
            {user
              ? <button type="button" className="icon" aria-label="Log out" title={`Log out ${user.name}`} onClick={() => logout().then(() => go('/login'))}><LogOut size={20} /></button>
              : <Link className="btn primary small" to="/login">Log in</Link>}
          </div>
        </div>
      </header>
      <main><Suspense fallback={<div className="wrap page"><Loading /></div>}><Outlet /></Suspense></main>
      <footer className="shop-foot">
        <div className="wrap">
          <div><Logo /><p>Produce goes from the farm to your door, with the farmer’s name on it.</p></div>
          <nav aria-label="Shop links"><h2>Shop</h2><Link to="/shop">All produce</Link><Link to="/farms">Our farms</Link><Link to="/wishlist">Wishlist</Link></nav>
          <nav aria-label="Account links"><h2>Account</h2><Link to="/orders">Track an order</Link><Link to="/feedback">Give feedback</Link><Link to="/login">Log in</Link></nav>
          <p className="fine">Demo project. The farms, people and reviews are made up, and no real payment is taken. Photos from Unsplash show the kind of produce or farm work, not the farms named here.</p>
        </div>
      </footer>
      <nav className="tabbar" aria-label="Quick links">
        <NavLink to="/" end><Home size={21} aria-hidden />Home</NavLink>
        <NavLink to="/shop"><Store size={21} aria-hidden />Shop</NavLink>
        {staff ? <NavLink to={homeFor[user.role]}><LayoutDashboard size={21} aria-hidden />Dashboard</NavLink>
          : <><NavLink to="/orders"><ClipboardList size={21} aria-hidden />Orders</NavLink><NavLink to={user ? '/profile' : '/login'}><UserRound size={21} aria-hidden />{user ? 'Profile' : 'Log in'}</NavLink></>}
      </nav>
    </div>
  )
}
