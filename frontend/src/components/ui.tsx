import { AlertTriangle, ChevronLeft, ChevronRight, Leaf, Minus, Plus, Search, Star, X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { ORDER_STEPS, type OrderStatus } from '../types'
import { Spark } from './charts'
export { Thumb } from './Photo'

export function Button({ kind = 'primary', small, busy, icon: Icon, children, ...rest }: {
  kind?: 'primary' | 'quiet' | 'danger' | 'sun'; small?: boolean; busy?: boolean; icon?: LucideIcon
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} disabled={busy || rest.disabled} className={`btn ${kind} ${small ? 'small' : ''} ${rest.className ?? ''}`}>
      {Icon && <Icon size={small ? 16 : 18} aria-hidden />}{busy ? 'Working…' : children}
    </button>
  )
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className={`field ${error ? 'bad' : ''}`}>
      <span>{label}</span>{children}
      {error ? <small role="alert">{error}</small> : hint && <small>{hint}</small>}
    </label>
  )
}

const tones: Record<string, string> = {
  Delivered: 'good', Resolved: 'good', Accepted: 'good', Verified: 'good', Active: 'good', 'On sale': 'good', 'Simulated paid': 'good', 'In stock': 'good',
  Placed: 'warn', New: 'warn', Requested: 'warn', 'Due on delivery': 'warn', 'Low stock': 'warn', Paused: 'warn', 'Not verified': 'warn',
  Confirmed: 'info', Packed: 'info', 'Out for delivery': 'info', 'Under review': 'info', Countered: 'info',
  Upcoming: 'info', Cancelled: 'bad', Rejected: 'bad', Declined: 'bad', 'Sold out': 'bad', Suspended: 'bad',
}
export const Badge = ({ children }: { children: string }) => <span className={`badge ${tones[children] ?? 'plain'}`}>{children}</span>

