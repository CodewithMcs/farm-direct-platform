import type { Services } from '../contracts'
import { http } from './client'

/** HTTP implementation for the future backend. Paths are relative to VITE_API_BASE_URL. */
export const apiServices: Services = {
  auth: {
    current: () => http.get('/auth/me'),
    login: (email, password) => http.post('/auth/login', { email, password }),
    logout: () => http.post('/auth/logout'),
    updateProfile: (input) => http.put('/auth/me', input),
    demoAccounts: () => [],
  },
  products: {
    list: () => http.get('/products'),
    mine: () => http.get('/products/mine'),
    get: (id) => http.get(`/products/${id}`),
    save: (input, id) => (id ? http.put(`/products/${id}`, input) : http.post('/products', input)),
    setActive: (id, active) => http.patch(`/products/${id}`, { active }),
  },
  farmers: {
    list: () => http.get('/farmers'),
    get: (id) => http.get(`/farmers/${id}`),
    setVerified: (id, verified) => http.patch(`/admin/farmers/${id}`, { verified }),
  },
  orders: {
    list: () => http.get('/orders'),
    get: (id) => http.get(`/orders/${id}`),
    place: (input) => http.post('/orders', input),
    setStatus: (id, status) => http.patch(`/orders/${id}/status`, { status }),
    recurring: () => http.get('/orders/recurring'),
    createRecurring: (productId, qty, every) => http.post('/orders/recurring', { productId, qty, every }),
    setRecurringActive: (id, active) => http.patch(`/orders/recurring/${id}`, { active }),
  },
  pricing: {
    agreements: () => http.get('/pricing/agreements'),
    request: (productId, weeklyQty, offerPaise, note) => http.post('/pricing/agreements', { productId, weeklyQty, offerPaise, note }),
    accept: (id) => http.post(`/pricing/agreements/${id}/accept`),
    decline: (id) => http.post(`/pricing/agreements/${id}/decline`),
    counter: (id, offerPaise) => http.post(`/pricing/agreements/${id}/counter`, { offerPaise }),
  },
  inventory: {
    setStock: (id, stock) => http.put(`/inventory/${id}`, { stock }),
    harvests: () => http.get('/inventory/harvests'),
    addHarvest: (productId, date, qty) => http.post('/inventory/harvests', { productId, date, qty }),
    removeHarvest: (id) => http.delete(`/inventory/harvests/${id}`),
  },
  payments: { list: () => http.get('/payments'), payouts: () => http.get('/payments/payouts') },
  deliveries: { list: () => http.get('/deliveries'), reschedule: (orderId, slot) => http.patch(`/deliveries/${orderId}`, slot), rates: () => http.get('/deliveries/rates'), setRates: (rates) => http.put('/admin/delivery-rates', rates) },
  wishlist: { list: () => http.get('/wishlist'), toggle: (productId) => http.post('/wishlist/toggle', { productId }) },
  admin: {
    users: () => http.get('/admin/users'),
    setUserActive: (id, active) => http.patch(`/admin/users/${id}`, { active }),
    supportStaff: () => http.get('/admin/support-staff'),
  },
  feedback: {
    list: () => http.get('/feedback'),
    forProduct: (id) => http.get(`/feedback/product/${id}`),
    create: (input) => http.post('/feedback', input),
    update: (id, input) => http.put(`/feedback/${id}`, input),
    withdraw: (id) => http.delete(`/feedback/${id}`),
    respond: (id, text) => http.post(`/feedback/${id}/responses`, { text }),
    setStatus: (id, status) => http.patch(`/admin/feedback/${id}/status`, { status }),
    addNote: (id, text) => http.post(`/admin/feedback/${id}/notes`, { text }),
    assign: (id, staff) => http.patch(`/admin/feedback/${id}/assignee`, { staff }),
  },
}
