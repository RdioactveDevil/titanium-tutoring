import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/office/auth'
import { listFamilies } from '@/lib/office/data/families'
import { listTutors, tutorLabel } from '@/lib/office/data/staff'
import { formatAdelaide } from '@/lib/office/format'
import { STAGES, type Enquiry, type EnquiryNote } from '@/lib/office/types'
import ActionForm from '../../ActionForm'
import LinkFields from './LinkFields'
import { addNote, bookTrial, enrol, linkFamily, markNotProceeding, setStage } from '../actions'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SOURCE: Record<string, string> = { website: 'Website', phone: 'Phone', referral: 'Referral', other: 'Other' }

export default async function EnquiryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ flow?: string | string[] }> }) {
  const { id } = await params
  const sp = await searchParams
  const flow = Array.isArray(sp.flow) ? sp.flow[0] : sp.flow
  if (!UUID.test(id)) notFound()
  const { supabase } = await requireAdmin()
  const { data } = await supabase.from('enquiries').select('*').eq('id', id).maybeSingle()
  if (!data) notFound()
  const e = data as Enquiry
  const [notesRes, tutors, staffRes, families] = await Promise.all([
    supabase.from('enquiry_notes').select('*').eq('enquiry_id', id).order('created_at', { ascending: false }),
    listTutors(supabase, { includeAdmins: true }),
    supabase.from('staff').select('id, full_name'),
    e.family_id ? Promise.resolve([]) : listFamilies(supabase, { status: 'active' }),
  ])
  const notes = (notesRes.data ?? []) as EnquiryNote[]
  const names = new Map(((staffRes.data ?? []) as { id: string; full_name: string }[]).map((s) => [s.id, s.full_name]))
  const activeTutors = tutors.filter((t) => t.active)
  const stageLabel = STAGES.find((s) => s.value === e.stage)?.label ?? e.stage
  const linkFields = (!e.family_id || !e.student_id) && (
    <LinkFields
      showFamily={!e.family_id} showStudent={!e.student_id}
      card={{ parent_name: e.parent_name ?? '', email: e.email ?? '', phone: e.phone ?? '', first_name: e.student_first_name ?? '', year_level: e.year_level ?? '', school: e.school ?? '', subjects: e.subject ?? '' }}
    />
  )
  const detail = (label: string, v: string | null) => v ? <><dt>{label}</dt><dd>{v}</dd></> : null

  return (
    <>
      <p className="office-muted"><Link href="/office/enquiries">← Enquiries</Link></p>
      <h1>{e.student_first_name || e.parent_name || 'Enquiry'} <span className="office-badge">{stageLabel}</span></h1>

      <dl className="office-dl">
        {detail('Parent', e.parent_name)}
        {detail('Student', e.student_first_name)}
        {detail('Year level', e.year_level)}
        {detail('School', e.school)}
        {detail('Subject / goal', e.subject)}
        {detail('State', e.state)}
        {detail('Email', e.email)}
        {detail('Phone', e.phone)}
        {detail('Message', e.message)}
        {detail('Source', SOURCE[e.source])}
        {detail('Received', formatAdelaide(e.created_at, 'EEE d MMM yyyy, h:mm a'))}
        {detail('Last contact', e.last_contacted_at ? formatAdelaide(e.last_contacted_at, 'EEE d MMM yyyy, h:mm a') : null)}
        {detail('Reason not proceeding', e.not_proceeding_reason)}
      </dl>
      {e.family_id && <p><Link href={`/office/families/${e.family_id}`}>Open family</Link></p>}
      {!e.family_id && families.length > 0 && (
        <details className="office-flow">
          <summary>Sibling of an existing family?</summary>
          <p className="office-muted">Link this card to the family first. Booking a trial or enrolling will then add the student to that family instead of creating a new one.</p>
          <ActionForm action={linkFamily.bind(null, id)} submitLabel="Link to family">
            <label className="office-field">Family
              <select name="family_id" defaultValue="" required>
                <option value="" disabled>Choose a family</option>
                {[...families].sort((a, b) => a.parent_name.localeCompare(b.parent_name)).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.parent_name}{f.students.length ? ` (${f.students.map((s) => s.first_name).join(', ')})` : ''}
                  </option>
                ))}
              </select>
            </label>
          </ActionForm>
        </details>
      )}

      <h2 className="office-h2">Notes</h2>
      <ActionForm action={addNote.bind(null, id)} submitLabel="Add note">
        <label className="office-field">Note (logging a note counts as contact)<textarea name="body" rows={3} required maxLength={2000} /></label>
      </ActionForm>
      <ul className="office-notes">
        {notes.length === 0 && <li className="office-muted">No notes yet.</li>}
        {notes.map((n) => (
          <li key={n.id}>
            <span className="office-muted">{formatAdelaide(n.created_at, 'd MMM yyyy, h:mm a')} · {n.author_id ? names.get(n.author_id) ?? 'Unknown' : 'Unknown'}</span>
            <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{n.body}</p>
          </li>
        ))}
      </ul>

      <h2 className="office-h2">Move this enquiry</h2>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {e.stage !== 'new' && <ActionForm action={setStage.bind(null, id, 'new')} submitLabel="Back to New enquiry" className="office-form-actions">{null}</ActionForm>}
        {e.stage !== 'contacted' && <ActionForm action={setStage.bind(null, id, 'contacted')} submitLabel="Mark contacted" className="office-form-actions">{null}</ActionForm>}
      </div>

      <details className="office-flow" open={flow === 'trial'}>
        <summary>Book a trial lesson</summary>
        <p className="office-muted">Creates a prospective family and student from this card (if not already linked) and a trial lesson on the calendar. Time is Adelaide time.</p>
        <ActionForm action={bookTrial.bind(null, id)} submitLabel="Book trial" keepValues>
          <div className="office-form-grid">
            {linkFields}
            <label>Tutor
              <select name="tutor_id" defaultValue="" required>
                <option value="" disabled>Choose a tutor</option>
                {activeTutors.map((t) => <option key={t.id} value={t.id}>{tutorLabel(t)}</option>)}
              </select>
            </label>
            <label>Starts<input name="starts_at" type="datetime-local" required /></label>
            <label>Duration (minutes)<input name="duration_minutes" type="number" min={15} max={300} defaultValue={60} required /></label>
            <label>Mode
              <select name="mode" defaultValue="online"><option value="online">Online</option><option value="in_person">In person</option></select>
            </label>
            <label>Location<input name="location" /></label>
            <label>Gradefarm link<input name="gradefarm_link" /></label>
          </div>
        </ActionForm>
      </details>

      <details className="office-flow" open={flow === 'enrol'}>
        <summary>Enrol</summary>
        <p className="office-muted">Creates or activates the family and student, marks the card Enrolled, then opens the family page so you can enrol them in a class.</p>
        <ActionForm action={enrol.bind(null, id)} submitLabel="Enrol" keepValues>
          {linkFields && <div className="office-form-grid">{linkFields}</div>}
        </ActionForm>
      </details>

      <details className="office-flow" open={flow === 'reject'}>
        <summary>Not proceeding</summary>
        <p className="office-muted">A linked prospective family is set to inactive. Active families are left as they are.</p>
        <ActionForm action={markNotProceeding.bind(null, id)} submitLabel="Mark not proceeding">
          <label className="office-field">Reason<textarea name="reason" rows={2} required maxLength={500} defaultValue={e.not_proceeding_reason ?? ''} /></label>
        </ActionForm>
      </details>
    </>
  )
}
