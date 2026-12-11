'use server'

import { refresh } from 'next/cache'
import { requireAdmin } from '@/lib/office/auth'
import { adjustmentInput, packInput, paymentInput } from '@/lib/office/validation'
import type { ActionState } from '../ActionForm'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const str = (f: FormData, k: string) => String(f.get(k) ?? '')
const firstIssue = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? 'Invalid input'
const NOT_FOUND = 'Not found'
const SAVE_FAIL = 'Could not save. Please try again.'

export async function recordPayment(familyId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(familyId)) return { error: NOT_FOUND }
  const parsed = paymentInput.safeParse({
    received_on: str(form, 'received_on'), dollars: str(form, 'dollars'), method: str(form, 'method'),
    reference: str(form, 'reference'), note: str(form, 'note'),
  })
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const { error } = await supabase.from('payments').insert({ ...parsed.data, family_id: familyId })
  if (error) return { error: error.code === '23503' ? NOT_FOUND : SAVE_FAIL }
  refresh()
  return { message: 'Payment recorded.' }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function deletePayment(id: string, ..._rest: [ActionState, FormData]): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const { data, error } = await supabase.from('payments').delete().eq('id', id).select('id')
  if (error) return { error: 'Could not delete the payment. Please try again.' }
  if (!data?.length) return { error: NOT_FOUND }
  refresh()
  return { message: 'Payment deleted.' }
}

export async function sellHourPack(studentId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(studentId)) return { error: NOT_FOUND }
  const parsed = packInput.safeParse({
    sold_on: str(form, 'sold_on'), hours: str(form, 'hours'), dollars: str(form, 'dollars'), note: str(form, 'note'),
  })
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const { error } = await supabase.from('hour_packs').insert({ ...parsed.data, is_carry_over: form.get('is_carry_over') === 'on', student_id: studentId })
  if (error) return { error: error.code === '23503' ? NOT_FOUND : SAVE_FAIL }
  refresh()
  return { message: 'Hour pack saved.' }
}

export async function addAdjustment(familyId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(familyId)) return { error: NOT_FOUND }
  const parsed = adjustmentInput.safeParse({
    on_date: str(form, 'on_date'), kind: str(form, 'kind'), dollars: str(form, 'dollars'), note: str(form, 'note'),
  })
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const { error } = await supabase.from('adjustments').insert({ ...parsed.data, family_id: familyId })
  if (error) return { error: error.code === '23503' ? NOT_FOUND : SAVE_FAIL }
  refresh()
  return { message: 'Adjustment added.' }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function deleteAdjustment(id: string, ..._rest: [ActionState, FormData]): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const { data, error } = await supabase.from('adjustments').delete().eq('id', id).select('id')
  if (error) return { error: 'Could not delete the adjustment. Please try again.' }
  if (!data?.length) return { error: NOT_FOUND }
  refresh()
  return { message: 'Adjustment deleted.' }
}

/** Deletes an hour pack (e.g. entered by mistake). Lessons already taken from it are revalued from the remaining packs. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function deleteHourPack(id: string, ..._rest: [ActionState, FormData]): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const { data, error } = await supabase.from('hour_packs').delete().eq('id', id).select('id')
  if (error) return { error: 'Could not delete the hour pack. Please try again.' }
  if (!data?.length) return { error: NOT_FOUND }
  refresh()
  return { message: 'Hour pack deleted.' }
}
