import { DAY } from '../lib/format'
import { WINDOWS, type Slot } from '../types'
import { Field } from './ui'

const weekday = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

/** Noon on a day some days from now, so the date reads the same in every time zone nearby. */
export function dayFromNow(days: number) {
  const d = new Date(Date.now() + days * DAY)
  d.setHours(12, 0, 0, 0)
  return d.toISOString()
}
export const slotText = (s: Slot) => `${weekday.format(new Date(s.date))}, ${s.window.split(',')[0].toLowerCase()}`

export function SlotPicker({ value, onChange, days = 5 }: { value: Slot; onChange: (s: Slot) => void; days?: number }) {
  const options = Array.from({ length: days }, (_, i) => dayFromNow(i + 1))
  return (
    <div className="two">
      <Field label="Delivery day"><select value={value.date} onChange={(e) => onChange({ ...value, date: e.target.value })}>
        {!options.includes(value.date) && <option value={value.date}>{weekday.format(new Date(value.date))}</option>}
        {options.map((d) => <option key={d} value={d}>{weekday.format(new Date(d))}</option>)}
      </select></Field>
      <Field label="Time"><select value={value.window} onChange={(e) => onChange({ ...value, window: e.target.value as Slot['window'] })}>{WINDOWS.map((w) => <option key={w}>{w}</option>)}</select></Field>
    </div>
  )
}
