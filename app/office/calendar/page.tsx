import Link from 'next/link'
import { requireStaff } from '@/lib/office/auth'
import { lessonRoster, listLessons } from '@/lib/office/data/lessons'
import { listTutors, tutorLabel } from '@/lib/office/data/staff'
import { formatAdelaide } from '@/lib/office/format'
import { addDays, adelaideDate, weekRange } from '@/lib/office/time'
import type { Mode } from '@/lib/office/types'
import WeekGrid from './WeekGrid'

const YMD = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
type SP = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

function validYmd(s: string): boolean {
  if (!YMD.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, staff } = await requireStaff()
  const isAdmin = staff.role === 'admin'
  const today = adelaideDate(new Date().toISOString())
  const anchor = validYmd(one(sp.week)) ? one(sp.week) : today
  const view = one(sp.view) === 'day' ? 'day' : 'week'
  const tutorId = isAdmin && UUID.test(one(sp.tutor)) ? one(sp.tutor) : undefined
  const studentId = isAdmin && UUID.test(one(sp.student)) ? one(sp.student) : undefined
  const modeRaw = one(sp.mode)
  const mode: Mode | undefined = isAdmin && (modeRaw === 'online' || modeRaw === 'in_person') ? modeRaw : undefined

  const week = weekRange(anchor)
  const days = view === 'day' ? [anchor] : week.days
  const from = days[0]
  const to = days[days.length - 1]

  // Insert-only and clamped server side; materialises weekly lessons up to the last day shown.
  await supabase.rpc('ensure_lessons_through', { p_until: to })

  const [lessons, tutors, studentsRes] = await Promise.all([
    listLessons(supabase, { from, to, tutorId, studentId, mode, viewer: { id: staff.id, role: staff.role } }),
    isAdmin ? listTutors(supabase, { includeAdmins: true }) : Promise.resolve([]),
    isAdmin
      ? supabase.from('students').select('id, first_name, last_name').eq('active', true).order('first_name')
      : Promise.resolve({ data: [] as { id: string; first_name: string; last_name: string | null }[] }),
  ])
  const roster = await lessonRoster(supabase, lessons.map((l) => l.id))
  const names: Record<string, string[]> = {}
  for (const r of roster) (names[r.lesson_id] ??= []).push(r.first_name)

  const colours: Record<string, string> = isAdmin ? Object.fromEntries(tutors.map((t) => [t.id, t.colour])) : { [staff.id]: staff.colour }

  const qs = (over: Record<string, string>) => {
    const p = new URLSearchParams()
    const base: Record<string, string> = { week: anchor, view, tutor: tutorId ?? '', student: studentId ?? '', mode: mode ?? '', ...over }
    for (const [k, v] of Object.entries(base)) if (v && !(k === 'view' && v === 'week')) p.set(k, v)
    return `/office/calendar?${p.toString()}`
  }
  const step = view === 'day' ? 1 : 7
  const heading = view === 'day'
    ? formatAdelaide(`${anchor}T12:00:00+09:30`, 'EEEE d MMMM yyyy')
    : `${formatAdelaide(`${from}T12:00:00+09:30`, 'd MMM')} – ${formatAdelaide(`${to}T12:00:00+09:30`, 'd MMM yyyy')}`

  return (
    <>
      <h1>Calendar</h1>
      <div className="office-cal-nav">
        <Link className="office-btn office-btn-ghost" href={qs({ week: addDays(anchor, -step) })}>← Prev</Link>
        <Link className="office-btn office-btn-ghost" href={qs({ week: today })}>Today</Link>
        <Link className="office-btn office-btn-ghost" href={qs({ week: addDays(anchor, step) })}>Next →</Link>
        <strong className="office-cal-range">{heading}</strong>
        <Link className="office-btn office-btn-ghost" href={qs({ view: view === 'day' ? 'week' : 'day' })}>{view === 'day' ? 'Week view' : 'Day view'}</Link>
      </div>

      {isAdmin && (
        <form className="office-filter" method="get" action="/office/calendar">
          <input type="hidden" name="week" value={anchor} />
          {view === 'day' && <input type="hidden" name="view" value="day" />}
          <label>Tutor
            <select name="tutor" defaultValue={tutorId ?? ''}>
              <option value="">All tutors</option>
              {tutors.map((t) => <option key={t.id} value={t.id}>{tutorLabel(t)}</option>)}
            </select>
          </label>
          <label>Student
            <select name="student" defaultValue={studentId ?? ''}>
              <option value="">All students</option>
              {(studentsRes.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>{[s.first_name, s.last_name].filter(Boolean).join(' ')}</option>
              ))}
            </select>
          </label>
          <label>Mode
            <select name="mode" defaultValue={mode ?? ''}>
              <option value="">Any mode</option>
              <option value="online">Online</option>
              <option value="in_person">In person</option>
            </select>
          </label>
          <button className="office-btn" type="submit">Filter</button>
          {(tutorId || studentId || mode) && <Link className="office-btn office-btn-ghost" href={qs({ tutor: '', student: '', mode: '' })}>Clear</Link>}
        </form>
      )}

      {isAdmin && tutors.length > 0 && (
        <p className="office-cal-key">
          {tutors.map((t) => <span key={t.id}><i style={{ background: t.colour }} /> {t.full_name}</span>)}
        </p>
      )}

      <WeekGrid days={days} lessons={lessons} names={names} colours={colours} today={today} />
    </>
  )
}
