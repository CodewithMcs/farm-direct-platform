const month = new Intl.DateTimeFormat('en-IN', { month: 'short' })
const weekday = new Intl.DateTimeFormat('en-IN', { weekday: 'short' })

/** Calendar-style date for schedules. */
export function DayBadge({ iso }: { iso: string }) {
  const d = new Date(iso)
  return <time className="day" dateTime={iso}><span>{month.format(d)}</span><b>{d.getDate()}</b><span>{weekday.format(d)}</span></time>
}
