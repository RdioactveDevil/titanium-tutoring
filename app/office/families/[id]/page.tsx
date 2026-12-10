import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/office/auth'
import { getFamily } from '@/lib/office/data/families'
import { formatCents } from '@/lib/office/format'
import ActionForm from '../../ActionForm'
import { addOpeningBalance, addStudent, setFamilyStatus, updateFamily, updateStudent } from '../actions'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PRICING: Record<string, string> = { per_lesson: 'Per lesson', per_term: 'Per term', hour_pack: 'Hour pack' }
const KIND: Record<string, string> = { opening_balance: 'Opening balance', charge: 'Charge', credit: 'Credit' }

export default async function FamilyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const { supabase } = await requireAdmin()
  const detail = await getFamily(supabase, id)
  if (!detail) notFound()
  const { family: f, students, enquiry, adjustments } = detail
  const hasOpening = adjustments.some((a) => a.kind === 'opening_balance')

  return (
    <>
      <p className="office-muted"><Link href="/office/families">← All families</Link></p>
      <h1>{f.parent_name} <span className={`office-badge ${f.status === 'active' ? 'office-badge-ok' : f.status === 'inactive' ? 'office-badge-off' : ''}`}>{f.status}</span></h1>

      <h2 className="office-h2">Details</h2>
      <ActionForm action={updateFamily.bind(null, id)} submitLabel="Save details">
        <div className="office-form-grid">
          <label>Parent name<input name="parent_name" defaultValue={f.parent_name} required /></label>
          <label>Email<input name="email" type="email" defaultValue={f.email ?? ''} /></label>
          <label>Phone<input name="phone" defaultValue={f.phone ?? ''} /></label>
          <label className="office-wide">Other contacts<textarea name="other_contacts" rows={2} defaultValue={f.other_contacts ?? ''} /></label>
          <label className="office-wide">Notes<textarea name="notes" rows={3} defaultValue={f.notes ?? ''} /></label>
        </div>
      </ActionForm>
      <h3 className="office-muted" style={{ margin: '16px 0 8px' }}>Status</h3>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {(['prospective', 'active', 'inactive'] as const).filter((s) => s !== f.status).map((s) => (
          <ActionForm key={s} action={setFamilyStatus.bind(null, id, s)} submitLabel={`Mark ${s}`} className="office-form-actions">{null}</ActionForm>
        ))}
      </div>

      {enquiry && (
        <>
          <h2 className="office-h2">Enquiry</h2>
          <p><Link href={`/office/enquiries/${enquiry.id}`}>Enquiry from {enquiry.parent_name ?? 'unknown'}</Link> <span className="office-badge">{enquiry.stage}</span></p>
        </>
      )}

      <h2 className="office-h2">Students</h2>
      {students.length === 0 && <p className="office-muted">No students yet.</p>}
      {students.map((s) => (
        <div className="office-subcard" key={s.id}>
          <h3>{[s.first_name, s.last_name].filter(Boolean).join(' ')} {!s.active && <span className="office-badge office-badge-off">Inactive</span>}</h3>
          <ActionForm action={updateStudent.bind(null, s.id)} submitLabel="Save student">
            <div className="office-form-grid">
              <label>First name<input name="first_name" defaultValue={s.first_name} required /></label>
              <label>Last name<input name="last_name" defaultValue={s.last_name ?? ''} /></label>
              <label>Year level<input name="year_level" defaultValue={s.year_level ?? ''} /></label>
              <label>School<input name="school" defaultValue={s.school ?? ''} /></label>
              <label>Subjects<input name="subjects" defaultValue={s.subjects ?? ''} /></label>
              <label className="office-check"><input name="active" type="checkbox" defaultChecked={s.active} /> Active</label>
            </div>
          </ActionForm>
          <div className="office-table-wrap" style={{ marginTop: 12 }}>
            <table className="office-table">
              <thead><tr><th>Class</th><th>Pricing</th><th>Starts</th><th>Ends</th></tr></thead>
              <tbody>
                {s.enrolments.length === 0 && <tr><td colSpan={4} className="office-muted">Not enrolled in any class.</td></tr>}
                {s.enrolments.map((e) => (
                  <tr key={e.id}>
                    <td>{e.class_name ?? <span className="office-muted">Unknown class</span>}</td>
                    <td>
                      {e.pricing ? PRICING[e.pricing] : '—'}
                      {e.pricing === 'per_lesson' && e.rate_cents !== null && ` (${formatCents(e.rate_cents)})`}
                      {e.pricing === 'per_term' && e.term_fee_cents !== null && ` (${formatCents(e.term_fee_cents)})`}
                    </td>
                    <td>{e.starts_on}</td>
                    <td>{e.ends_on ?? <span className="office-muted">Ongoing</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      <h3 className="office-h2">Add a student</h3>
      <ActionForm action={addStudent.bind(null, id)} submitLabel="Add student">
        <div className="office-form-grid">
          <label>First name<input name="first_name" required /></label>
          <label>Last name<input name="last_name" /></label>
          <label>Year level<input name="year_level" /></label>
          <label>School<input name="school" /></label>
          <label>Subjects<input name="subjects" /></label>
        </div>
      </ActionForm>

      <h2 className="office-h2">Money</h2>
      <p className="office-muted">Balance, payments and charges arrive in a later update.</p>
      <div className="office-table-wrap" style={{ marginTop: 12 }}>
        <table className="office-table">
          <thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Note</th></tr></thead>
          <tbody>
            {adjustments.length === 0 && <tr><td colSpan={4} className="office-muted">No adjustments yet.</td></tr>}
            {adjustments.map((a) => (
              <tr key={a.id}><td>{a.on_date}</td><td>{KIND[a.kind]}</td><td>{formatCents(a.amount_cents)}</td><td>{a.note ?? ''}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="office-h2">Opening balance</h3>
      <p className="office-muted">{hasOpening ? 'This family already has an opening balance; add a charge or credit instead.' : 'Amount owed at go-live, in dollars. Use a negative amount if the family is in credit. Can only be set once.'}</p>
      <ActionForm action={addOpeningBalance.bind(null, id)} submitLabel="Add opening balance">
        <div className="office-form-grid">
          <label>Amount ($)<input name="amount" inputMode="decimal" placeholder="150.00" required /></label>
          <label>Note<input name="note" /></label>
        </div>
      </ActionForm>
    </>
  )
}
