import {
  BadgePercent, Boxes, CalendarClock, ClipboardList, CreditCard, FileDown, FileText, Handshake, IndianRupee, LayoutDashboard, MessageSquareText, PackageCheck, Repeat, Sprout, Store, Truck, Users, Wheat, type LucideIcon,
} from 'lucide-react'
import type { Role } from '../types'

export const homeFor: Record<Role, string> = { admin: '/admin', farmer: '/farmer', business: '/business', customer: '/shop' }
export const roleName: Record<Role, string> = { admin: 'Admin', farmer: 'Farmer', business: 'Business buyer', customer: 'Customer' }
export const ordersPath = (role: Role) => (role === 'customer' ? '/orders' : `/${role}/orders`)
export const profilePath = (role: Role) => (role === 'customer' ? '/profile' : `/${role}/profile`)

type NavItem = [path: string, label: string, icon: LucideIcon]
export type DashRole = Exclude<Role, 'customer'>
export const dashNav: Record<DashRole, { title: string; items: NavItem[] }[]> = {
  farmer: [
    { title: 'Farm', items: [['', 'Overview', LayoutDashboard], ['orders', 'Orders', ClipboardList], ['produce', 'Produce and stock', Sprout], ['harvests', 'Harvest plan', Wheat]] },
    { title: 'Money', items: [['prices', 'Price requests', Handshake], ['earnings', 'Earnings and payouts', IndianRupee]] },
    { title: 'Customers', items: [['feedback', 'Feedback', MessageSquareText]] },
  ],
  business: [
    { title: 'Buy', items: [['', 'Overview', LayoutDashboard], ['source', 'Wholesale catalogue', Store], ['prices', 'Price agreements', Handshake], ['recurring', 'Recurring orders', Repeat]] },
    { title: 'Track', items: [['orders', 'Purchase history', ClipboardList], ['deliveries', 'Delivery schedule', CalendarClock], ['invoices', 'Invoices', FileText], ['feedback', 'Feedback', MessageSquareText]] },
  ],
  admin: [
    { title: 'Marketplace', items: [['', 'Overview', LayoutDashboard], ['orders', 'Orders', ClipboardList], ['products', 'Products', Boxes], ['deliveries', 'Deliveries', PackageCheck]] },
    { title: 'Money', items: [['payments', 'Payments', CreditCard], ['charges', 'Delivery charges', Truck], ['commissions', 'Commissions', BadgePercent], ['reports', 'Reports', FileDown]] },
    { title: 'People', items: [['farmers', 'Farmer verification', Sprout], ['users', 'Users', Users], ['feedback', 'Feedback', MessageSquareText]] },
  ],
}
/** The four most-used pages, shown in the bottom bar on phones. */
export const dashTabs: Record<DashRole, NavItem[]> = {
  farmer: [['', 'Overview', LayoutDashboard], ['orders', 'Orders', ClipboardList], ['produce', 'Produce', Sprout], ['earnings', 'Earnings', IndianRupee]],
  business: [['', 'Overview', LayoutDashboard], ['source', 'Catalogue', Store], ['orders', 'Orders', ClipboardList], ['deliveries', 'Schedule', CalendarClock]],
  admin: [['', 'Overview', LayoutDashboard], ['orders', 'Orders', ClipboardList], ['farmers', 'Farmers', Sprout], ['feedback', 'Feedback', MessageSquareText]],
}
