import { ClipboardList, Heart, MessageSquareText } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ProductCard } from '../components/ProductCard'
import { Badge, Button, CardsLoading, Empty, Field, Load, PageHead, Panel } from '../components/ui'
import { useAct, useAuth, useProducts, useWishlist } from '../hooks'
import { date } from '../lib/format'
import { roleName } from '../lib/roles'
import { check, profileSchema, type Errors } from '../schemas'
import type { ProfileInput } from '../types'

export function Wishlist() {
  const products = useProducts()
  return (
    <div className="wrap page">
      <PageHead title="Wishlist" text="Produce you saved for later." />
      <Load q={useWishlist()} wait={<CardsLoading n={4} />}>{(ids) => {
        const items = ids.flatMap((id) => products.data?.find((p) => p.id === id) ?? [])
        if (!ids.length) return <Empty title="Nothing saved yet" text="Tap the heart on any produce to keep it here."><Link className="btn primary" to="/shop">Browse produce</Link></Empty>
        return <div className="products">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      }}</Load>
    </div>
  )
}

export function Profile() {
  const { user, saveProfile } = useAuth()
  const u = user!
  const customer = u.role === 'customer'
  const [f, setF] = useState<ProfileInput>({ name: u.name, city: u.city, phone: u.phone ?? '', address: u.address ?? '' })
  const [errors, setErrors] = useState<Errors>({})
  const save = useAct((input: ProfileInput) => saveProfile(input), 'Profile saved')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = check(profileSchema, f)
    if (!r.ok) return setErrors(r.errors)
    setErrors({})
    save.mutate(r.data)
  }
  const input = (key: keyof ProfileInput, label: string, autoComplete: string, hint?: string) => (
    <Field label={label} error={errors[key]} hint={hint}><input autoComplete={autoComplete} inputMode={key === 'phone' ? 'tel' : undefined} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} /></Field>
  )
  return (
    <div className={customer ? 'wrap page' : ''}>
      <PageHead title="Your profile" />
      <div className="split">
        <Panel title="Details">
          <form onSubmit={submit} noValidate>
            <div className="two">{input('name', 'Name', 'name')}{input('phone', 'Phone (optional)', 'tel')}</div>
            {input('address', 'House number and street', 'street-address', u.role === 'customer' || u.role === 'business' ? 'Filled in for you at checkout.' : undefined)}
            {input('city', 'City or town', 'address-level2')}
            <div className="row end"><Button type="submit" busy={save.isPending}>Save profile</Button></div>
          </form>
        </Panel>
        <div>
          <Panel title="Account">
            <dl className="sums plain"><div><dt>Email</dt><dd>{u.email}</dd></div><div><dt>Account type</dt><dd>{roleName[u.role]}</dd></div><div><dt>Joined</dt><dd>{date(u.joined)}</dd></div><div><dt>Status</dt><dd><Badge>Active</Badge></dd></div></dl>
          </Panel>
          {customer && <Panel><nav className="quick" aria-label="Your things"><Link to="/orders"><ClipboardList size={19} aria-hidden />Orders</Link><Link to="/wishlist"><Heart size={19} aria-hidden />Wishlist</Link><Link to="/feedback"><MessageSquareText size={19} aria-hidden />Feedback</Link></nav></Panel>}
        </div>
      </div>
    </div>
  )
}
