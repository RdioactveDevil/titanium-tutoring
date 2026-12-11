'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/office/auth'
import { endOpenEnrolments } from '@/lib/office/data/enrolments'
import { adelaideDate } from '@/lib/office/time'
import { centsFromDollars, familyInput, studentInput } from '@/lib/office/validation'
import type { ActionState } from '../ActionForm'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const str = (f: FormData, k: string) => String(f.get(k) ?? '')
const firstIssue = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? 'Invalid input'
const NOT_FOUND = 'Not found'
const SAVE_FAIL = 'Could not save changes. Please try again.'

const familyFields = (f: FormData) => ({
  parent_name: str(f, 'parent_name'), email: str(f, 'email'), phone: str(f, 'phone'),
  other_contacts: str(f, 'other_contacts'), notes: str(f, 'notes'),
})
const studentFields = (f: FormData) => ({
  first_name: str(f, 'first_name'), last_name: str(f, 'last_name'), year_level: str(f, 'year_level'),
  school: str(f, 'school'), subjects: str(f, 'subjects'),
})

/** Creates a family (status active) and its first student, then redirects to the family page. */
export async function createFamily(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const fam = familyInput.safeParse(familyFields(form))
  if (!fam.success) return { error: firstIssue(fam.error) }
  const stu = studentInput.safeParse({
    first_name: str(form, 'student_first_name'), last_name: str(form, 'student_last_name'),
    year_level: str(form, 'student_year_level'), school: str(form, 'student_school'), subjects: str(form, 'student_subjects'),
  })
  if (!stu.success) return { error: firstIssue(stu.error) }

  const { data: created, error } = await supabase.from('families').insert({ ...fam.data, status: 'active' }).select('id').single()
  if (error || !created) return { error: 'Could not create the family. Please try again.' }

  const { error: sErr } = await supabase.from('students').insert({ ...stu.data, family_id: created.id })
  if (sErr) {
    // No transaction across the two calls: undo the family so no student-less family is left behind.
    await supabase.from('families').delete().eq('id', created.id)
    return { error: 'Could not save the student, so the family was not created. Please try again.' }
  }
  refresh()
  redirect(`/office/families/${created.id}`)
}

export async function updateFamily(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const parsed = familyInput.safeParse(familyFields(form))
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const { data, error } = await supabase.from('families').update(parsed.data).eq('id', id).select('id')
  if (error) return { error: SAVE_FAIL }
  if (!data?.length) return { error: NOT_FOUND }
  refresh()
  return { message: 'Saved.' }
}

export async function addStudent(familyId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(familyId)) return { error: NOT_FOUND }
  const parsed = studentInput.safeParse(studentFields(form))
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const { error } = await supabase.from('students').insert({ ...parsed.data, family_id: familyId })
  if (error) return { error: error.code === '23503' ? NOT_FOUND : 'Could not add the student. Please try again.' }
  refresh()
  return { message: 'Student added.' }
}

export async function updateStudent(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const parsed = studentInput.safeParse(studentFields(form))
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const active = form.get('active') === 'on'
  const { data, error } = await supabase.from('students').update({ ...parsed.data, active }).eq('id', id).select('id')
  if (error) return { error: SAVE_FAIL }
  if (!data?.length) return { error: NOT_FOUND }
  if (!active) {
    // An inactive student stops being charged: end their current enrolments today.
    const endErr = await endOpenEnrolments(supabase, { studentIds: [id] }, adelaideDate(new Date().toISOString()))
    refresh()
    if (endErr) return { error: `Saved as inactive, but ${endErr.charAt(0).toLowerCase()}${endErr.slice(1)} Save again to retry.` }
    return { message: 'Saved. Current enrolments end today.' }
  }
  refresh()
  return { message: 'Saved.' }
}

const STATUSES = ['prospective', 'active', 'inactive'] as const

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function setFamilyStatus(id: string, status: string, ..._rest: [ActionState, FormData]): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  if (!(STATUSES as readonly string[]).includes(status)) return { error: 'Invalid status' }
  const { data, error } = await supabase.from('families').update({ status }).eq('id', id).select('id')
  if (error) return { error: SAVE_FAIL }
  if (!data?.length) return { error: NOT_FOUND }
  if (status === 'inactive') {
    // An inactive family stops being charged: end all its students' current enrolments today.
    const { data: kids, error: kErr } = await supabase.from('students').select('id').eq('family_id', id)
    const endErr = kErr
      ? 'Could not load the students to end their enrolments.'
      : await endOpenEnrolments(supabase, { studentIds: (kids ?? []).map((k) => k.id as string) }, adelaideDate(new Date().toISOString()))
    refresh()
    if (endErr) return { error: `Marked inactive, but ${endErr.charAt(0).toLowerCase()}${endErr.slice(1)} Mark inactive again to retry.` }
    return { message: 'Marked inactive. Current enrolments end today.' }
  }
  refresh()
  return { message: `Marked ${status}.` }
}

const openingAmount = centsFromDollars({ allowNegative: true }).refine((c) => c !== 0, 'Opening balance must not be $0')

/** One opening balance per family, dated today (Adelaide). Positive = family owes; negative = in credit. */
export async function addOpeningBalance(familyId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(familyId)) return { error: NOT_FOUND }
  const amount = openingAmount.safeParse(str(form, 'amount'))
  if (!amount.success) return { error: firstIssue(amount.error) }
  const note = str(form, 'note').trim().slice(0, 500) || null

  const { data: fam } = await supabase.from('families').select('id').eq('id', familyId).maybeSingle()
  if (!fam) return { error: NOT_FOUND }
  const { data: existing, error: exErr } = await supabase.from('adjustments').select('id').eq('family_id', familyId).eq('kind', 'opening_balance').limit(1)
  if (exErr) return { error: 'Could not save the opening balance. Please try again.' }
  if (existing?.length) return { error: 'This family already has an opening balance; add a charge or credit instead.' }

  const { error } = await supabase.from('adjustments').insert({
    family_id: familyId, kind: 'opening_balance', amount_cents: amount.data, note, on_date: adelaideDate(new Date().toISOString()),
  })
  if (error) return { error: 'Could not save the opening balance. Please try again.' }
  refresh()
  return { message: 'Opening balance added.' }
}
