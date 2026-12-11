'use server'

import { refresh } from 'next/cache'
import { requireAdmin } from '@/lib/office/auth'
import { termDeleteBlock } from '@/lib/office/enrolment'
import { adelaideDate } from '@/lib/office/time'
import { categoryInput, settingsInput, termInput } from '@/lib/office/validation'
import type { ActionState } from '../ActionForm'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const NOT_FOUND = 'Not found'
const str = (f: FormData, k: string) => String(f.get(k) ?? '')
const firstIssue = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? 'Invalid input'

export async function saveSettings(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const parsed = settingsInput.safeParse({
    notice_hours: str(form, 'notice_hours'),
    low_hours_threshold: str(form, 'low_hours_threshold'),
    stale_enquiry_days: str(form, 'stale_enquiry_days'),
    gst_registered: form.get('gst_registered') === 'on',
  })
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const { error } = await supabase.from('settings').update(parsed.data).eq('id', 1)
  if (error) return { error: 'Could not save settings. Please try again.' }
  refresh()
  return { message: 'Settings saved.' }
}

/** Creates a term, or updates it when an `id` field is present. */
export async function saveTerm(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const parsed = termInput.safeParse({ name: str(form, 'name'), starts_on: str(form, 'starts_on'), ends_on: str(form, 'ends_on') })
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const id = str(form, 'id')
  if (id) {
    if (!UUID.test(id)) return { error: NOT_FOUND }
    const { data, error } = await supabase.from('terms').update(parsed.data).eq('id', id).select('id')
    if (error) return { error: 'Could not save the term. Please try again.' }
    if (!data?.length) return { error: NOT_FOUND }
  } else {
    const { error } = await supabase.from('terms').insert(parsed.data)
    if (error) return { error: 'Could not save the term. Please try again.' }
  }
  refresh()
  return { message: 'Term saved.' }
}

/** Deletes a term that has not started and has no fee overrides; anything else carries money. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function deleteTerm(id: string, ..._rest: [ActionState, FormData]): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const [{ data: term, error: tErr }, { count, error: oErr }] = await Promise.all([
    supabase.from('terms').select('starts_on').eq('id', id).maybeSingle(),
    supabase.from('enrolment_term_fees').select('term_id', { count: 'exact', head: true }).eq('term_id', id),
  ])
  if (tErr || oErr) return { error: 'Could not delete the term. Please try again.' }
  if (!term) return { error: NOT_FOUND }
  const block = termDeleteBlock(term as { starts_on: string | null }, adelaideDate(new Date().toISOString()), (count ?? 0) > 0)
  if (block) return { error: block }
  const { data, error } = await supabase.from('terms').delete().eq('id', id).select('id')
  if (error) return { error: 'Could not delete the term. Please try again.' }
  if (!data?.length) return { error: NOT_FOUND }
  refresh()
  return { message: 'Term deleted.' }
}

export async function addCategory(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const parsed = categoryInput.safeParse(str(form, 'name'))
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const { error } = await supabase.from('expense_categories').insert({ name: parsed.data })
  if (error) return { error: error.code === '23505' ? 'That category already exists.' : 'Could not add the category. Please try again.' }
  refresh()
  return { message: 'Category added.' }
}
