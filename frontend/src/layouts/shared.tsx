import { FlaskConical } from 'lucide-react'
import { Link } from 'react-router-dom'
import { services } from '../services'

export const isDemo = services.auth.demoAccounts().length > 0

export const Logo = () => (
  <Link to="/" className="logo" aria-label="FarmDirect home">
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path d="M16 29V14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /><path d="M16 18C7 18 5 12 5 6c7 0 11 4 11 12Z" fill="#7cc254" /><path d="M16 22c0-7 5-10 11-10 0 6-3 10-11 10Z" fill="#f2b632" /></svg>
    FarmDirect
  </Link>
)
export const DemoBar = () => isDemo && (
  <p className="demo-bar"><FlaskConical size={15} aria-hidden /><span><b>Demo mode.</b> Farms, orders and payments are simulated.</span></p>
)
