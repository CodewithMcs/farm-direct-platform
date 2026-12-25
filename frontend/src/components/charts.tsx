import { useState } from 'react'

export interface Point { label: string; value: number }

/** Rounds the axis up to a tidy maximum with four steps. */
function axis(max: number) {
  if (max <= 4) return [0, 1, 2, 3, 4]
  const raw = max / 4
  const unit = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((n) => n * unit).find((n) => n >= raw)!
  return [0, 1, 2, 3, 4].map((i) => i * step)
}

/** Single-series column chart. The latest column is solid; hover, tap or focus any other to read it. */
export function Columns({ data, format, short = format, title }: { data: Point[]; format: (n: number) => string; short?: (n: number) => string; title: string }) {
  const [active, setActive] = useState<number | null>(null)
  const ticks = axis(Math.max(...data.map((d) => d.value)))
  const top = ticks[4]
  const shown = active ?? data.length - 1
  return (
    <figure className="columns">
      <figcaption><b>{format(data[shown].value)}</b><span>{data[shown].label}</span></figcaption>
      <div className="plot" role="group" aria-label={title} onPointerLeave={() => setActive(null)}>
        <ul className="ticks" aria-hidden="true">{[...ticks].reverse().map((t) => <li key={t}><span>{short(t)}</span></li>)}</ul>
        <div className="cols">{data.map((d, i) => (
          <button key={i} type="button" className={i === shown ? 'on' : ''} aria-label={`${d.label}: ${format(d.value)}`}
            onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)} onBlur={() => setActive(null)}>
            <i style={{ height: `${d.value ? Math.max((d.value / top) * 100, 2) : 0}%` }} />
          </button>
        ))}</div>
      </div>
      <div className="axis" aria-hidden="true"><span>{data[0].label}</span><span>{data[data.length - 1].label}</span></div>
    </figure>
  )
}

/** Ranked horizontal bars with the value written at the end of every row. */
export function Bars({ data, format = String }: { data: Point[]; format?: (n: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  if (!data.length) return <p className="muted">Nothing to show yet.</p>
  return (
    <ul className="bars">
      {data.map((d) => (
        <li key={d.label}><span>{d.label}</span><b>{format(d.value)}</b><i><em style={{ width: `${(d.value / max) * 100}%` }} /></i></li>
      ))}
    </ul>
  )
}

/** Two-part split of a whole. Every part is named and valued beside the ring. */
export function Split({ parts, format, title }: { parts: [Point, Point]; format: (n: number) => string; title: string }) {
  const total = parts[0].value + parts[1].value
  if (!total) return <p className="muted">Nothing to show yet.</p>
  const share = parts[0].value / total
  const R = 42
  const C = 2 * Math.PI * R
  const gap = share > 0.02 && share < 0.98 ? 3 : 0
  return (
    <div className="ring">
      <svg viewBox="0 0 110 110" role="img" aria-label={`${title}: ${parts.map((p) => `${p.label} ${format(p.value)}`).join(', ')}`}>
        <g fill="none" strokeWidth="14" transform="rotate(-90 55 55)">
          <circle cx="55" cy="55" r={R} className="c1" strokeDasharray={`${Math.max(share * C - gap, 0)} ${C}`} />
          <circle cx="55" cy="55" r={R} className="c2" strokeDasharray={`${Math.max((1 - share) * C - gap, 0)} ${C}`} strokeDashoffset={-share * C} />
        </g>
      </svg>
      <dl>{parts.map((p, i) => <div key={p.label}><dt><i className={`c${i + 1}`} />{p.label}</dt><dd>{format(p.value)} <small>{Math.round((p.value / total) * 100)}%</small></dd></div>)}</dl>
    </div>
  )
}

/** Tiny shape-only trend for KPI cards. The number beside it carries the value. */
export function Spark({ values }: { values: number[] }) {
  const max = Math.max(...values, 1)
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 76 + 2},${26 - (v / max) * 22}`)
  const [x, y] = pts[pts.length - 1].split(',')
  return <svg className="spark" viewBox="0 0 80 30" aria-hidden="true"><polyline points={pts.join(' ')} /><circle cx={x} cy={y} r="3" /></svg>
}
