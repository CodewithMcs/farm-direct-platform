import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Photo } from '../components/Photo'
import { Button, Field } from '../components/ui'
import { useAuth } from '../hooks'
import { DemoBar, isDemo, Logo } from '../layouts/shared'
import { homeFor } from '../lib/roles'
import { check, loginSchema, type Errors } from '../schemas'
import { services } from '../services'
import type { User } from '../types'

export function Login() {
  const { user, login } = useAuth()
  const go = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)

  // Send people back to the page they wanted only if it belongs to their role.
  const target = (u: User) => {
    const area = from?.split('/')[1]
    const allowed = from && (['admin', 'farmer', 'business'].includes(area!) ? area === u.role : u.role === 'customer' || (u.role === 'business' && ['cart', 'product', 'wishlist'].includes(area!)))
    return allowed ? from : homeFor[u.role]
  }
  if (user && !busy) return <Navigate to={target(user)} replace />

  const signIn = async (email: string, password: string) => {
    setBusy(true); setErrors({})
    try { const u = await login(email, password); go(target(u), { replace: true }) } catch (e) { setErrors({ form: (e as Error).message }); setBusy(false) }
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = check(loginSchema, { ...form, email: form.email.trim() })
    if (r.ok) signIn(r.data.email, r.data.password); else setErrors(r.errors)
  }
  return (
    <div className="login">
      <div className="login-art"><Photo scene="crate" w={900} h={1100} alt="" eager /></div>
      <main>
        <DemoBar />
        <Logo />
        <h1>Welcome to FarmDirect</h1>
        <p className="muted">Log in to order, sell or manage the marketplace.</p>
        <form onSubmit={submit} noValidate>
          {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
          <Field label="Email" error={errors.email}><input id="email" type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Password" error={errors.password}><input id="password" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Button type="submit" busy={busy}>Log in</Button>
        </form>
        {isDemo && (
          <section className="demo-logins">
            <h2>Try a demo account</h2>
            <p className="muted">Tap one to log in. These accounts exist only in demo mode.</p>
            {services.auth.demoAccounts().map((a) => (
              <button key={a.role} type="button" disabled={busy} onClick={() => signIn(a.email, a.password)}>
                <b>{a.label}</b><span>{a.can}</span><code>{a.email}</code><code>{a.password}</code>
              </button>
            ))}
          </section>
        )}
      </main>
    </div>
  )
}
