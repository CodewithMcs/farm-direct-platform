import type { DemoAccount } from '../contracts'

/** DEMO ONLY. This file is left out of builds made with VITE_APP_MODE=api. */
export const demoAccounts: DemoAccount[] = [
  { role: 'customer', label: 'Customer', email: 'customer@farmdirect.demo', password: 'Customer@123', can: 'Shop, track orders, leave reviews' },
  { role: 'farmer', label: 'Farmer', email: 'farmer@farmdirect.demo', password: 'Farmer@123', can: 'Manage produce, orders and earnings' },
  { role: 'business', label: 'Business buyer', email: 'business@farmdirect.demo', password: 'Business@123', can: 'Buy in bulk, negotiate prices' },
  { role: 'admin', label: 'Admin', email: 'admin@farmdirect.demo', password: 'Admin@123', can: 'Run the marketplace' },
]
