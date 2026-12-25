import { Download, Flag, MessageSquareText, Star, TimerReset } from 'lucide-react'
import { useState } from 'react'
import { Bars, Columns } from '../../components/charts'
import { Badge, Button, DataTable, Dialog, Field, Kpis, Load, PageHead, Panel, Stars } from '../../components/ui'
import { useAct, useFeedback, useSupportStaff, useToast } from '../../hooks'
import { date, DAY, dateTime } from '../../lib/format'
import { average, reviewsOf, starCounts, totals } from '../../lib/stats'
import { services } from '../../services'
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUSES, type Feedback, type FeedbackStatus } from '../../types'
import { Reply } from './FarmerFeedback'
import { FeedbackStory, kindLabel } from './shared'

const periods: Record<string, number> = { 'Last 7 days': 7, 'Last 30 days': 30, 'Last 60 days': 60 }

function toCsv(items: Feedback[]) {
  // A leading = + - or @ would run as a formula in a spreadsheet, so those cells get a quote in front.
  const cell = (v: unknown) => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replaceAll('"', '""')}"`
  const rows = items.map((f) => [f.id, kindLabel[f.kind], f.createdAt, f.userName, f.farmName, f.orderId, f.category, f.rating, f.status, f.assignee, f.comment])
  return [['ID', 'Type', 'Date', 'Customer', 'Farm', 'Order', 'Category', 'Rating', 'Status', 'Assigned to', 'Comment'], ...rows].map((r) => r.map(cell).join(',')).join('\n')
}

export function AdminFeedback() {
  const q = useFeedback()
  const toast = useToast()
  const [openId, setOpenId] = useState<string | null>(null)
  const open = q.data?.find((f) => f.id === openId)
  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob(['\ufeff' + toCsv(q.data ?? [])], { type: 'text/csv' }))
    Object.assign(document.createElement('a'), { href: url, download: 'feedback-report.csv' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('Feedback report exported')
  }
  return (
    <>
      <PageHead title="Feedback and complaints" text="Read, assign and resolve what buyers send."><Button kind="quiet" icon={Download} disabled={!q.data} onClick={exportCsv}>Export CSV</Button></PageHead>
      <Load q={q}>{(items) => {
        const complaints = items.filter((f) => f.kind === 'complaint')
        const openOnes = complaints.filter((f) => f.status === 'New' || f.status === 'Under review')
        const weeks = Array.from({ length: 8 }, (_, i) => {
          const end = Date.now() - (7 - i) * 7 * DAY
          return { label: `Week to ${date(new Date(end).toISOString())}`, value: items.filter((f) => { const t = +new Date(f.createdAt); return t > end - 7 * DAY && t <= end }).length }
        })
        const farms = [...new Set(items.flatMap((f) => f.farmName ?? []))].sort()
        return (
          <>
            <Kpis items={[
              { label: 'All feedback', value: String(items.length), icon: MessageSquareText, note: `${reviewsOf(items).length} are product reviews` },
              { label: 'Average rating', value: average(items.filter((f) => f.kind !== 'complaint').map((f) => f.rating)).toFixed(1), icon: Star, note: 'Reviews and platform ratings' },
              { label: 'Open complaints', value: String(openOnes.length), icon: Flag, note: `${openOnes.filter((f) => !f.assignee).length} not assigned` },
              { label: 'Resolved complaints', value: String(complaints.filter((f) => f.status === 'Resolved').length), icon: TimerReset, note: `of ${complaints.length} received` },
            ]} />
            <div className="panels three">
              <Panel title="Feedback per week"><Columns title="Feedback per week" data={weeks} format={(n) => `${n} received`} /></Panel>
              <Panel title="Problems reported most"><Bars data={totals(complaints, (f) => f.category)} /></Panel>
              <Panel title="Ratings"><Bars data={starCounts(items.filter((f) => f.kind !== 'complaint'))} /></Panel>
            </div>
            <Panel>
              <DataTable rows={items} onRow={(f) => setOpenId(f.id)} empty="No feedback matches" search={(f) => `${f.id} ${f.userName} ${f.farmName} ${f.orderId} ${f.productName} ${f.comment}`}
                filters={[
                  { label: 'Type', options: Object.values(kindLabel), test: (f, v) => kindLabel[f.kind] === v },
                  { label: 'Status', options: FEEDBACK_STATUSES, test: (f, v) => f.status === v },
                  { label: 'Category', options: FEEDBACK_CATEGORIES, test: (f, v) => f.category === v },
                  { label: 'Rating', options: ['5', '4', '3', '2', '1'], test: (f, v) => f.kind !== 'complaint' && f.rating === Number(v) },
                  { label: 'Farm', options: farms, test: (f, v) => f.farmName === v },
                  { label: 'Date', options: Object.keys(periods), test: (f, v) => Date.now() - +new Date(f.createdAt) < periods[v] * DAY },
                ]}
                columns={[
                  { head: 'ID', cell: (f) => <button type="button" className="link" onClick={() => setOpenId(f.id)}>{f.id}</button>, sort: (f) => f.id },
                  { head: 'Date', cell: (f) => date(f.createdAt), sort: (f) => f.createdAt },
                  { head: 'From', cell: (f) => <>{f.userName}{f.farmName && <small>{f.farmName}</small>}</>, sort: (f) => f.userName },
                  { head: 'About', cell: (f) => <>{kindLabel[f.kind]}<small>{f.category}</small></>, sort: (f) => f.kind },
                  { head: 'Comment', cell: (f) => <span className="clip">{f.comment}</span> },
                  { head: 'Rating', cell: (f) => (f.kind === 'complaint' ? 'None' : <Stars value={f.rating} />), sort: (f) => (f.kind === 'complaint' ? 0 : f.rating) },
                  { head: 'Status', cell: (f) => <Badge>{f.status}</Badge>, sort: (f) => FEEDBACK_STATUSES.indexOf(f.status) },
                ]} />
            </Panel>
          </>
        )
      }}</Load>
      {open && <Resolve f={open} onClose={() => setOpenId(null)} />}
    </>
  )
}

