import { requireAdmin } from '@/lib/office/auth'
import { listTutors } from '@/lib/office/data/staff'
import { formatCents } from '@/lib/office/format'
import type { StaffInvite } from '@/lib/office/types'
import Link from 'next/link'
import ActionForm from '../ActionForm'
import { cancelInvite, inviteTutor } from './actions'

export default async function TutorsPage() {
  const { supabase } = await requireAdmin()
  const [tutors, { data: invites }] = await Promise.all([
    listTutors(supabase),
    supabase.from('staff_invites').select('*').eq('role', 'tutor').order('invited_at'),
  ])

  return (
    <>
      <h1>Tutors</h1>
      <div className="office-table-wrap">
        <table className="office-table">
          <thead><tr><th>Name</th><th>Colour</th><th>Current rate</th><th>Status</th></tr></thead>
          <tbody>
            {tutors.length === 0 && <tr><td colSpan={4} className="office-muted">No tutors yet. Invite one below.</td></tr>}
            {tutors.map((t) => (
              <tr key={t.id}>
                <td><Link href={`/office/tutors/${t.id}`}>{t.full_name}</Link></td>
                <td><span className="office-swatch" style={{ background: t.colour }} title={t.colour} /></td>
                <td>{t.currentRateCents === null ? <span className="office-muted">No rate set</span> : `${formatCents(t.currentRateCents)}/hr`}</td>
                <td><span className={`office-badge ${t.active ? 'office-badge-ok' : 'office-badge-off'}`}>{t.active ? 'Active' : 'Inactive'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="office-h2">Pending invites</h2>
      {((invites ?? []) as StaffInvite[]).length === 0 ? (
        <p className="office-muted">No pending invites.</p>
      ) : (
        <div className="office-table-wrap">
          <table className="office-table">
            <thead><tr><th>Name</th><th>Email</th><th /></tr></thead>
            <tbody>
              {((invites ?? []) as StaffInvite[]).map((i) => (
                <tr key={i.email}>
                  <td>{i.full_name}</td>
                  <td>{i.email}</td>
                  <td>
                    <form action={cancelInvite.bind(null, i.email)}>
                      <button className="office-btn office-btn-ghost" type="submit">Cancel invite</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="office-h2">Invite a tutor</h2>
      <p className="office-muted">They set up their account at /office/signup: they enter this email address, click the link we email them and choose a password.</p>
      <ActionForm action={inviteTutor} submitLabel="Send invite">
        <div className="office-form-grid">
          <label>Full name<input name="full_name" required /></label>
          <label>Email<input name="email" type="email" required /></label>
        </div>
      </ActionForm>
    </>
  )
}
