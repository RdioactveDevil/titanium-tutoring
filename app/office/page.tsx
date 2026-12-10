import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { requireStaff } from '@/lib/office/auth'
import { needsAttention } from '@/lib/office/attention'
import { all, loadMoneyInput } from '@/lib/office/data/money'
import { daysBetweenYmd } from '@/lib/office/enquiry'
import { formatAdelaide, formatCents } from '@/lib/office/format'
import { cashByMonth } from '@/lib/office/money'
import { adelaideDate } from '@/lib/office/time'
import type { Class, Enquiry, Expense, Family, Settings, Student } from '@/lib/office/types'

const CAP = 20

function Section({ title, empty, items }: { title: string; empty: string; items: { key: string; node: ReactNode }[] }) {
  return (
    <>
      <h2 className="office-h2">{title}</h2>
      {items.length === 0 ? (
        <p className="office-muted">{empty}</p>
      ) : (
        <ul className="office-list">
          {items.slice(0, CAP).map((i) => <li key={i.key}>{i.node}</li>)}
          {items.length > CAP && <li>and {items.length - CAP} more</li>}
        </ul>
      )}
    </>
  )
}

export default async function OfficeHome() {
  const { supabase, staff } = await requireStaff()
  if (staff.role !== 'admin') redirect('/office/calendar')

  let data
  try {
    const now = new Date().toISOString()
    const today = adelaideDate(now)
    const [input, settingsRes, enquiries, classes, families, students, expenses] = await Promise.all([
      loadMoneyInput(supabase, today),
      supabase.from('settings').select('id, notice_hours, low_hours_threshold, stale_enquiry_days, gst_registered, created_at').eq('id', 1).single(),
      all<Enquiry>(supabase, 'enquiries', 'id, parent_name, student_first_name, stage, last_contacted_at, created_at', ['id']),
      all<Pick<Class, 'id' | 'name'>>(supabase, 'classes', 'id, name', ['id']),
      all<Pick<Family, 'id' | 'parent_name'>>(supabase, 'families', 'id, parent_name', ['id']),
      all<Pick<Student, 'id' | 'first_name' | 'last_name' | 'active'>>(supabase, 'students', 'id, first_name, last_name, active', ['id']),
      all<Expense>(supabase, 'expenses', 'id, spent_on, amount_cents', ['id']),
    ])
    if (settingsRes.error) throw settingsRes.error
    const settings = settingsRes.data as Settings
    const attention = needsAttention({ ...input, settings, enquiries, now, inactiveStudentIds: students.filter((s) => !s.active).map((s) => s.id) })
    const month = today.slice(0, 7)
    const cash = cashByMonth(input.payments, expenses, `${month}-01`, today)[0] ?? { inCents: 0, outCents: 0, netCents: 0 }
    data = { today, input, attention, cash, enquiries, classes, families, students }
  } catch (e) {
    console.error('office dashboard load failed', e)
    return (
      <section>
        <h1>Dashboard</h1>
        <p className="office-alert" role="alert">The dashboard could not be loaded, so no numbers are shown. Refresh to try again.</p>
      </section>
    )
  }

  const { today, input, attention, cash, enquiries, classes, families, students } = data
  const className = new Map(classes.map((c) => [c.id, c.name]))
  const familyName = new Map(families.map((f) => [f.id, f.parent_name]))
  const studentName = new Map(students.map((s) => [s.id, [s.first_name, s.last_name].filter(Boolean).join(' ')]))
  const familyOf = new Map(input.students.map((s) => [s.id, s.family_id]))
  const studentLink = (id: string, text: ReactNode) => <Link href={`/office/families/${familyOf.get(id) ?? ''}`}>{text}</Link>
  const enquiryById = new Map(enquiries.map((e) => [e.id, e]))
  const lessonById = new Map(input.lessons.map((l) => [l.id, l]))
  const hoursText = (h: number) => `${h.toFixed(2).replace(/\.?0+$/, '')} h`

  return (
    <section>
      <h1>Dashboard</h1>
      <h2 className="office-h2">This month</h2>
      <div className="office-table-wrap">
        <table className="office-table">
          <thead><tr><th>Money in</th><th>Money out</th><th>Net</th></tr></thead>
          <tbody><tr><td>{formatCents(cash.inCents)}</td><td>{formatCents(cash.outCents)}</td><td>{formatCents(cash.netCents)}</td></tr></tbody>
        </table>
      </div>
      <p><Link href="/office/money">Money overview</Link></p>

      <Section
        title="Lessons to record"
        empty="Every past lesson has been recorded."
        items={attention.unrecordedLessons.map((id) => {
          const l = lessonById.get(id)!
          return {
            key: id,
            node: <Link href={`/office/lessons/${id}`}>{formatAdelaide(l.starts_at, 'EEE d MMM, h:mmaaa')} {l.class_id ? (className.get(l.class_id) ?? 'Class') : 'One-off'}</Link>,
          }
        })}
      />
      <Section
        title="Families owing"
        empty="No family owes anything."
        items={attention.owingFamilies.map((f) => ({
          key: f.familyId,
          node: <Link href={`/office/families/${f.familyId}`}>{familyName.get(f.familyId) ?? 'Family'}: owes {formatCents(f.owingCents)}</Link>,
        }))}
      />
      <Section
        title="Low on hours"
        empty="Nobody is running low."
        items={attention.lowHours.map((s) => ({ key: s.studentId, node: studentLink(s.studentId, `${studentName.get(s.studentId) ?? 'Student'}: ${hoursText(s.hours)} left`) }))}
      />
      <Section
        title="Overdrawn hours"
        empty="Nobody is overdrawn."
        items={attention.overdrawn.map((s) => ({ key: s.studentId, node: studentLink(s.studentId, `${studentName.get(s.studentId) ?? 'Student'}: ${hoursText(s.hours)}`) }))}
      />
      <Section
        title="Enquiries gone quiet"
        empty="No enquiry is waiting on a reply."
        items={attention.staleEnquiries.map((id) => {
          const e = enquiryById.get(id)!
          const days = Math.max(0, daysBetweenYmd(adelaideDate(e.last_contacted_at ?? e.created_at), today))
          const name = [e.parent_name, e.student_first_name].filter(Boolean).join(' / ') || 'Unnamed enquiry'
          return { key: id, node: <Link href={`/office/enquiries/${id}`}>{name}: {days} days since contact</Link> }
        })}
      />
    </section>
  )
}
