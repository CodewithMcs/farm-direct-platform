import { useState } from 'react'

export interface Point { label: string; value: number }

/** Single-series column chart. Hover, tap or focus a column to read its value. The last column is labelled. */
export function Columns({ data, format, title }: { data: Point[]; format: (n: number) => string; title: string }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(...data.map((d) => d.value), 1)
  const shown = active ?? data.length - 1
  return (
    <figure className="columns">
      <figcaption><b>{format(data[shown].value)}</b> <span>{data[shown].label}</span></figcaption>
      <div className="plot" role="group" aria-label={title} onPointerLeave={() => setActive(null)}>
        {data.map((d, i) => (
          <button key={i} type="button" className={i === shown ? 'on' : ''} aria-label={`${d.label}: ${format(d.value)}`}
            onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)} onBlur={() => setActive(null)}>
            <i style={{ height: `${Math.max((d.value / max) * 100, d.value ? 2 : 0)}%` }} />
          </button>
        ))}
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
