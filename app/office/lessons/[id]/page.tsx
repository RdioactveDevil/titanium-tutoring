import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireStaff } from '@/lib/office/auth'
import { lessonRoster } from '@/lib/office/data/lessons'
import { formatAdelaide } from '@/lib/office/format'
import type { ClassKind, Lesson } from '@/lib/office/types'
import ActionForm from '../../ActionForm'
import RecordForm from '../RecordForm'
import { overrideFlags } from '../actions'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const LOCAL = "yyyy-MM-dd'T'HH:mm"
const MODE: Record<string, string> = { online: 'Online', in_person: 'In person' }
const BY: Record<string, string> = { family: 'the family', tutor: 'the tutor', tt: 'Titanium Tutoring' }

// Never selects pay_tutor / flags_overridden here: those are admin-only and fetched separately below.
const COLUMNS = 'id, class_id, tutor_id, starts_at, duration_minutes, mode, location, gradefarm_link, is_trial, status, cancelled_by, notice_at, recorded_at, classes(name, kind)'

type Row = Pick<Lesson, 'id' | 'class_id' | 'tutor_id' | 'starts_at' | 'duration_minutes' | 'mode' | 'location' | 'gradefarm_link' | 'is_trial' | 'status' | 'cancelled_by' | 'notice_at' | 'recorded_at'> & {
  classes: { name: string; kind: ClassKind | null } | null
}

