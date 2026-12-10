import { requireAdmin } from '@/lib/office/auth'
import { currentRate } from '@/lib/office/data/staff'
import { formatCents } from '@/lib/office/format'
import type { Staff, TutorRate } from '@/lib/office/types'
import { adelaideDate } from '@/lib/office/time'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ActionForm from '../../ActionForm'
import { addRate, setTutorActive, updateTutor } from '../actions'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function TutorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const { supabase } = await requireAdmin()
  const { data: tutor } = await supabase.from('staff').select('*').eq('id', id).eq('role', 'tutor').maybeSingle()
  if (!tutor) notFound()
  const t = tutor as Staff
  const { data } = await supabase.from('tutor_rates').select('*').eq('tutor_id', id).order('effective_from', { ascending: false })
  const rates = (data ?? []) as TutorRate[]
  const today = adelaideDate(new Date().toISOString())
  const current = currentRate(rates, today)
  const currentFrom = current === null ? null : rates.find((r) => r.effective_from <= today)?.effective_from

  return (
    <>
      <p className="office-muted"><Link href="/office/tutors">← All tutors</Link></p>
      <h1>{t.full_name} {!t.active && <span className="office-badge office-badge-off">Inactive</span>}</h1>

      <h2 className="office-h2">Details</h2>
      <ActionForm action={updateTutor.bind(null, id)} submitLabel="Save details">
        <div className="office-form-grid">
          <label>Full name<input name="full_name" defaultValue={t.full_name} required /></label>
          <label>Email<input name="email" type="email" defaultValue={t.email} required /></label>
          <label>Phone<input name="phone" defaultValue={t.phone ?? ''} /></label>
          <label>Calendar colour<input name="colour" type="color" defaultValue={t.colour} /></label>
          <label>On-costs %<input name="on_costs_pct" type="number" min={0} max={100} step="0.01" defaultValue={t.on_costs_pct} required /></label>
        </div>
      </ActionForm>

      <h2 className="office-h2">Pay rate</h2>
      <p className="office-muted">Current rate: {current === null ? 'none set' : `${formatCents(current)}/hr`}</p>
      <div className="office-table-wrap">
        <table className="office-table">
          <thead><tr><th>Effective from</th><th>Hourly rate</th><th /></tr></thead>
          <tbody>
            {rates.length === 0 && <tr><td colSpan={3} className="office-muted">No rates yet.</td></tr>}
            {rates.map((r) => (
              <tr key={r.id}>
                <td>{r.effective_from}</td>
                <td>{formatCents(r.hourly_cents)}</td>
                <td>{r.effective_from === currentFrom && <span className="office-badge office-badge-ok">Current</span>}{r.effective_from > today && <span className="office-badge">Upcoming</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ActionForm action={addRate.bind(null, id)} submitLabel="Add rate">
        <div className="office-form-grid">
          <label>Hourly rate ($)<input name="hourly" inputMode="decimal" placeholder="45.00" required /></label>
          <label>Effective from<input name="effective_from" type="date" defaultValue={today} required /></label>
        </div>
      </ActionForm>

      <h2 className="office-h2">Access</h2>
      <p className="office-muted">{t.active ? 'Deactivating locks this tutor out. Their history is kept.' : 'This tutor is locked out. Reactivate to restore access.'}</p>
      <form action={setTutorActive.bind(null, id, !t.active)}>
        <button className={`office-btn ${t.active ? 'office-btn-danger' : ''}`} type="submit">{t.active ? 'Deactivate tutor' : 'Reactivate tutor'}</button>
      </form>
    </>
  )
}
