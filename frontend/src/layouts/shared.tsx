import { FlaskConical } from 'lucide-react'
import { Link } from 'react-router-dom'
import { services } from '../services'

export const isDemo = services.auth.demoAccounts().length > 0

export const Logo = () => (
  <Link to="/" className="logo" aria-label="FarmDirect home">
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><rect width="32" height="32" rx="10" fill="#17402c" /><path d="M16 26V14" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /><path d="M16 17C8 17 6 12 6 7c6 0 10 3 10 10Z" fill="#8fd06a" /><path d="M16 20c0-6 4-9 10-9 0 5-3 9-10 9Z" fill="#f0bd4b" /></svg>
    <span>FarmDirect</span>
  </Link>
)
export const DemoBar = () => isDemo && (
  <p className="demo-bar"><FlaskConical size={15} aria-hidden /><span><b>Demo mode.</b> Farms, orders and payments are simulated.</span></p>
)