function isHttp(url: string): boolean {
  try {
    const u = new URL(url)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const { supabase, staff } = await requireStaff()
  const isAdmin = staff.role === 'admin'

  // RLS hides other tutors' lessons from tutors, so a miss is a 404.
  const { data } = await supabase.from('lessons').select(COLUMNS).eq('id', id).maybeSingle()
  if (!data) notFound()
  const lesson = data as unknown as Row

  const [roster, tutorRes] = await Promise.all([
    lessonRoster(supabase, [id]),
    supabase.from('staff').select('full_name').eq('id', lesson.tutor_id).maybeSingle(),
  ])
  const tutorName = (tutorRes.data as { full_name: string } | null)?.full_name ?? 'Unknown'

  // Admin-only money data, fetched only for admins on the server.
  let adminFlags: { payTutor: boolean | null; overridden: boolean; charge: Map<string, boolean | null> } | null = null
  let flagsFailed = false
  if (isAdmin) {
    const [l, ls] = await Promise.all([
      supabase.from('lessons').select('pay_tutor, flags_overridden').eq('id', id).maybeSingle(),
      supabase.from('lesson_students').select('student_id, charge').eq('lesson_id', id),
    ])
    if (l.error || ls.error) {
      console.error('lesson flags load failed', l.error?.code ?? ls.error?.code)
      flagsFailed = true
    }
    const rows = (ls.data ?? []) as { student_id: string; charge: boolean | null }[]
    if (!flagsFailed) adminFlags = {
      payTutor: (l.data as { pay_tutor: boolean | null } | null)?.pay_tutor ?? null,
      overridden: !!(l.data as { flags_overridden: boolean } | null)?.flags_overridden,
      charge: new Map(rows.map((r) => [r.student_id, r.charge])),
    }
  }

  const nowIso = new Date().toISOString()
  const fullName = (r: (typeof roster)[number]) => [r.first_name, r.last_name].filter(Boolean).join(' ')
  const allowFamily = lesson.classes?.kind !== 'group' // one-offs count as one-to-one
  const status = lesson.status
  const defaultStatus = status === 'cancelled' ? 'cancelled' : 'happened'
  const yn = (v: boolean | null | undefined) => (v === null || v === undefined ? '—' : v ? 'Yes' : 'No')

  return (
    <>
      <p><Link href="/office/calendar">← Calendar</Link></p>
      <h1>{lesson.classes?.name ?? (lesson.is_trial ? 'Trial lesson' : 'One-off lesson')}</h1>
      <dl className="office-lesson-meta">
        <dt>When</dt>
        <dd>{formatAdelaide(lesson.starts_at, 'EEEE d MMMM yyyy, h:mmaaa')} ({lesson.duration_minutes} min, Adelaide time)</dd>
        <dt>Class</dt><dd>{lesson.classes?.name ?? 'One-off'}</dd>
        <dt>Tutor</dt><dd>{tutorName}</dd>
        <dt>Mode</dt><dd>{lesson.mode ? MODE[lesson.mode] ?? lesson.mode : '—'}</dd>
        {lesson.location && <><dt>Location</dt><dd>{lesson.location}</dd></>}
        {lesson.gradefarm_link && (
          <>
            <dt>GradeFarm</dt>
            <dd>
              {isHttp(lesson.gradefarm_link)
                ? <a href={lesson.gradefarm_link} target="_blank" rel="noopener noreferrer">Open GradeFarm</a>
                : lesson.gradefarm_link}
            </dd>
          </>
        )}
        <dt>Status</dt>
        <dd>
          {status === 'scheduled' && 'Not recorded yet'}
          {status === 'happened' && 'Happened'}
          {status === 'cancelled' && `Cancelled by ${lesson.cancelled_by ? BY[lesson.cancelled_by] : 'unknown'}`}
        </dd>
      </dl>

      <h2 className="office-h2">Students</h2>
      {roster.length === 0 ? <p className="office-muted">No students on this lesson.</p> : (
        <div className="office-table-wrap">
          <table className="office-table">
            <thead>
              <tr>
                <th>Student</th><th>Parent phone</th><th>Attendance</th>
                {adminFlags && <th>Charged</th>}
              </tr>
            </thead>
            <tbody>
              {roster.map((r) => (
                <tr key={r.student_id}>
                  <td>{fullName(r)}{r.year_level && <span className="office-muted"> · {r.year_level}</span>}</td>
                  <td>{r.parent_phone ? <a href={`tel:${r.parent_phone.replace(/[^\d+]/g, '')}`}>{r.parent_phone}</a> : <span className="office-muted">—</span>}</td>
                  <td>{r.attendance === 'absent' ? 'Absent' : r.attendance === 'present' ? 'Present' : '—'}</td>
                  {adminFlags && <td>{yn(adminFlags.charge.get(r.student_id))}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {flagsFailed && <p className="office-alert" role="alert">Could not load the charge and pay flags. Reload the page before changing them.</p>}
      {adminFlags && (
        <p>Pay tutor: <strong>{yn(adminFlags.payTutor)}</strong>{adminFlags.overridden && <> <span className="office-badge">Overridden</span></>}</p>
      )}
      {adminFlags && !lesson.class_id && !lesson.is_trial && roster.length > 0 && (
        <p className="office-muted">One-off lessons have no price — add a charge on the family page if needed.</p>
      )}

      <h2 className="office-h2">{status === 'scheduled' ? 'Record this lesson' : 'Correct the record'}</h2>
      <RecordForm
        lessonId={id}
        allowFamily={allowFamily}
        recorded={status !== 'scheduled'}
        started={new Date(lesson.starts_at).getTime() <= new Date(nowIso).getTime()}
        defaultStatus={defaultStatus}
        defaultCancelledBy={lesson.cancelled_by ?? (allowFamily ? 'family' : 'tutor')}
        defaultNoticeLocal={lesson.notice_at ? formatAdelaide(lesson.notice_at, LOCAL) : ''}
        nowLocal={formatAdelaide(nowIso, LOCAL)}
        students={roster.map((r) => ({
          id: r.student_id,
          name: fullName(r),
          absent: r.attendance === 'absent',
          noticeLocal: r.notice_at ? formatAdelaide(r.notice_at, LOCAL) : '',
        }))}
      />

      {adminFlags && status !== 'scheduled' && (
        <>
          <h2 className="office-h2">Override charges</h2>
          <p className="office-muted">Replaces the computed flags. Re-recording will not change them afterwards.</p>
          <ActionForm action={overrideFlags.bind(null, id)} submitLabel="Override">
            <div className="office-form-grid">
              <label className="office-check"><input name="pay_tutor" type="checkbox" defaultChecked={!!adminFlags.payTutor} /> Pay tutor</label>
              {roster.map((r) => (
                <label key={r.student_id} className="office-check">
                  <input name={`charge_${r.student_id}`} type="checkbox" defaultChecked={!!adminFlags.charge.get(r.student_id)} /> Charge {fullName(r)}
                </label>
              ))}
            </div>
          </ActionForm>
        </>
      )}
    </>
  )
}
