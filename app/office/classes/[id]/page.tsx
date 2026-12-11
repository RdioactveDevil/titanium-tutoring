import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/office/auth'
import { getClassDetail, scheduleLabel } from '@/lib/office/data/classes'
import { listUpcomingLessons } from '@/lib/office/data/lessons'
import { listTutors, tutorLabel } from '@/lib/office/data/staff'
import { formatAdelaide, formatCents } from '@/lib/office/format'
import { adelaideDate } from '@/lib/office/time'
import ActionForm from '../../ActionForm'
import ConfirmDelete from '../../ConfirmDelete'
import { cancelUpcoming, coverLesson, moveLesson } from '../../lessons/actions'
import ClassFields from '../ClassFields'
import EnrolForm from '../EnrolForm'
import { archiveClass, endEnrolment, setTermFee, syncClass, updateClass } from '../actions'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PRICING: Record<string, string> = { per_lesson: 'Per lesson', per_term: 'Per term', hour_pack: 'Hour pack' }
const dollars = (cents: number) => (cents / 100).toFixed(2)

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const { supabase } = await requireAdmin()
  const detail = await getClassDetail(supabase, id)
  if (!detail) notFound()
  const { cls, enrolments, terms, studentOptions } = detail
  const [allTutors, lessons] = await Promise.all([listTutors(supabase, { includeAdmins: true }), listUpcomingLessons(supabase, id, 8)])
  const tutors = allTutors.filter((t) => t.active || t.id === cls.tutor_id)
  const activeTutors = allTutors.filter((t) => t.active)
  const tutorName = new Map(allTutors.map((t) => [t.id, t.full_name]))
  const today = adelaideDate(new Date().toISOString())
  const current = enrolments.filter((e) => e.ends_on === null || e.ends_on >= today)
  const past = enrolments.filter((e) => e.ends_on !== null && e.ends_on < today)

  const renderEnrolment = (e: (typeof enrolments)[number]) => (
    <div className="office-subcard" key={e.id}>
      <h3>{e.student_name} {e.family_name && <span className="office-muted">({e.family_name})</span>}</h3>
      <p>
        {e.pricing ? PRICING[e.pricing] : '—'}
        {e.pricing === 'per_lesson' && e.rate_cents !== null && ` at ${formatCents(e.rate_cents)}`}
        {e.pricing === 'per_term' && e.term_fee_cents !== null && ` at ${formatCents(e.term_fee_cents)} per term`}
        {' · '}from {e.starts_on}{' · '}{e.ends_on ? `ends ${e.ends_on}` : 'ongoing'}
      </p>
      <ActionForm action={endEnrolment.bind(null, e.id)} submitLabel={e.ends_on ? 'Change end date' : 'End enrolment'}>
        <div className="office-form-grid">
          <label>End date<input name="ends_on" type="date" defaultValue={e.ends_on ?? ''} min={e.starts_on} required /></label>
        </div>
      </ActionForm>
      {e.pricing === 'per_term' && terms.length > 0 && (
        <>
          <h3 className="office-muted">Per-term fee overrides</h3>
          <p className="office-muted">Blank uses the standard fee of {e.term_fee_cents !== null ? formatCents(e.term_fee_cents) : '—'}. $0 means free that term.</p>
          <div className="office-table-wrap">
            <table className="office-table">
              <thead><tr><th>Term</th><th>Fee ($)</th></tr></thead>
              <tbody>
                {terms.map((t) => {
                  const o = e.term_fees.find((f) => f.term_id === t.id)
                  return (
                    <tr key={t.id}>
                      <td>{t.name}</td>
                      <td>
                        <ActionForm action={setTermFee.bind(null, e.id, t.id)} submitLabel="Save" className="office-form-actions">
                          <input name="dollars" inputMode="decimal" aria-label={`Fee for ${t.name}`} defaultValue={o ? dollars(o.fee_cents) : ''} placeholder="Standard" />
                        </ActionForm>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )

  return (
    <>
      <p className="office-muted"><Link href="/office/classes">← All classes</Link></p>
      <h1>{cls.name} {cls.archived && <span className="office-badge office-badge-off">Archived</span>}</h1>
      <p className="office-muted">{scheduleLabel(cls)} · {cls.duration_minutes} minutes</p>

      <h2 className="office-h2">Details</h2>
      <ActionForm action={updateClass.bind(null, id)} submitLabel="Save details">
        <ClassFields tutors={tutors} cls={cls} today={today} />
      </ActionForm>
      {!cls.archived && (
        <div style={{ marginTop: 12, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <ActionForm action={syncClass.bind(null, id)} submitLabel="Sync lessons" className="office-form-actions">{null}</ActionForm>
          <ConfirmDelete action={archiveClass.bind(null, id)} label="Archive class" confirmLabel="Archive and end enrolments" note="Ends every current enrolment today (fees stop) and removes upcoming unrecorded lessons." />
        </div>
      )}
      {!cls.archived && <p className="office-muted">Sync lessons re-creates any missing upcoming lessons and student lists; it is safe to press at any time. Archiving ends current enrolments today and removes upcoming unrecorded lessons; past lessons stay.</p>}

      <h2 className="office-h2">Enrolments</h2>
      {current.length === 0 && <p className="office-muted">No students enrolled.</p>}
      {current.map(renderEnrolment)}
      {past.length > 0 && (
        <>
          <h3 className="office-muted">Ended</h3>
          {past.map(renderEnrolment)}
        </>
      )}
      {!cls.archived && (
        <>
          <h3 className="office-h2">Enrol a student</h3>
          <EnrolForm classId={id} students={studentOptions} today={today} />
        </>
      )}

      <h2 className="office-h2">Next 8 lessons</h2>
      <p className="office-muted">Times are Adelaide time.</p>
      <div className="office-table-wrap">
        <table className="office-table">
          <thead><tr><th>When</th><th>Status</th><th>Tutor</th><th>Students</th><th>Move</th><th>Cover</th><th>Cancel</th></tr></thead>
          <tbody>
            {lessons.length === 0 && <tr><td colSpan={7} className="office-muted">No upcoming lessons.</td></tr>}
            {lessons.map((l) => {
              const isCover = l.tutor_id !== cls.tutor_id
              const moved = l.scheduled_for !== null && l.scheduled_for !== l.starts_at
              return (
                <tr key={l.id}>
                  <td>{formatAdelaide(l.starts_at, 'EEE d MMM yyyy, h:mm a')} {moved && <span className="office-badge">Moved</span>}</td>
                  <td>{l.status}</td>
                  <td>{tutorName.get(l.tutor_id) ?? 'Unknown'} {isCover && <span className="office-badge">Cover</span>}</td>
                  <td>{l.student_count}</td>
                  <td>
                    <ActionForm action={moveLesson.bind(null, l.id)} submitLabel="Move" className="office-form-actions">
                      <input name="starts_at" type="datetime-local" aria-label="New date and time" defaultValue={formatAdelaide(l.starts_at, "yyyy-MM-dd'T'HH:mm")} required />
                    </ActionForm>
                  </td>
                  <td>
                    <ActionForm action={coverLesson.bind(null, l.id)} submitLabel="Cover" className="office-form-actions">
                      <select name="tutor_id" aria-label="Cover tutor" defaultValue={l.tutor_id}>
                        {activeTutors.map((t) => <option key={t.id} value={t.id}>{tutorLabel(t)}</option>)}
                      </select>
                    </ActionForm>
                  </td>
                  <td>
                    <ActionForm action={cancelUpcoming.bind(null, l.id)} submitLabel="Cancel lesson" className="office-form-actions">{null}</ActionForm>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