function Resolve({ f, onClose }: { f: Feedback; onClose: () => void }) {
  const staff = useSupportStaff()
  const [note, setNote] = useState('')
  const setStatus = useAct((s: FeedbackStatus) => services.feedback.setStatus(f.id, s), (s) => `${f.id} is now ${s.toLowerCase()}`)
  const assign = useAct((name: string) => services.feedback.assign(f.id, name), (n) => (n ? `Assigned to ${n}` : 'No longer assigned'))
  const addNote = useAct((t: string) => services.feedback.addNote(f.id, t), 'Note added')
  return (
    <Dialog wide title={`${f.id} from ${f.userName}`} onClose={onClose}>
      <div className="split">
        <div><FeedbackStory f={f} /><Reply f={f} label="Reply to the customer" /></div>
        <aside className="workspace">
          <Field label="Status"><select value={f.status} disabled={setStatus.isPending} onChange={(e) => setStatus.mutate(e.target.value as FeedbackStatus)}>{FEEDBACK_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Assigned to"><select value={f.assignee ?? ''} onChange={(e) => assign.mutate(e.target.value)}><option value="">Nobody yet</option>{staff.data?.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <h3>Internal notes</h3>
          {f.notes.length === 0 && <p className="muted">Only admins see these.</p>}
          {f.notes.map((n, i) => <blockquote key={i}><b>{n.by}</b> <time>{dateTime(n.at)}</time><p>{n.text}</p></blockquote>)}
          <form onSubmit={(e) => { e.preventDefault(); addNote.mutate(note, { onSuccess: () => setNote('') }) }}>
            <Field label="Add a note"><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            <Button small kind="quiet" type="submit" disabled={!note.trim()} busy={addNote.isPending}>Add note</Button>
          </form>
        </aside>
      </div>
    </Dialog>
  )
}
