const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const inrPaise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
const inrShort = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1 })
const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const weekday = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
const dayTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export const DAY = 86_400_000
export const money = (paise: number) => (paise % 100 ? inrPaise : inr).format(paise / 100)
export const moneyShort = (paise: number) => (paise >= 1_000_000 ? inrShort.format(paise / 100) : inr.format(Math.round(paise / 100)))
export const date = (iso: string) => day.format(new Date(iso))
export const dateTime = (iso: string) => dayTime.format(new Date(iso))
export const toPaise = (rupees: string | number) => Math.round(Number(rupees) * 100)

export function ago(iso: string) {
  const days = Math.floor((Date.now() - +new Date(iso)) / DAY)
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`
}
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
/** "Ananya Iyer" -> "Ananya I." so public pages never show a buyer's full name. */
export const maskName = (name: string) => {
  const [first, last] = name.split(' ')
  return last ? `${first} ${last[0]}.` : first
}
/** "180 kg", but "18 × 250 g" when the unit already starts with a number. */
export const amount = (n: number, unit: string) => (/^\d/.test(unit) ? `${n} × ${unit}` : `${n} ${unit}`)

/** "Sun, 27 Dec" */
export const shortDay = (iso: string) => weekday.format(new Date(iso))
/** Noon some days from now, so the date reads the same in every time zone nearby. */
export function dayFromNow(days: number) {
  const d = new Date(Date.now() + days * DAY)
  d.setHours(12, 0, 0, 0)
  return d.toISOString()
}
/** Calendar days from today, so 11 pm tonight to noon tomorrow counts as one. */
export function daysUntil(iso: string) {
  const midnight = (d: Date) => new Date(d).setHours(0, 0, 0, 0)
  return Math.round((midnight(new Date(iso)) - midnight(new Date())) / DAY)
}
/** "tomorrow" or "in 2 days" */
export const inDays = (n: number) => (n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`)
