import type { ReactNode } from 'react'
import { Bars } from '../../components/charts'
import { Badge, Stars, Timeline } from '../../components/ui'
import { date, dateTime } from '../../lib/format'
import { aspectAverages, average, starCounts } from '../../lib/stats'
import type { Feedback } from '../../types'

export const kindLabel: Record<Feedback['kind'], string> = { review: 'Review', platform: 'Platform feedback', complaint: 'Complaint' }

export function RatingSummary({ items }: { items: Feedback[] }) {
  const aspects = aspectAverages(items)
  return (
    <div className="rating-summary">
      <p className="big-rating"><b>{average(items.map((f) => f.rating)).toFixed(1)}</b><span>out of 5, from {items.length} {items.length === 1 ? 'review' : 'reviews'}</span></p>
      <Bars data={starCounts(items)} />
      {aspects.length > 0 && <><h3>By topic</h3><Bars data={aspects} format={(n) => n.toFixed(1)} /></>}
    </div>
  )
}

export function ReviewCard({ f, hideProduct, children }: { f: Feedback; hideProduct?: boolean; children?: ReactNode }) {
  return (
    <article className="review">
      <header><b>{f.userName}</b>{f.kind !== 'complaint' && <Stars value={f.rating} />}<time>{date(f.createdAt)}</time></header>
      {!hideProduct && f.productName && <p className="muted">{f.productName}{f.orderId && `, order ${f.orderId}`}</p>}
      <p>{f.comment}</p>
      {f.responses.map((r, i) => <blockquote key={i}><b>{r.by}</b><p>{r.text}</p></blockquote>)}
      {children}
    </article>
  )
}

export function FeedbackStory({ f }: { f: Feedback }) {
  return (
    <>
      <dl className="facts">
        <div><dt>Type</dt><dd>{kindLabel[f.kind]}</dd></div><div><dt>Category</dt><dd>{f.category}</dd></div>
        {f.orderId && <div><dt>Order</dt><dd>{f.orderId}</dd></div>}{f.productName && <div><dt>Item</dt><dd>{f.productName}</dd></div>}
        {f.farmName && <div><dt>Farm</dt><dd>{f.farmName}</dd></div>}{f.kind !== 'complaint' && <div><dt>Rating</dt><dd><Stars value={f.rating} /></dd></div>}
        <div><dt>Status</dt><dd><Badge>{f.status}</Badge></dd></div>
      </dl>
      <p className="comment">{f.comment}</p>
      {f.responses.map((r, i) => <blockquote key={i}><b>{r.by}</b> <time>{dateTime(r.at)}</time><p>{r.text}</p></blockquote>)}
      <h3>History</h3>
      <Timeline steps={f.history.map((h) => ({ label: h.status === 'New' ? 'Received' : h.status, time: dateTime(h.at) }))} />
    </>
  )
}
