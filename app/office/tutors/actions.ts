'use server'

import { refresh } from 'next/cache'
import { requireAdmin } from '@/lib/office/auth'
import { inviteInput, rateInput, tutorInput } from '@/lib/office/validation'
import type { ActionState } from '../ActionForm'

const str = (f: FormData, k: string) => String(f.get(k) ?? '')
const firstIssue = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? 'Invalid input'

export async function inviteTutor(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const parsed = inviteInput.safeParse({ full_name: str(form, 'full_name'), email: str(form, 'email') })
  if (!parsed.success) return { error: firstIssue(parsed.error) }

  const { data: existing } = await supabase.from('staff').select('id').ilike('email', parsed.data.email).maybeSingle()
  if (existing) return { error: 'That email already has a staff account.' }

  const { error } = await supabase.from('staff_invites').insert({ ...parsed.data, role: 'tutor' })
  if (error) {
    return { error: error.code === '23505' ? 'That email has already been invited.' : 'Could not save the invite. Please try again.' }
  }
  refresh()
  return { message: `Invited ${parsed.data.email}. They set up their account at /office/signup: they enter this email, click the link we send and choose a password.` }
}

export async function cancelInvite(email: string): Promise<void> {
  const { supabase } = await requireAdmin()
  await supabase.from('staff_invites').delete().eq('email', email.trim().toLowerCase())
  refresh()
}

export async function updateTutor(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const parsed = tutorInput.safeParse({
    full_name: str(form, 'full_name'), email: str(form, 'email'), phone: str(form, 'phone'),
    colour: str(form, 'colour'), on_costs_pct: str(form, 'on_costs_pct'),
  })
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const { error } = await supabase.from('staff').update(parsed.data).eq('id', id).eq('role', 'tutor')
  if (error) return { error: error.code === '23505' ? 'Another staff member already uses that email.' : 'Could not save changes. Please try again.' }
  refresh()
  return { message: 'Saved.' }
}

export async function addRate(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const parsed = rateInput.safeParse({ hourly: str(form, 'hourly'), effective_from: str(form, 'effective_from') })
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const { error } = await supabase.from('tutor_rates').insert({ tutor_id: id, ...parsed.data })
  if (error) return { error: error.code === '23505' ? 'A rate already starts on that date.' : 'Could not add the rate. Please try again.' }
  refresh()
  return { message: 'Rate added.' }
}

export async function setTutorActive(id: string, active: boolean): Promise<void> {
  const { supabase, staff } = await requireAdmin()
  if (id === staff.id) return
  await supabase.from('staff').update({ active }).eq('id', id).eq('role', 'tutor')
  refresh()
}
