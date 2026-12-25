import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { dayFromNow } from '../lib/format'
import { rateFor } from '../lib/pricing'
import { storage } from '../lib/storage'
import { services } from '../services'
import type { CartLine, ProfileInput, User } from '../types'

/* ---------- Toasts ---------- */
interface Toast { id: number; text: string; bad?: boolean }
const ToastContext = createContext<(text: string, bad?: boolean) => void>(() => {})
export const useToast = () => useContext(ToastContext)
let toastId = 0
function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const show = useCallback((text: string, bad?: boolean) => {
    const id = ++toastId
    setToasts((t) => [...t.slice(-2), { id, text, bad }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), bad ? 6000 : 3500)
  }, [])
  // Re-opening the popover keeps messages above any open dialog.
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el?.showPopover) return
    if (el.matches(':popover-open')) el.hidePopover()
    if (toasts.length) el.showPopover()
  }, [toasts])
  return <ToastContext.Provider value={show}>{children}<div className="toasts" role="status" popover="manual" ref={box}>{toasts.map((t) => <p key={t.id} className={t.bad ? 'bad' : ''}>{t.text}</p>)}</div></ToastContext.Provider>
}

/* ---------- Session ---------- */
interface Auth { user: User | null; ready: boolean; login: (email: string, password: string) => Promise<User>; logout: () => Promise<void>; saveProfile: (input: ProfileInput) => Promise<void> }
const AuthContext = createContext<Auth>(null!)
export const useAuth = () => useContext(AuthContext)
function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => { services.auth.current().then(setUser, () => setUser(null)).finally(() => setReady(true)) }, [])
  const value = useMemo<Auth>(() => ({
    user, ready,
    login: async (email, password) => { const u = await services.auth.login(email, password); client.clear(); setUser(u); return u },
    logout: async () => { await services.auth.logout(); setUser(null); client.clear() },
    saveProfile: async (input) => setUser(await services.auth.updateProfile(input)),
  }), [user, ready, client])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/* ---------- Cart ---------- */
interface Cart { lines: CartLine[]; count: number; add: (productId: string, qty: number, max: number) => void; set: (productId: string, qty: number) => void; remove: (productId: string) => void; clear: () => void }
const CartContext = createContext<Cart>(null!)
export const useCart = () => useContext(CartContext)
const CART_KEY = 'farmdirect-cart'
function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => storage.get<CartLine[]>(CART_KEY) ?? [])
  useEffect(() => { storage.set(CART_KEY, lines) }, [lines])
  const value = useMemo<Cart>(() => ({
    lines, count: lines.length,
    add: (productId, qty, max) => setLines((ls) => ls.some((l) => l.productId === productId)
      ? ls.map((l) => (l.productId === productId ? { ...l, qty: Math.min(l.qty + qty, max) } : l))
      : [...ls, { productId, qty: Math.min(qty, max) }]),
    set: (productId, qty) => setLines((ls) => ls.map((l) => (l.productId === productId ? { ...l, qty } : l))),
    remove: (productId) => setLines((ls) => ls.filter((l) => l.productId !== productId)),
    clear: () => setLines([]),
  }), [lines])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const AppProviders = ({ children }: { children: ReactNode }) => <ToastProvider><AuthProvider><CartProvider>{children}</CartProvider></AuthProvider></ToastProvider>

/* ---------- Server state ---------- */
/** Runs one action, refreshes everything on screen, and reports the result in a toast. */
export function useAct<A>(run: (arg: A) => Promise<unknown>, done?: string | ((arg: A) => string)) {
  const client = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: run,
    onSuccess: (_, arg) => { if (done) toast(typeof done === 'string' ? done : done(arg)); return client.invalidateQueries() },
    // Refresh after a refusal too, because it often means the screen was out of date.
    onError: (e) => { toast(e.message, true); client.invalidateQueries() },
  })
}

export const useProducts = () => useQuery({ queryKey: ['products'], queryFn: services.products.list })
export const useMyProducts = () => useQuery({ queryKey: ['products', 'mine'], queryFn: services.products.mine })
export const useProduct = (id: string) => useQuery({ queryKey: ['products', id], queryFn: () => services.products.get(id) })
export const useFarmers = () => useQuery({ queryKey: ['farmers'], queryFn: services.farmers.list })
export const useOrders = (enabled = true) => useQuery({ queryKey: ['orders'], queryFn: services.orders.list, enabled })
export const useOrder = (id: string) => useQuery({ queryKey: ['orders', id], queryFn: () => services.orders.get(id) })
export const useRecurring = () => useQuery({ queryKey: ['recurring'], queryFn: services.orders.recurring })
export const usePayments = () => useQuery({ queryKey: ['payments'], queryFn: services.payments.list })
export const useDeliveryRates = () => useQuery({ queryKey: ['deliveries', 'rates'], queryFn: services.deliveries.rates })
/** Charge and earliest delivery day for whoever is looking. Guests see customer terms. */
export function useDeliveryTerms() {
  const { user } = useAuth()
  const rates = useDeliveryRates().data
  if (!rates) return null
  const rate = rateFor(rates, user?.role)
  return { ...rate, arrives: dayFromNow(rate.days) }
}
export const useDeliveries = () => useQuery({ queryKey: ['deliveries'], queryFn: services.deliveries.list })
export const usePayouts = () => useQuery({ queryKey: ['payouts'], queryFn: services.payments.payouts })
export const useHarvests = () => useQuery({ queryKey: ['harvests'], queryFn: services.inventory.harvests })
/** Saved product ids, for buyers only. */
export function useWishlist() {
  const { user } = useAuth()
  return useQuery({ queryKey: ['wishlist'], queryFn: services.wishlist.list, enabled: user?.role === 'customer' || user?.role === 'business' })
}
export const useUsers = () => useQuery({ queryKey: ['users'], queryFn: services.admin.users })
export const useSupportStaff = () => useQuery({ queryKey: ['staff'], queryFn: services.admin.supportStaff })
export const useFeedback = () => useQuery({ queryKey: ['feedback'], queryFn: services.feedback.list })
export const useProductReviews = (id: string) => useQuery({ queryKey: ['feedback', 'product', id], queryFn: () => services.feedback.forProduct(id) })
/** Price agreements exist only for businesses, farmers and admins. */
export function useAgreements() {
  const { user } = useAuth()
  return useQuery({ queryKey: ['agreements'], queryFn: services.pricing.agreements, enabled: !!user && user.role !== 'customer' })
}
