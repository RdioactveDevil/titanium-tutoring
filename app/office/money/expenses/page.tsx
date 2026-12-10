import { requireAdmin } from '@/lib/office/auth'
import { formatCents } from '@/lib/office/format'
import { adelaideDate } from '@/lib/office/time'
import type { Expense, ExpenseCategory } from '@/lib/office/types'
import ConfirmDelete from '../../families/[id]/ConfirmDelete'
import { deleteExpense } from './actions'
import ExpenseForm from './ReceiptInput'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** First day of the month after YYYY-MM. */
function nextMonthStart(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
type Row = Pick<Expense, 'id' | 'spent_on' | 'amount_cents' | 'gst_cents' | 'category_id' | 'supplier' | 'note' | 'receipt_path'>

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { supabase } = await requireAdmin()
  const sp = await searchParams
  const today = adelaideDate(new Date().toISOString())
  const rawMonth = one(sp.month)
  const month = rawMonth && MONTH.test(rawMonth) ? rawMonth : today.slice(0, 7)

  const [{ data: catData }, { data: expData }] = await Promise.all([
    supabase.from('expense_categories').select('id, name').order('name'),
    supabase.from('expenses')
      .select('id, spent_on, amount_cents, gst_cents, category_id, supplier, note, receipt_path')
      .gte('spent_on', `${month}-01`).lt('spent_on', nextMonthStart(month))
      .order('spent_on', { ascending: false }).order('created_at', { ascending: false }),
  ])
  const categories = (catData ?? []) as Pick<ExpenseCategory, 'id' | 'name'>[]
  const catName = new Map(categories.map((c) => [c.id, c.name]))
  const rawCat = one(sp.category)
  const category = rawCat && UUID.test(rawCat) && catName.has(rawCat) ? rawCat : ''

  const monthRows = (expData ?? []) as Row[]
  const rows = category ? monthRows.filter((r) => r.category_id === category) : monthRows
  const sum = (rs: Row[], k: 'amount_cents' | 'gst_cents') => rs.reduce((t, r) => t + r[k], 0)

  const perCategory = categories
    .map((c) => {
      const rs = monthRows.filter((r) => r.category_id === c.id)
      return { id: c.id, name: c.name, amount: sum(rs, 'amount_cents'), gst: sum(rs, 'gst_cents'), n: rs.length }
    })
    .filter((c) => c.n > 0)

  return (
    <>
      <h1>Expenses</h1>

      <h2 className="office-h2">Add an expense</h2>
      <ExpenseForm categories={categories} today={today} />

      <h2 className="office-h2">Expenses</h2>
      <form method="get" className="office-form">
        <div className="office-form-grid">
          <label>Month<input name="month" type="month" defaultValue={month} required /></label>
          <label>Category
            <select name="category" defaultValue={category}>
              <option value="">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>
        <div className="office-form-actions"><button className="office-btn" type="submit">Filter</button></div>
      </form>

      <div className="office-table-wrap">
        <table className="office-table">
          <thead>
            <tr><th>Date</th><th>Category</th><th>Supplier</th><th>Note</th><th className="office-num">Amount</th><th className="office-num">GST</th><th>Receipt</th><th></th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className="office-muted">No expenses for this selection.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.spent_on}</td>
                <td>{catName.get(r.category_id) ?? ''}</td>
                <td>{r.supplier ?? ''}</td>
                <td>{r.note ?? ''}</td>
                <td className="office-num">{formatCents(r.amount_cents)}</td>
                <td className="office-num">{formatCents(r.gst_cents)}</td>
                <td>{r.receipt_path ? <a href={`/office/money/expenses/receipt/${r.id}`} target="_blank" rel="noopener">View</a> : <span className="office-muted">None</span>}</td>
                <td><ConfirmDelete action={deleteExpense.bind(null, r.id)} /></td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr><th colSpan={4}>Total</th><th className="office-num" data-testid="total-amount">{formatCents(sum(rows, 'amount_cents'))}</th><th className="office-num" data-testid="total-gst">{formatCents(sum(rows, 'gst_cents'))}</th><th colSpan={2}></th></tr>
            </tfoot>
          )}
        </table>
      </div>

      <h2 className="office-h2">By category, {month}</h2>
      {perCategory.length === 0 ? <p className="office-muted">Nothing this month.</p> : (
        <ul className="office-list">
          {perCategory.map((c) => <li key={c.id}>{c.name}: {formatCents(c.amount)} (GST {formatCents(c.gst)})</li>)}
        </ul>
      )}
    </>
  )
}
