import Link from 'next/link'
import { requireAdmin } from '@/lib/office/auth'
import { listClasses, scheduleLabel } from '@/lib/office/data/classes'
import { listTutors, tutorLabel } from '@/lib/office/data/staff'
import ActionForm from '../ActionForm'
import { createOneOffLesson } from '../lessons/actions'

const MODE: Record<string, string> = { online: 'Online', in_person: 'In person' }

export default async function ClassesPage({ searchParams }: { searchParams: Promise<{ archived?: string | string[] }> }) {
  const sp = await searchParams
  const archivedRaw = Array.isArray(sp.archived) ? sp.archived[0] : sp.archived
  const showArchived = archivedRaw === '1'
  const { supabase } = await requireAdmin()
  const [classes, tutors, studentsRes] = await Promise.all([
    listClasses(supabase, { includeArchived: showArchived }),
    listTutors(supabase, { includeAdmins: true }),
    supabase.from('students').select('id, first_name, last_name, families(parent_name)').eq('active', true).order('first_name'),
  ])
  const activeTutors = tutors.filter((t) => t.active)
  type S = { id: string; first_name: string; last_name: string | null; families: { parent_name: string } | null }
  const students = ((studentsRes.data ?? []) as unknown as S[]).map((s) => ({
    id: s.id,
    label: `${[s.first_name, s.last_name].filter(Boolean).join(' ')}${s.families ? ` (${s.families.parent_name})` : ''}`,
  }))

  return (
    <>
      <h1>Classes</h1>
      <div className="office-filter">
        <Link className="office-btn" href="/office/classes/new">New class</Link>
        <Link className="office-btn office-btn-ghost" href={showArchived ? '/office/classes' : '/office/classes?archived=1'}>
          {showArchived ? 'Hide archived' : 'Show archived'}
        </Link>
      </div>
      <div className="office-table-wrap">
        <table className="office-table">
          <thead><tr><th>Class</th><th>Tutor</th><th>Schedule</th><th>Mode</th><th>Enrolled</th></tr></thead>
          <tbody>
            {classes.length === 0 && <tr><td colSpan={5} className="office-muted">No classes yet.</td></tr>}
            {classes.map((c) => (
              <tr key={c.id}>
                <td><Link href={`/office/classes/${c.id}`}>{c.name}</Link> {c.archived && <span className="office-badge office-badge-off">Archived</span>}</td>
                <td>{c.tutor_name ?? <span className="office-muted">—</span>}</td>
                <td>{scheduleLabel(c)}</td>
                <td>{c.mode ? MODE[c.mode] : <span className="office-muted">—</span>}</td>
                <td>{c.enrolled}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="office-h2">One-off lesson</h2>
      <p className="office-muted">A single lesson outside any class, such as a trial. Time is Adelaide time.</p>
      <ActionForm action={createOneOffLesson} submitLabel="Create lesson">
        <div className="office-form-grid">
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
          <label className="office-wide">Students (hold Ctrl or Cmd to pick several)
            <select name="student_ids" multiple size={6}>
              {students.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
          <label className="office-check"><input name="is_trial" type="checkbox" /> Trial lesson</label>
        </div>
      </ActionForm>
    </>
  )
}
