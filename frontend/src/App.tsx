import { useEffect, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Empty, Loading } from './components/ui'
import { useAuth } from './hooks'
import { DashLayout } from './layouts/DashLayout'
import { ShopLayout } from './layouts/ShopLayout'
import { homeFor } from './lib/roles'
import * as Admin from './pages/admin'
import { AdminFeedback } from './pages/feedback/AdminFeedback'
import { FarmerFeedback } from './pages/feedback/FarmerFeedback'
import { MyFeedback } from './pages/feedback/MyFeedback'
import * as Business from './pages/business'
import * as Farmer from './pages/farmer'
import { Login } from './pages/Login'
import { OrderPage, OrdersPage } from './pages/orders'
import { CartPage } from './pages/shop/CartPage'
import { FarmPage } from './pages/shop/FarmPage'
import { Home } from './pages/shop/Home'
import { ProductPage } from './pages/shop/ProductPage'
import { Shop } from './pages/shop/Shop'
import type { Role } from './types'

function Only({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user, ready } = useAuth()
  const { pathname } = useLocation()
  if (!ready) return <Loading />
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />
  if (!roles.includes(user.role)) return <Navigate to={homeFor[user.role]} replace />
  return children
}
const NotFound = () => <div className="wrap"><Empty title="This page does not exist" text="The link may be old, or the address may have a typo."><Link className="btn primary" to="/">Go to the home page</Link></Empty></div>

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
        <Route path="farm/:id" element={<FarmPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="orders" element={<Only roles={['customer']}><OrdersPage /></Only>} />
        <Route path="orders/:id" element={<Only roles={['customer']}><OrderPage /></Only>} />
        <Route path="feedback" element={<Only roles={['customer']}><MyFeedback /></Only>} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="farmer" element={<Only roles={['farmer']}><DashLayout /></Only>}>
        <Route index element={<Farmer.Overview />} />
        <Route path="produce" element={<Farmer.Produce />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<OrderPage />} />
        <Route path="prices" element={<Farmer.Prices />} />
        <Route path="earnings" element={<Farmer.Earnings />} />
        <Route path="feedback" element={<FarmerFeedback />} />
      </Route>
      <Route path="business" element={<Only roles={['business']}><DashLayout /></Only>}>
        <Route index element={<Business.Overview />} />
        <Route path="source" element={<Business.Source />} />
        <Route path="prices" element={<Business.Prices />} />
        <Route path="recurring" element={<Business.RecurringOrders />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<OrderPage />} />
        <Route path="invoices" element={<Business.Invoices />} />
        <Route path="feedback" element={<MyFeedback />} />
      </Route>
      <Route path="admin" element={<Only roles={['admin']}><DashLayout /></Only>}>
        <Route index element={<Admin.Overview />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<OrderPage />} />
        <Route path="farmers" element={<Admin.Farmers />} />
        <Route path="buyers" element={<Admin.Buyers />} />
        <Route path="products" element={<Admin.Products />} />
        <Route path="payments" element={<Admin.Payments />} />
        <Route path="deliveries" element={<Admin.Deliveries />} />
        <Route path="feedback" element={<AdminFeedback />} />
      </Route>
    </Routes>
  )
}
