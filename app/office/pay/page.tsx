import Link from 'next/link'
import { requireStaff } from '@/lib/office/auth'
import { all, loadMoneyInput, loadTutorPayInput } from '@/lib/office/data/money'
import { formatAdelaide, formatCents } from '@/lib/office/format'
import { tutorPay } from '@/lib/office/money'
import { adelaideDate, pickDateRange } from '@/lib/office/time'
import type { Class, Staff } from '@/lib/office/types'

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export default async function PayPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { supabase, staff } = await requireStaff()
  const sp = await searchParams
  const today = adelaideDate(new Date().toISOString())
  const { from, to, reversed } = pickDateRange(one(sp.from), one(sp.to), { from: `${today.slice(0, 7)}-01`, to: today })
  const isAdmin = staff.role === 'admin'

  let data
  try {
    let tutors: Pick<Staff, 'id' | 'full_name' | 'active' | 'role'>[] = []
    let tutorId = staff.id
    if (isAdmin) {
      // Active admins who teach are paid like tutors (R30), so they are in the picker too.
      const { data: rows, error } = await supabase.from('staff').select('id, full_name, active, role')
        .or('role.eq.tutor,and(role.eq.admin,active.eq.true)').order('full_name')
      if (error) throw error
      tutors = (rows ?? []) as typeof tutors
      const wanted = one(sp.tutor)
      tutorId = tutors.find((t) => t.id === wanted)?.id ?? tutors.find((t) => t.active)?.id ?? tutors[0]?.id ?? ''
    }
    const input = !isAdmin ? await loadTutorPayInput(supabase, tutorId, from, to, today) : tutorId ? await loadMoneyInput(supabase, today) : null
    const classes = await all<Pick<Class, 'id' | 'name'>>(supabase, 'classes', 'id, name', ['id'])
    data = { tutors, tutorId, input, classes }
  } catch (e) {
    console.error('office pay load failed', e)
    return (
      <section>
        <h1>{isAdmin ? 'Tutor pay' : 'My pay'}</h1>
        <p className="office-alert" role="alert">Pay could not be loaded, so no numbers are shown. Refresh to try again.</p>
      </section>
    )
  }

  const { tutors, tutorId, input, classes } = data
  const className = new Map(classes.map((c) => [c.id, c.name]))
  const pay = input ? tutorPay(input, tutorId, from, to) : { lessons: [], hours: 0, payCents: 0 }
  const lessonById = new Map((input?.lessons ?? []).map((l) => [l.id, l]))

  return (
    <section>
      <h1>{isAdmin ? 'Tutor pay' : 'My pay'}</h1>
      {reversed && <p className="office-alert" role="alert">The from date was after the to date, so the default period is shown.</p>}
      <form method="get" className="office-form">
        <div className="office-form-grid">
          {isAdmin && (
            <label>Tutor
              <select name="tutor" defaultValue={tutorId}>
                {tutors.map((t) => <option key={t.id} value={t.id}>{t.full_name}{t.role === 'admin' ? ' (admin)' : ''}{t.active ? '' : ' (inactive)'}</option>)}
              </select>
            </label>
          )}
          <label>From<input type="date" name="from" defaultValue={from} required /></label>
          <label>To<input type="date" name="to" defaultValue={to} required /></label>
        </div>
        <div className="office-form-actions"><button type="submit" className="office-btn">Update</button></div>
      </form>

      <h2 className="office-h2">Total</h2>
      <p><strong>{pay.hours.toFixed(2)} hours</strong> · <strong>{formatCents(pay.payCents)}</strong></p>
      <p className="office-muted">Before any employer on-costs. Only lessons marked &apos;pay tutor&apos; are counted.</p>

      {pay.lessons.length === 0 ? <p className="office-muted">No paid lessons in this period.</p> : (
        <div className="office-table-wrap">
          <table className="office-table">
            <thead><tr><th>Date</th><th>Class</th><th>Hours</th><th>Pay</th></tr></thead>
            <tbody>
              {pay.lessons.map((l) => {
                const lesson = lessonById.get(l.lessonId)
                return (
                  <tr key={l.lessonId}>
                    <td><Link href={`/office/lessons/${l.lessonId}`}>{formatAdelaide(l.startsAt, 'EEE d MMM, h:mmaaa')}</Link></td>
                    <td>{lesson?.class_id ? (className.get(lesson.class_id) ?? 'Class') : 'One-off'}</td>
                    <td>{l.hours.toFixed(2)}</td>
                    <td>{formatCents(l.payCents)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