export function Stars({ value, count }: { value: number; count?: number }) {
  if (count === 0) return <span className="stars none">No reviews yet</span>
  return (
    <span className="stars" aria-label={`${value.toFixed(1)} out of 5 stars${count ? `, ${count} reviews` : ''}`}>
      <Star size={15} aria-hidden /> <b>{value.toFixed(1)}</b>{count !== undefined && <span>({count})</span>}
    </span>
  )
}
export function StarInput({ value, onChange, label, big }: { value: number; onChange: (n: number) => void; label: string; big?: boolean }) {
  const name = useId()
  const [hover, setHover] = useState(0)
  return (
    <fieldset className={`star-input ${big ? 'big' : ''}`} onPointerLeave={() => setHover(0)}>
      <legend>{label}</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className={n <= (hover || value) ? 'on' : ''} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(n)}>
          <input type="radio" name={name} checked={value === n} onChange={() => onChange(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`} />
          <Star size={big ? 34 : 22} aria-hidden />
        </label>
      ))}
    </fieldset>
  )
}

export function Quantity({ value, onChange, max = 9999, label }: { value: number; onChange: (n: number) => void; max?: number; label: string }) {
  const set = (n: number) => onChange(Math.max(1, Math.min(max, n || 1)))
  return (
    <div className="qty" role="group" aria-label={label}>
      <button type="button" aria-label="Less" disabled={value <= 1} onClick={() => set(value - 1)}><Minus size={16} /></button>
      <input inputMode="numeric" aria-label={label} value={value} onChange={(e) => set(parseInt(e.target.value.replace(/\D/g, ''), 10))} />
      <button type="button" aria-label="More" disabled={value >= max} onClick={() => set(value + 1)}><Plus size={16} /></button>
    </div>
  )
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className={wide ? 'wide' : ''} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }} onPointerDown={(e) => e.target === ref.current && onClose()}>
      <div className="dialog-in">
        <header><h2>{title}</h2><button type="button" className="icon" aria-label="Close" onClick={onClose}><X size={20} /></button></header>
        {children}
      </div>
    </dialog>
  )
}
export function Confirm({ title, text, action, busy, onConfirm, onClose }: { title: string; text: string; action: string; busy?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{text}</p>
      <div className="row end"><Button kind="quiet" onClick={onClose}>Go back</Button><Button kind="danger" busy={busy} onClick={onConfirm}>{action}</Button></div>
    </Dialog>
  )
}

export const Empty = ({ title, text, children }: { title: string; text: string; children?: ReactNode }) => (
  <div className="empty"><Leaf size={28} aria-hidden /><h3>{title}</h3><p>{text}</p>{children}</div>
)
export const CardsLoading = ({ n = 8 }: { n?: number }) => <div className="products" aria-label="Loading" role="status">{Array.from({ length: n }, (_, i) => <div key={i} className="product skeleton"><i /><b /><b /></div>)}</div>
export const Loading = ({ rows = 4 }: { rows?: number }) => <div className="loading" aria-label="Loading" role="status">{Array.from({ length: rows }, (_, i) => <i key={i} />)}</div>

/** Shows loading and error states for a query, then its data. */
export function Load<T>({ q, children, rows, wait }: { q: { data?: T; error: Error | null; refetch: () => unknown }; children: (data: T) => ReactNode; rows?: number; wait?: ReactNode }) {
  if (q.data !== undefined) return <>{children(q.data)}</>
  if (q.error) return <div className="empty"><AlertTriangle size={28} aria-hidden /><h3>This did not load</h3><p>{q.error.message}</p><Button kind="quiet" onClick={() => q.refetch()}>Try again</Button></div>
  return <>{wait ?? <Loading rows={rows} />}</>
}

export const PageHead = ({ title, text, children }: { title: string; text?: string; children?: ReactNode }) => (
  <header className="page-head"><div><h1>{title}</h1>{text && <p>{text}</p>}</div>{children && <div className="row">{children}</div>}</header>
)
export const Panel = ({ title, aside, children, className = '' }: { title?: string; aside?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`panel ${className}`}>{title && <header><h2>{title}</h2>{aside}</header>}{children}</section>
)

export interface Kpi { label: string; value: string; icon: LucideIcon; note?: string; change?: number; trend?: number[] }
export const Kpis = ({ items }: { items: Kpi[] }) => (
  <dl className="kpis">
    {items.map(({ label, value, icon: Icon, note, change, trend }) => (
      <div key={label}>
        <dt><i><Icon size={18} aria-hidden /></i>{label}</dt><dd>{value}{trend && <Spark values={trend} />}</dd>
        {change !== undefined ? <p><b className={change >= 0 ? 'up' : 'down'}>{change >= 0 ? '↑' : '↓'} {Math.abs(change)}%</b> on the 4 weeks before</p> : note && <p>{note}</p>}
      </div>
    ))}
  </dl>
)

export interface Column<T> { head: string; cell: (row: T) => ReactNode; sort?: (row: T) => string | number; num?: boolean }
export interface Filter<T> { label: string; options: readonly string[]; test: (row: T, value: string) => boolean }

/** Searchable, filterable, sortable, paginated table that becomes a list of cards on phones. */
export function DataTable<T extends { id: string }>({ rows, columns, search, filters = [], pageSize = 10, empty = 'Nothing matches', onRow }: {
  rows: T[]; columns: Column<T>[]; search?: (row: T) => string; filters?: Filter<T>[]; pageSize?: number; empty?: string; onRow?: (row: T) => void
}) {
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<Record<string, string>>({})
  const [sort, setSort] = useState<{ i: number; dir: 1 | -1 } | null>(null)
  const [page, setPage] = useState(0)
  const result = useMemo(() => {
    const words = text.trim().toLowerCase()
    const out = rows.filter((r) => (!words || !search || search(r).toLowerCase().includes(words)) && filters.every((f) => !picked[f.label] || f.test(r, picked[f.label])))
    const by = sort && columns[sort.i].sort
    if (by) out.sort((a, b) => { const [x, y] = [by(a), by(b)]; return (x < y ? -1 : x > y ? 1 : 0) * sort.dir })
    return out
  }, [rows, columns, filters, search, text, picked, sort])
  const pages = Math.max(1, Math.ceil(result.length / pageSize))
  const at = Math.min(page, pages - 1)
  return (
    <div className="table">
      {(search || filters.length > 0) && (
        <div className="tools">
          {search && <label className="search"><Search size={17} aria-hidden /><input type="search" placeholder="Search" aria-label="Search this table" value={text} onChange={(e) => { setText(e.target.value); setPage(0) }} /></label>}
          {filters.map((f) => (
            <select key={f.label} aria-label={f.label} value={picked[f.label] ?? ''} onChange={(e) => { setPicked({ ...picked, [f.label]: e.target.value }); setPage(0) }}>
              <option value="">{f.label}: all</option>{f.options.map((o) => <option key={o}>{o}</option>)}
            </select>
          ))}
        </div>
      )}
      {result.length === 0 ? <Empty title={empty} text="Clear the search or choose a different filter." /> : (
        <table>
          <thead><tr>{columns.map((c, i) => (
            <th key={c.head} className={c.num ? 'num' : ''} aria-sort={sort?.i === i ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
              {c.sort ? <button type="button" onClick={() => setSort({ i, dir: sort?.i === i && sort.dir === 1 ? -1 : 1 })}>{c.head}{sort?.i === i && (sort.dir === 1 ? ' ↑' : ' ↓')}</button> : c.head}
            </th>
          ))}</tr></thead>
          <tbody>{result.slice(at * pageSize, (at + 1) * pageSize).map((r) => (
            <tr key={r.id} className={onRow ? 'click' : ''} onClick={onRow && ((e) => !(e.target as HTMLElement).closest('a,button,input,select') && onRow(r))}>
              {columns.map((c) => <td key={c.head} data-l={c.head} className={c.num ? 'num' : ''}>{c.cell(r)}</td>)}
            </tr>
          ))}</tbody>
        </table>
      )}
      {pages > 1 && (
        <nav className="pages" aria-label="Table pages">
          <span>{at * pageSize + 1} to {Math.min((at + 1) * pageSize, result.length)} of {result.length}</span>
          <button type="button" className="icon" aria-label="Previous page" disabled={at === 0} onClick={() => setPage(at - 1)}><ChevronLeft size={18} /></button>
          <button type="button" className="icon" aria-label="Next page" disabled={at >= pages - 1} onClick={() => setPage(at + 1)}><ChevronRight size={18} /></button>
        </nav>
      )}
    </div>
  )
}

/** Vertical history of an order or complaint. Steps without a time are still to come. */
export const Timeline = ({ steps }: { steps: { label: string; time?: string; text?: string }[] }) => (
  <ol className="timeline">{steps.map((s, i) => <li key={i} className={s.time ? 'done' : ''}><b>{s.label}</b>{s.time && <time>{s.time}</time>}{s.text && <p>{s.text}</p>}</li>)}</ol>
)

/** Five-step order progress. Filled steps are done. */
export function Progress({ status }: { status: OrderStatus }) {
  const at = ORDER_STEPS.indexOf(status as never)
  if (at < 0) return null
  return <ol className="progress" aria-label={`Progress: ${status}`}>{ORDER_STEPS.map((s, i) => <li key={s} className={i <= at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}><span>{s}</span></li>)}</ol>
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
  if (pages < 2) return null
  return (
    <nav className="pager" aria-label="Pages">
      <button type="button" className="icon" aria-label="Previous page" disabled={page === 0} onClick={() => onPage(page - 1)}><ChevronLeft size={18} /></button>
      {Array.from({ length: pages }, (_, i) => <button key={i} type="button" aria-current={i === page ? 'page' : undefined} onClick={() => onPage(i)}>{i + 1}</button>)}
      <button type="button" className="icon" aria-label="Next page" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}><ChevronRight size={18} /></button>
    </nav>
  )
}
