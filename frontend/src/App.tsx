import { lazy, useEffect, type ComponentType, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Empty, Loading } from './components/ui'
import { useAuth } from './hooks'
import { DashLayout } from './layouts/DashLayout'
import { ShopLayout } from './layouts/ShopLayout'
import { homeFor, type DashRole } from './lib/roles'
import { Login } from './pages/Login'
import { Home } from './pages/shop/Home'
import { Shop } from './pages/shop/Shop'
import type { Role } from './types'

/** Loads a named page export on demand, so shoppers never download the dashboards. */
function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(async () => ({ default: (await load())[name] }))
}
const admin = () => import('./pages/admin')
const business = () => import('./pages/business')
const farmer = () => import('./pages/farmer')
const orders = () => import('./pages/orders')
const account = () => import('./pages/account')
const farms = () => import('./pages/shop/farms')

const ProductPage = page(() => import('./pages/shop/ProductPage'), 'ProductPage')
const CartPage = page(() => import('./pages/shop/CartPage'), 'CartPage')
const FarmsPage = page(farms, 'FarmsPage')
const FarmPage = page(farms, 'FarmPage')
const Wishlist = page(account, 'Wishlist')
const Profile = page(account, 'Profile')
const OrdersPage = page(orders, 'OrdersPage')
const OrderPage = page(orders, 'OrderPage')
const MyFeedback = page(() => import('./pages/feedback/MyFeedback'), 'MyFeedback')
const FarmerFeedback = page(() => import('./pages/feedback/FarmerFeedback'), 'FarmerFeedback')
const AdminFeedback = page(() => import('./pages/feedback/AdminFeedback'), 'AdminFeedback')

const areas: Record<DashRole, [path: string, Page: ComponentType][]> = {
  farmer: [
    ['', page(farmer, 'Overview')], ['produce', page(farmer, 'Produce')], ['harvests', page(farmer, 'Harvests')], ['prices', page(farmer, 'Prices')],
    ['earnings', page(farmer, 'Earnings')], ['feedback', FarmerFeedback],
  ],
  business: [
    ['', page(business, 'Overview')], ['source', page(business, 'Source')], ['prices', page(business, 'Prices')], ['recurring', page(business, 'RecurringOrders')],
    ['deliveries', page(business, 'Schedule')], ['invoices', page(business, 'Invoices')], ['feedback', MyFeedback],
  ],
  admin: [
    ['', page(admin, 'Overview')], ['farmers', page(admin, 'Farmers')], ['users', page(admin, 'UsersPage')], ['products', page(admin, 'Products')], ['payments', page(admin, 'Payments')],
    ['charges', page(admin, 'DeliveryCharges')], ['commissions', page(admin, 'Commissions')], ['reports', page(admin, 'Reports')], ['deliveries', page(admin, 'Deliveries')], ['feedback', AdminFeedback],
  ],
}

function Only({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user, ready } = useAuth()
  const { pathname } = useLocation()
  if (!ready) return <Loading />
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />
  if (!roles.includes(user.role)) return <Navigate to={homeFor[user.role]} replace />
  return children
}
const Customer = ({ children }: { children: ReactNode }) => <Only roles={['customer']}>{children}</Only>
const NotFound = () => <div className="wrap page"><Empty title="This page does not exist" text="The link may be old, or the address may have a typo."><Link className="btn primary" to="/">Go to the home page</Link></Empty></div>

export function App() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route element={<ShopLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="product/:id" element={<ProductPage />} />
        <Route path="farms" element={<FarmsPage />} />
        <Route path="farm/:id" element={<FarmPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="wishlist" element={<Only roles={['customer', 'business']}><Wishlist /></Only>} />
        <Route path="profile" element={<Customer><Profile /></Customer>} />
        <Route path="orders" element={<Customer><OrdersPage /></Customer>} />
        <Route path="orders/:id" element={<Customer><OrderPage /></Customer>} />
        <Route path="feedback" element={<Customer><MyFeedback /></Customer>} />
        <Route path="*" element={<NotFound />} />
      </Route>
      {(Object.keys(areas) as DashRole[]).map((role) => (
        <Route key={role} path={role} element={<Only roles={[role]}><DashLayout /></Only>}>
          {areas[role].map(([path, Page]) => (path ? <Route key={path} path={path} element={<Page />} /> : <Route key="index" index element={<Page />} />))}
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:id" element={<OrderPage />} />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<Navigate to={`/${role}`} replace />} />
        </Route>
      ))}
    </Routes>
  )
}
