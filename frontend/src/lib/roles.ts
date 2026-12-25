import { BarChart3, Boxes, ClipboardList, CreditCard, FileText, Handshake, IndianRupee, LayoutDashboard, MessageSquareText, Repeat, Search, Sprout, Truck, Users, type LucideIcon } from 'lucide-react'
import type { Role } from '../types'

export const homeFor: Record<Role, string> = { admin: '/admin', farmer: '/farmer', business: '/business', customer: '/shop' }
export const ordersPath = (role: Role) => (role === 'customer' ? '/orders' : `/${role}/orders`)
export const feedbackPath = (role: Role) => (role === 'customer' ? '/feedback' : `/${role}/feedback`)

type NavGroup = { title: string; items: [path: string, label: string, icon: LucideIcon][] }
export const dashNav: Record<Exclude<Role, 'customer'>, NavGroup[]> = {
  farmer: [
    { title: 'Farm', items: [['', 'Overview', LayoutDashboard], ['produce', 'Produce and stock', Sprout], ['orders', 'Orders', ClipboardList]] },
    { title: 'Money', items: [['prices', 'Price requests', Handshake], ['earnings', 'Earnings', IndianRupee]] },
    { title: 'Customers', items: [['feedback', 'Feedback', MessageSquareText]] },
  ],
  business: [
    { title: 'Buy', items: [['', 'Overview', LayoutDashboard], ['source', 'Find produce', Search], ['prices', 'Price agreements', Handshake], ['recurring', 'Recurring orders', Repeat]] },
    { title: 'Records', items: [['orders', 'Orders', ClipboardList], ['invoices', 'Invoices', FileText], ['feedback', 'Feedback', MessageSquareText]] },
  ],
  admin: [
    { title: 'Marketplace', items: [['', 'Overview', BarChart3], ['orders', 'Orders', ClipboardList], ['deliveries', 'Deliveries', Truck], ['payments', 'Payments', CreditCard]] },
    { title: 'People and produce', items: [['farmers', 'Farmers', Sprout], ['buyers', 'Buyers', Users], ['products', 'Products', Boxes]] },
    { title: 'Support', items: [['feedback', 'Feedback', MessageSquareText]] },
  ],
}
