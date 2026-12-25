import { useState } from 'react'
import { Badge, Button, Empty, Field, Load, PageHead, Panel } from '../../components/ui'
import { useAct, useFeedback } from '../../hooks'
import { reviewsOf } from '../../lib/stats'
import { services } from '../../services'
import type { Feedback } from '../../types'
import { RatingSummary, ReviewCard } from './shared'

export function Reply({ f, label = 'Your reply' }: { f: Feedback; label?: string }) {
  const [text, setText] = useState<string | null>(null)
  const send = useAct((t: string) => services.feedback.respond(f.id, t), 'Reply sent')
  if (text === null) return <Button small kind="quiet" onClick={() => setText('')}>Reply</Button>
  return (
    <form className="reply" onSubmit={(e) => { e.preventDefault(); send.mutate(text, { onSuccess: () => setText(null) }) }}>
      <Field label={label}><textarea rows={3} autoFocus value={text} onChange={(e) => setText(e.target.value)} /></Field>
      <div className="row end"><Button small kind="quiet" onClick={() => setText(null)}>Not now</Button><Button small type="submit" busy={send.isPending} disabled={!text.trim()}>Send reply</Button></div>
    </form>
  )
}

export function FarmerFeedback() {
  return (
    <>
      <PageHead title="Feedback" text="What buyers say about your produce. Names are shortened to protect their privacy." />
      <Load q={useFeedback()}>{(items) => {
        const reviews = reviewsOf(items)
        const complaints = items.filter((f) => f.kind === 'complaint')
        if (!items.length) return <Empty title="No feedback yet" text="Reviews appear here after buyers receive their orders." />
        return (
          <div className="split flip">
            <div>
              {complaints.length > 0 && <Panel title="Complaints">{complaints.map((f) => <ReviewCard key={f.id} f={f}><footer><Badge>{f.status}</Badge><span className="muted">{f.category}</span><Reply f={f} /></footer></ReviewCard>)}</Panel>}
              <Panel title="Reviews">{reviews.map((f) => <ReviewCard key={f.id} f={f}><footer>{!f.responses.length && <Reply f={f} />}</footer></ReviewCard>)}</Panel>
            </div>
            {reviews.length > 0 && <Panel title="Your rating"><RatingSummary items={reviews} /></Panel>}
          </div>
        )
      }}</Load>
    </>
  )
}
