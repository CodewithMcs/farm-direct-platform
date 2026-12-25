import { useState } from 'react'
import { Badge, Button, Field, Thumb } from '../components/ui'
import { useAct, useAuth } from '../hooks'
import { amount, date, money, toPaise } from '../lib/format'
import { services } from '../services'
import type { Agreement } from '../types'

/** One price negotiation. Buttons appear only for the side whose turn it is. */
export function AgreementCard({ a }: { a: Agreement }) {
  const { user } = useAuth()
  const farmer = user!.role === 'farmer'
  const myTurn = (farmer && a.status === 'Requested') || (user!.role === 'business' && a.status === 'Countered')
  const [counter, setCounter] = useState<string | null>(null)
  const accept = useAct(() => services.pricing.accept(a.id), `Price agreed at ${money(a.offerPaise)}`)
  const decline = useAct(() => services.pricing.decline(a.id), 'Offer declined')
  const send = useAct((p: number) => services.pricing.counter(a.id, p), 'Counter-offer sent')
  const off = Math.round((1 - a.offerPaise / a.listPaise) * 100)
  return (
    <article className="panel deal">
      <header><Thumb art={a.art} /><div><h3>{a.productName}</h3><p className="muted">{farmer ? a.businessName : a.farmName}, {date(a.createdAt)}</p></div><Badge>{a.status}</Badge></header>
      <dl className="deal-numbers">
        <div><dt>{a.status === 'Countered' ? 'Farm’s price' : a.status === 'Accepted' ? 'Agreed price' : 'Offer'}</dt><dd>{money(a.offerPaise)}</dd></div>
        <div><dt>List price</dt><dd>{money(a.listPaise)}</dd></div><div><dt>Below list</dt><dd>{off}%</dd></div><div><dt>Each week</dt><dd>{amount(a.weeklyQty, a.unit)}</dd></div>
      </dl>
      {a.note && <p>{a.note}</p>}
      {myTurn && (counter === null ? (
        <div className="row"><Button small busy={accept.isPending} onClick={() => accept.mutate(undefined)}>Accept {money(a.offerPaise)}</Button>{farmer && <Button small kind="quiet" onClick={() => setCounter('')}>Name your price</Button>}<Button small kind="quiet" onClick={() => decline.mutate(undefined)}>Decline</Button></div>
      ) : (
        <form className="row" onSubmit={(e) => { e.preventDefault(); if (Number(counter) > 0) send.mutate(toPaise(counter), { onSuccess: () => setCounter(null) }) }}>
          <Field label={`Your price per ${a.unit}, in ₹`}><input autoFocus inputMode="decimal" value={counter} onChange={(e) => setCounter(e.target.value)} /></Field><Button small type="submit" busy={send.isPending} disabled={!(Number(counter) > 0)}>Send price</Button><Button small kind="quiet" onClick={() => setCounter(null)}>Not now</Button>
        </form>
      ))}
      {!myTurn && (a.status === 'Requested' || a.status === 'Countered') && <p className="muted">Waiting for {farmer ? a.businessName : a.farmName} to answer.</p>}
    </article>
  )
}
