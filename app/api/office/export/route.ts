import { createOfficeClient } from '@/lib/office/supabase/server'
import { toCsv } from '@/lib/office/csv'
import { all, loadMoneyInput } from '@/lib/office/data/money'
import { ADJUSTMENT_KIND_LABEL, familyLedger, gstPart, PAYMENT_METHOD_LABEL, type LedgerEntry } from '@/lib/office/money'
import { adelaideDate } from '@/lib/office/time'
import type { Expense, ExpenseCategory, Family, Payment } from '@/lib/office/types'
import { dateYmd } from '@/lib/office/validation'

const TYPES = ['payments', 'expenses', 'charges'] as const
type ExportType = (typeof TYPES)[number]
const METHODS = PAYMENT_METHOD_LABEL
const KIND_LABEL: Record<LedgerEntry['kind'], string> = { lesson: 'Lesson', term_fee: 'Term fee', hour_pack: 'Hour pack', adjustment: 'Adjustment', payment: 'Payment' }
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

const text = (status: number, body: string) =>
  new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })

export async function GET(request: Request) {
  const supabase = await createOfficeClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return text(403, 'Forbidden')
  const { data: staff, error: staffError } = await supabase.from('staff').select('role, active').eq('id', user.id).maybeSingle()
  if (staffError) console.error('office export staff check failed', staffError.code ?? 'unknown')
  if (!staff || !staff.active || staff.role !== 'admin') return text(403, 'Forbidden')

  const params = new URL(request.url).searchParams
  const type = params.get('type') as ExportType | null
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  if (!type || !TYPES.includes(type)) return text(400, 'Unknown export type')
  if (!dateYmd.safeParse(from).success || !dateYmd.safeParse(to).success) return text(400, 'Enter valid from and to dates (YYYY-MM-DD)')
  if (from > to) return text(400, 'The from date must not be after the to date')
  const inRange = (d: string) => d >= from && d <= to

  try {
    let csv: string
    if (type === 'payments') {
      const [{ gstRegistered }, payments, families] = await Promise.all([
        loadGst(supabase),
        all<Payment>(supabase, 'payments', 'id, family_id, received_on, amount_cents, method, reference, note, created_at', ['id']),
        all<Pick<Family, 'id' | 'parent_name'>>(supabase, 'families', 'id, parent_name', ['id']),
      ])
      const name = new Map(families.map((f) => [f.id, f.parent_name]))
      const rows = payments
        .filter((p) => inRange(p.received_on))
        .sort((a, b) => cmp(a.received_on, b.received_on) || cmp(a.id, b.id))
        .map((p) => ({
          date: p.received_on, family: name.get(p.family_id) ?? '', amount: p.amount_cents,
          gst: gstPart(p.amount_cents, gstRegistered), method: METHODS[p.method] ?? p.method, reference: p.reference ?? '',
        }))
      csv = toCsv(rows, [
        { key: 'date', header: 'Date' }, { key: 'family', header: 'Family' }, { key: 'amount', header: 'Amount' },
        { key: 'gst', header: 'GST' }, { key: 'method', header: 'Method' }, { key: 'reference', header: 'Reference' },
      ])
    } else if (type === 'expenses') {
      const [expenses, categories] = await Promise.all([
        all<Expense>(supabase, 'expenses', 'id, spent_on, amount_cents, gst_cents, category_id, supplier, note', ['id']),
        all<Pick<ExpenseCategory, 'id' | 'name'>>(supabase, 'expense_categories', 'id, name', ['id']),
      ])
      const cat = new Map(categories.map((c) => [c.id, c.name]))
      const rows = expenses
        .filter((e) => inRange(e.spent_on))
        .sort((a, b) => cmp(a.spent_on, b.spent_on) || cmp(a.id, b.id))
        .map((e) => ({
          date: e.spent_on, category: cat.get(e.category_id) ?? '', supplier: e.supplier ?? '',
          amount: e.amount_cents, gst: e.gst_cents, note: e.note ?? '',
        }))
      csv = toCsv(rows, [
        { key: 'date', header: 'Date' }, { key: 'category', header: 'Category' }, { key: 'supplier', header: 'Supplier' },
        { key: 'amount', header: 'Amount' }, { key: 'gst', header: 'GST' }, { key: 'note', header: 'Note' },
      ])
    } else {
      const today = adelaideDate(new Date().toISOString())
      const [input, families] = await Promise.all([
        loadMoneyInput(supabase, today),
        all<Pick<Family, 'id' | 'parent_name'>>(supabase, 'families', 'id, parent_name', ['id']),
      ])
      const entries = families.flatMap((f) =>
        familyLedger(input, f.id).entries
          .filter((e) => e.kind !== 'payment' && inRange(e.date))
          .map((e) => ({ ...e, family: f.parent_name })),
      )
      entries.sort((a, b) => cmp(a.date, b.date) || cmp(a.refId, b.refId) || cmp(a.kind, b.kind))
      const rows = entries.map((e) => ({
        date: e.date, family: e.family, kind: e.adjustmentKind ? ADJUSTMENT_KIND_LABEL[e.adjustmentKind] : KIND_LABEL[e.kind], label: e.label,
        amount: e.amountCents, gst: gstPart(e.amountCents, input.gstRegistered),
      }))
      csv = toCsv(rows, [
        { key: 'date', header: 'Date' }, { key: 'family', header: 'Family' }, { key: 'kind', header: 'Kind' },
        { key: 'label', header: 'Label' }, { key: 'amount', header: 'Amount' }, { key: 'gst', header: 'GST' },
      ])
    }
    return new Response('\uFEFF' + csv, { // byte-order mark so Excel reads UTF-8
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="tt-${type}-${from}-${to}.csv"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (e) {
    console.error('office export failed', e)
    return text(500, 'The export could not be created')
  }
}

async function loadGst(supabase: Awaited<ReturnType<typeof createOfficeClient>>): Promise<{ gstRegistered: boolean }> {
  const { data, error } = await supabase.from('settings').select('gst_registered').eq('id', 1).single()
  if (error) throw error
  return { gstRegistered: (data as { gst_registered: boolean }).gst_registered }
}
