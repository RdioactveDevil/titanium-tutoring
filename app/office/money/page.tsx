import Link from 'next/link'
import { requireAdmin } from '@/lib/office/auth'
import { all, loadMoneyInput } from '@/lib/office/data/money'
import { formatCents } from '@/lib/office/format'
import { cashByMonth, worth, type WorthKey } from '@/lib/office/money'
import { adelaideDate, pickDateRange } from '@/lib/office/time'
import type { Class, Expense, Staff, Student } from '@/lib/office/types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const GROUPS: { value: WorthKey; label: string }[] = [
  { value: 'class', label: 'Class' },
  { value: 'student', label: 'Student' },
  { value: 'tutor', label: 'Tutor' },
  { value: 'month', label: 'Month' },
]

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const monthLabel = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1] ?? ym.slice(5, 7)} ${ym.slice(0, 4)}`

/** First day of the month `back` months before the month of `ymd`. */
function monthStartBack(ymd: string, back: number): string {
  const total = Number(ymd.slice(0, 4)) * 12 + (Number(ymd.slice(5, 7)) - 1) - back
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}-01`
}

export default async function MoneyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { supabase } = await requireAdmin()
  const sp = await searchParams
  const today = adelaideDate(new Date().toISOString())
  const { from, to, reversed } = pickDateRange(one(sp.from), one(sp.to), { from: monthStartBack(today, 11), to: today })
  const rawBy = one(sp.by)
  const by: WorthKey = GROUPS.find((g) => g.value === rawBy)?.value ?? 'class'

  let data
  try {
    const [input, expenses, classes, students, staff] = await Promise.all([
      loadMoneyInput(supabase, today),
      all<Expense>(supabase, 'expenses', 'id, spent_on, amount_cents', ['id']),
      all<Pick<Class, 'id' | 'name'>>(supabase, 'classes', 'id, name', ['id']),
      all<Pick<Student, 'id' | 'first_name' | 'last_name'>>(supabase, 'students', 'id, first_name, last_name', ['id']),
      all<Pick<Staff, 'id' | 'full_name'>>(supabase, 'staff', 'id, full_name', ['id']),
    ])
    data = { input, expenses, classes, students, staff }
  } catch (e) {
    console.error('office money load failed', e)
    return (
      <section>
        <h1>Money</h1>
        <p className="office-alert" role="alert">The money overview could not be loaded, so no numbers are shown. Refresh to try again.</p>
      </section>
    )
  }

  const { input, expenses, classes, students, staff } = data
  const names = new Map<string, string>()
  if (by === 'class') for (const c of classes) names.set(c.id, c.name)
  if (by === 'student') for (const s of students) names.set(s.id, [s.first_name, s.last_name].filter(Boolean).join(' '))
  if (by === 'tutor') for (const s of staff) names.set(s.id, s.full_name)
  const keyLabel = (key: string) => {
    if (by === 'month') return monthLabel(key)
    if (key === 'one-off') return 'One-off'
    if (key === 'unassigned') return 'Unassigned'
    return names.get(key) ?? 'Unknown'
  }

  const cash = cashByMonth(input.payments, expenses, from, to)
  const rows = worth(input, by, from, to)
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
  const exportHref = (type: string) => `/api/office/export?type=${type}&from=${from}&to=${to}`

  return (
    <section>
      <h1>Money</h1>
      {reversed && <p className="office-alert" role="alert">The from date was after the to date, so the default period is shown.</p>}
      <form method="get" className="office-form">
        <div className="office-form-grid">
          <label>From<input type="date" name="from" defaultValue={from} required /></label>
          <label>To<input type="date" name="to" defaultValue={to} required /></label>
          <label>Worth by
            <select name="by" defaultValue={by}>
              {GROUPS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </label>
        </div>
        <div className="office-form-actions"><button type="submit" className="office-btn">Update</button></div>
      </form>
      <p>
        <Link href="/office/money/expenses">Expenses</Link>
        {' · '}
        <Link href={`/office/pay?from=${from}&to=${to}`}>Tutor pay</Link>
        {' · '}
        <a href={exportHref('payments')}>Payments CSV</a>
        {' · '}
        <a href={exportHref('expenses')}>Expenses CSV</a>
        {' · '}
        <a href={exportHref('charges')}>Charges CSV</a>
      </p>

      <h2 className="office-h2">Cash by month</h2>
      {cash.length === 0 ? <p className="office-muted">No payments or expenses in this period.</p> : (
        <div className="office-table-wrap">
          <table className="office-table">
            <thead><tr><th>Month</th><th>In</th><th>Out</th><th>Net</th></tr></thead>
            <tbody>
              {cash.map((m) => (
                <tr key={m.month}><td>{monthLabel(m.month)}</td><td>{formatCents(m.inCents)}</td><td>{formatCents(m.outCents)}</td><td>{formatCents(m.netCents)}</td></tr>
              ))}
              <tr>
                <th>Total</th>
                <th>{formatCents(sum(cash.map((m) => m.inCents)))}</th>
                <th>{formatCents(sum(cash.map((m) => m.outCents)))}</th>
                <th>{formatCents(sum(cash.map((m) => m.netCents)))}</th>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <h2 className="office-h2">What lessons are worth, by {GROUPS.find((g) => g.value === by)!.label.toLowerCase()}</h2>
      <p className="office-muted">Value is what was charged (less GST if registered). Tutor cost includes on-costs.</p>
      {rows.length === 0 ? <p className="office-muted">No lessons in this period.</p> : (
        <div className="office-table-wrap">
          <table className="office-table">
            <thead><tr><th>{GROUPS.find((g) => g.value === by)!.label}</th><th>Value</th><th>Tutor cost</th><th>Worth</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}><td>{keyLabel(r.key)}</td><td>{formatCents(r.valueCents)}</td><td>{formatCents(r.tutorCostCents)}</td><td>{formatCents(r.worthCents)}</td></tr>
              ))}
              <tr>
                <th>Total</th>
                <th>{formatCents(sum(rows.map((r) => r.valueCents)))}</th>
                <th>{formatCents(sum(rows.map((r) => r.tutorCostCents)))}</th>
                <th>{formatCents(sum(rows.map((r) => r.worthCents)))}</th>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
