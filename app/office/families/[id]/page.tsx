import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/office/auth'
import { listClasses } from '@/lib/office/data/classes'
import { getFamily } from '@/lib/office/data/families'
import { formatCents } from '@/lib/office/format'
import { loadLowHoursThreshold, loadMoneyInput } from '@/lib/office/data/money'
import { familyLedger, hoursLeft } from '@/lib/office/money'
import { adelaideDate } from '@/lib/office/time'
import ActionForm from '../../ActionForm'
import ConfirmDelete from '../../ConfirmDelete'
import EnrolForm from '../../classes/EnrolForm'
import MoneyPanel, { type MoneyPack, type MoneyStudent } from './MoneyPanel'
import { addStudent, setFamilyStatus, updateFamily, updateStudent } from '../actions'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PRICING: Record<string, string> = { per_lesson: 'Per lesson', per_term: 'Per term', hour_pack: 'Hour pack' }

export default async function FamilyPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ enrol?: string | string[] }> }) {
  const { id } = await params
  const sp = await searchParams
  const enrolRaw = Array.isArray(sp.enrol) ? sp.enrol[0] : sp.enrol
  if (!UUID.test(id)) notFound()
  const { supabase } = await requireAdmin()
  const detail = await getFamily(supabase, id)
  if (!detail) notFound()
  const { family: f, students, enquiry, adjustments } = detail
  const enrolStudent = students.find((s) => s.id === enrolRaw)?.id ?? ''
  const classes = (await listClasses(supabase)).map((c) => ({ id: c.id, name: c.name }))
  const studentOptions = students.filter((s) => s.active).map((s) => ({ id: s.id, label: [s.first_name, s.last_name].filter(Boolean).join(' ') }))
  const today = adelaideDate(new Date().toISOString())
  let money: { ledger: ReturnType<typeof familyLedger>; students: MoneyStudent[]; packs: MoneyPack[]; lowHours: number } | null = null
  try {
    const [input, lowHours] = await Promise.all([loadMoneyInput(supabase, today), loadLowHoursThreshold(supabase)])
    const hours = hoursLeft(input)
    const packStudents = new Set(input.hourPacks.map((p) => p.student_id))
    const ours = new Set(students.map((s) => s.id))
    money = {
      ledger: familyLedger(input, id),
      lowHours,
      packs: input.hourPacks
        .filter((p) => ours.has(p.student_id))
        .sort((a, b) => (a.sold_on < b.sold_on ? 1 : a.sold_on > b.sold_on ? -1 : 0))
        .map((p) => ({ id: p.id, studentId: p.student_id, soldOn: p.sold_on, hours: p.hours, priceCents: p.price_cents, carryOver: p.is_carry_over, note: p.note })),
      students: students.map((s) => ({
        id: s.id,
        name: [s.first_name, s.last_name].filter(Boolean).join(' '),
        active: s.active,
        hoursLeft: hours.get(s.id) ?? 0,
        showHours: packStudents.has(s.id) || s.enrolments.some((e) => e.pricing === 'hour_pack'),
      })),
    }
  } catch (e) {
    console.error('family money load failed', e)
  }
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
        {(['prospective', 'active', 'inactive'] as const).filter((s) => s !== f.status).map((s) => s === 'inactive' ? (
          <ConfirmDelete key={s} action={setFamilyStatus.bind(null, id, s)} label="Mark inactive" confirmLabel="Mark inactive and end enrolments" note="Ends all this family's current enrolments today, so no more lessons or term fees are charged." />
        ) : (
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
            {s.active && <p className="office-muted">Unticking Active and saving ends this student&apos;s current enrolments today.</p>}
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

      <h2 className="office-h2">Enrol in a class</h2>
      {studentOptions.length === 0 ? <p className="office-muted">Add an active student first.</p> : classes.length === 0 ? <p className="office-muted">No classes yet. Create one under Classes.</p> : (
        <EnrolForm key={enrolStudent} classes={classes} students={studentOptions} today={today} defaultStudentId={enrolStudent} />
      )}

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

      {money ? (
        <MoneyPanel familyId={id} ledger={money.ledger} students={money.students} packs={money.packs} lowHours={money.lowHours} hasOpening={hasOpening} today={today} />
      ) : (
        <>
          <h2 className="office-h2">Money</h2>
          <p className="office-alert" role="alert">Could not load the money figures. Please reload; nothing is shown rather than a wrong balance.</p>
        </>
      )}
    </>
  )
}
