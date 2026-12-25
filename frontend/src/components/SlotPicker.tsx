import { dayFromNow, shortDay } from '../lib/format'
import { WINDOWS, type Slot } from '../types'
import { Field } from './ui'

export const slotText = (s: Slot) => `${shortDay(s.date)}, ${s.window.split(',')[0].toLowerCase()}`

/** Offers `count` days, starting `from` days after today. */
export function SlotPicker({ value, onChange, from, count = 5 }: { value: Slot; onChange: (s: Slot) => void; from: number; count?: number }) {
  const options = Array.from({ length: count }, (_, i) => dayFromNow(from + i))
  return (
    <div className="two">
      <Field label="Delivery day"><select value={value.date} onChange={(e) => onChange({ ...value, date: e.target.value })}>
        {!options.includes(value.date) && <option value={value.date}>{shortDay(value.date)}</option>}
        {options.map((d) => <option key={d} value={d}>{shortDay(d)}</option>)}
      </select></Field>
      <Field label="Time"><select value={value.window} onChange={(e) => onChange({ ...value, window: e.target.value as Slot['window'] })}>{WINDOWS.map((w) => <option key={w}>{w}</option>)}</select></Field>
    </div>
  )
}
