import { CircleCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button, Dialog, Field, StarInput } from '../../components/ui'
import { useAct } from '../../hooks'
import { services } from '../../services'
import { ASPECTS, FEEDBACK_CATEGORIES, type Feedback, type FeedbackCategory, type FeedbackInput, type Order, type OrderItem } from '../../types'

const titles = { review: 'Write a review', platform: 'Rate your experience', complaint: 'Report a problem' }

/** The one form behind reviews, platform feedback, complaints and edits. */
export function FeedbackDialog({ kind, order, item, edit, onClose }: { kind: Feedback['kind']; order?: Order; item?: OrderItem; edit?: Feedback; onClose: () => void }) {
  const complaint = kind === 'complaint'
  const [rating, setRating] = useState(edit?.rating ?? 0)
  const [aspects, setAspects] = useState(edit?.aspects ?? {})
  const [category, setCategory] = useState<FeedbackCategory>(edit?.category ?? (kind === 'platform' ? 'Website/App' : 'Product'))
  const [productId, setProductId] = useState(item?.productId ?? '')
  const [comment, setComment] = useState(edit?.comment ?? '')
  const [errors, setErrors] = useState<{ rating?: string; comment?: string }>({})
  const save = useAct(async (input: FeedbackInput) => { if (edit) await services.feedback.update(edit.id, input); else await services.feedback.create(input) })

  if (save.isSuccess) return (
    <Dialog title={edit ? 'Changes saved' : 'Thank you'} onClose={onClose}>
      <div className="empty"><CircleCheck size={40} aria-hidden /><h3>{edit ? 'Your feedback is updated' : complaint ? 'We have your report' : 'Your feedback is in'}</h3><p>{complaint ? 'Our support team will look at it. Follow its progress under Feedback.' : 'You can change it under Feedback until the team starts on it.'}</p><Button onClick={onClose}>Done</Button></div>
    </Dialog>
  )
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = { rating: !complaint && !rating ? 'Choose a rating from 1 to 5 stars.' : undefined, comment: comment.trim().length < 10 ? 'Write at least 10 characters so we know what happened.' : undefined }
    setErrors(next)
    if (next.rating || next.comment) return
    save.mutate({ kind, orderId: edit?.orderId ?? order?.id, productId: edit?.productId ?? (productId || undefined), category, rating: complaint ? 1 : rating, aspects, comment })
  }
  const subject = item?.name ?? edit?.productName ?? (order && `Order ${order.id}`)
  return (
    <Dialog title={edit ? 'Edit your feedback' : titles[kind]} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {subject && <p className="muted">{subject}{order && `, from ${order.farmName}`}</p>}
        {!complaint && <><StarInput big label="Overall" value={rating} onChange={setRating} />{errors.rating && <p className="warn-text" role="alert">{errors.rating}</p>}</>}
        {kind === 'review' && <div className="aspects">{ASPECTS.map((a) => <StarInput key={a} label={a} value={aspects[a] ?? 0} onChange={(n) => setAspects({ ...aspects, [a]: n })} />)}</div>}
        {kind !== 'review' && !edit && <Field label="What is it about?"><select value={category} onChange={(e) => setCategory(e.target.value as FeedbackCategory)}>{FEEDBACK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>}
        {complaint && order && !item && <Field label="Which item?"><select value={productId} onChange={(e) => setProductId(e.target.value)}><option value="">The whole order</option>{order.items.map((i) => <option key={i.productId} value={i.productId}>{i.name}</option>)}</select></Field>}
        <Field label={complaint ? 'What went wrong?' : 'Your comments'} error={errors.comment}><textarea rows={4} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
        <div className="row end"><Button kind="quiet" onClick={onClose}>Not now</Button><Button type="submit" busy={save.isPending}>{edit ? 'Save changes' : complaint ? 'Send report' : 'Send feedback'}</Button></div>
      </form>
    </Dialog>
  )
}
