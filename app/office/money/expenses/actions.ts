'use server'

import { refresh } from 'next/cache'
import { requireAdmin } from '@/lib/office/auth'
import { expenseInput } from '@/lib/office/validation'
import type { ActionState } from '../../ActionForm'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const str = (f: FormData, k: string) => String(f.get(k) ?? '')
const NOT_FOUND = 'Not found'

export type AddExpenseResult = ActionState & { id?: string }

/** Validate and insert an expense. The receipt (if any) is uploaded afterwards by the browser, then attached. */
export async function addExpense(form: FormData): Promise<AddExpenseResult> {
  const { supabase } = await requireAdmin()
  const parsed = expenseInput.safeParse({
    spent_on: str(form, 'spent_on'), amount: str(form, 'amount'), gst: str(form, 'gst'),
    category_id: str(form, 'category_id'), supplier: str(form, 'supplier'), note: str(form, 'note'),
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  const { data, error } = await supabase.from('expenses').insert(parsed.data).select('id').single()
  if (error || !data) return { error: error?.code === '23503' ? 'Choose a category' : 'Could not save. Please try again.' }
  refresh()
  return { id: data.id as string, message: 'Expense saved.' }
}

/** Link an uploaded file to its expense. Only the first receipt can be attached, and only under receipts/<id>/. */
export async function attachReceipt(id: string, path: string): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  if (typeof path !== 'string' || !path.startsWith(`receipts/${id}/`) || path.includes('..')) return { error: 'Invalid receipt path' }
  const { data, error } = await supabase.from('expenses').update({ receipt_path: path }).eq('id', id).is('receipt_path', null).select('id')
  if (error) return { error: 'Could not attach the receipt. Please try again.' }
  if (!data?.length) return { error: 'That expense was not found or already has a receipt' }
  refresh()
  return { message: 'Receipt attached.' }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function deleteExpense(id: string, ..._rest: [ActionState, FormData]): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const { data, error } = await supabase.from('expenses').delete().eq('id', id).select('receipt_path')
  if (error) return { error: 'Could not delete the expense. Please try again.' }
  if (!data?.length) return { error: NOT_FOUND }
  const path = data[0].receipt_path as string | null
  if (path) {
    // An orphaned file is better than a row pointing at a missing file, so a failure here is logged, not surfaced.
    const { error: rmError } = await supabase.storage.from('receipts').remove([path])
    if (rmError) console.error('Could not remove receipt file', path, rmError.message)
  }
  refresh()
  return { message: 'Expense deleted.' }
}
