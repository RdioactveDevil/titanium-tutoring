'use server'

import { refresh } from 'next/cache'
import { requireAdmin } from '@/lib/office/auth'
import { categoryInput, settingsInput, termInput } from '@/lib/office/validation'
import type { ActionState } from '../ActionForm'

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
  const { error } = id
    ? await supabase.from('terms').update(parsed.data).eq('id', id)
    : await supabase.from('terms').insert(parsed.data)
  if (error) return { error: 'Could not save the term. Please try again.' }
  refresh()
  return { message: 'Term saved.' }
}

export async function deleteTerm(id: string): Promise<void> {
  const { supabase } = await requireAdmin()
  await supabase.from('terms').delete().eq('id', id)
  refresh()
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
