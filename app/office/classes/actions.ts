'use server'

import type { SupabaseClient } from '@supabase/supabase-js'
import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/office/auth'
import { endOpenEnrolments } from '@/lib/office/data/enrolments'
import { overlappingEnrolment } from '@/lib/office/enrolment'
import { adelaideDate } from '@/lib/office/time'
import { centsFromDollars, classInput, dateYmd, enrolInput } from '@/lib/office/validation'
import type { ActionState } from '../ActionForm'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const str = (f: FormData, k: string) => String(f.get(k) ?? '')
const firstIssue = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? 'Invalid input'
const NOT_FOUND = 'Not found'
const SAVE_FAIL = 'Could not save changes. Please try again.'
// Retrying must only re-run the sync: saving again would repeat the change (e.g. a second enrolment).
const SYNC_FAIL = 'Saved, but the lessons could not be updated. Press "Sync lessons" on the class page to retry. Do not save again.'

const classFields = (f: FormData) => ({
  name: str(f, 'name'), subject: str(f, 'subject'), kind: str(f, 'kind'), mode: str(f, 'mode'),
  location: str(f, 'location'), gradefarm_link: str(f, 'gradefarm_link'), tutor_id: str(f, 'tutor_id'),
  weekday: str(f, 'weekday'), start_time: str(f, 'start_time'), duration_minutes: str(f, 'duration_minutes'),
  starts_on: str(f, 'starts_on'), ends_on: str(f, 'ends_on'),
})

/** Regenerates/prunes lessons and syncs lesson_students. Returns true on success. */
async function syncLessons(supabase: SupabaseClient, classId: string): Promise<boolean> {
  const { error } = await supabase.rpc('sync_class_lessons', { p_class_id: classId })
  return !error
}

async function isArchived(supabase: SupabaseClient, classId: string): Promise<boolean | null> {
  const { data } = await supabase.from('classes').select('archived').eq('id', classId).maybeSingle()
  return data ? Boolean(data.archived) : null
}

/** Creates a class, generates its lessons, then redirects to the class page. */
export async function createClass(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const parsed = classInput.safeParse(classFields(form))
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const { data, error } = await supabase.from('classes').insert(parsed.data).select('id').single()
  if (error || !data) return { error: error?.code === '23503' ? 'That tutor does not exist.' : 'Could not create the class. Please try again.' }
  if (!(await syncLessons(supabase, data.id))) return { error: 'The class was created but its lessons could not be generated. Open it from the Classes list and press "Sync lessons".' }
  refresh()
  redirect(`/office/classes/${data.id}`)
}

export async function updateClass(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const parsed = classInput.safeParse(classFields(form))
  if (!parsed.success) return { error: firstIssue(parsed.error) }

  const { data: before } = await supabase.from('classes').select('tutor_id, archived').eq('id', id).maybeSingle()
  if (!before) return { error: NOT_FOUND }
  const { data, error } = await supabase.from('classes').update(parsed.data).eq('id', id).select('id')
  if (error) return { error: error.code === '23503' ? 'That tutor does not exist.' : SAVE_FAIL }
  if (!data?.length) return { error: NOT_FOUND }

  // Class edits reach future, unrecorded lessons only; past and recorded lessons never change.
  const nowIso = new Date().toISOString()
  const { error: pErr } = await supabase.from('lessons').update({
    duration_minutes: parsed.data.duration_minutes, mode: parsed.data.mode,
    location: parsed.data.location, gradefarm_link: parsed.data.gradefarm_link,
  }).eq('class_id', id).eq('status', 'scheduled').is('recorded_at', null).gt('starts_at', nowIso)
  if (pErr) return { error: 'Saved, but upcoming lessons could not be updated with the new details.' }

  // A changed class tutor takes over future lessons that were still with the old tutor (covers are left alone).
  if (before.tutor_id !== parsed.data.tutor_id) {
    const { error: tErr } = await supabase.from('lessons').update({ tutor_id: parsed.data.tutor_id })
      .eq('class_id', id).eq('tutor_id', before.tutor_id).eq('status', 'scheduled').is('recorded_at', null)
      .gt('starts_at', nowIso)
    if (tErr) return { error: 'Saved, but upcoming lessons could not be moved to the new tutor.' }
  }
  if (!before.archived && !(await syncLessons(supabase, id))) return { error: SYNC_FAIL }
  refresh()
  return { message: 'Saved.' }
}

/**
 * Archives a class: ends its current enrolments today (so term fees stop) and removes its future
 * unrecorded scheduled lessons. Past and recorded lessons stay.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function archiveClass(id: string, ..._rest: [ActionState, FormData]): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const { data, error } = await supabase.from('classes').update({ archived: true }).eq('id', id).select('id')
  if (error) return { error: SAVE_FAIL }
  if (!data?.length) return { error: NOT_FOUND }
  const endErr = await endOpenEnrolments(supabase, { classId: id }, adelaideDate(new Date().toISOString()))
  if (endErr) return { error: `The class was archived, but its enrolments were not all ended: ${endErr} Try archiving again.` }
  const { error: dErr } = await supabase.from('lessons').delete()
    .eq('class_id', id).eq('status', 'scheduled').is('recorded_at', null).gt('starts_at', new Date().toISOString())
  if (dErr) return { error: 'The class was archived but its future lessons could not be removed. Try archiving again.' }
  refresh()
  return { message: 'Class archived.' }
}

/** Re-runs lesson generation for a class: the safe retry after a "lessons could not be updated" message. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function syncClass(id: string, ..._rest: [ActionState, FormData]): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const archived = await isArchived(supabase, id)
  if (archived === null) return { error: NOT_FOUND }
  if (archived) return { error: 'This class is archived, so it has no upcoming lessons to sync.' }
  if (!(await syncLessons(supabase, id))) return { error: 'The lessons could not be updated. Please try again.' }
  refresh()
  return { message: 'Lessons are up to date.' }
}

type EnrolSpan = { id: string; starts_on: string; ends_on: string | null }

/** The student's enrolments in a class, or null if they could not be loaded. */
async function classEnrolments(supabase: SupabaseClient, studentId: string, classId: string): Promise<EnrolSpan[] | null> {
  const { data, error } = await supabase.from('enrolments').select('id, starts_on, ends_on').eq('student_id', studentId).eq('class_id', classId)
  return error ? null : ((data ?? []) as EnrolSpan[])
}

const overlapText = (o: EnrolSpan) =>
  `That student already has an enrolment in this class from ${o.starts_on}${o.ends_on ? ` to ${o.ends_on}` : ' (ongoing)'}. End it first, or choose dates that don't overlap.`

function enrolError(code: string | undefined): string {
  switch (code) {
    case '23503': return 'That student or class no longer exists.'
    case '23P01': return 'That enrolment overlaps an existing one for this student.'
    case '23514': return 'Those enrolment details are not valid.'
    default: return 'Could not save the enrolment. Please try again.'
  }
}

export async function enrol(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const parsed = enrolInput.safeParse({
    student_id: str(form, 'student_id'), class_id: str(form, 'class_id'), starts_on: str(form, 'starts_on'),
    pricing: str(form, 'pricing'), dollars: str(form, 'dollars'),
  })
  if (!parsed.success) return { error: firstIssue(parsed.error) }
  const archived = await isArchived(supabase, parsed.data.class_id)
  if (archived === null) return { error: NOT_FOUND }
  if (archived) return { error: 'This class is archived.' }

  const { data: stu } = await supabase.from('students').select('active').eq('id', parsed.data.student_id).maybeSingle()
  if (!stu) return { error: 'Choose a student.' }
  if (!stu.active) return { error: 'That student is inactive.' }

  const existing = await classEnrolments(supabase, parsed.data.student_id, parsed.data.class_id)
  if (!existing) return { error: 'Could not save the enrolment. Please try again.' }
  const clash = overlappingEnrolment(existing, parsed.data.starts_on)
  if (clash) return { error: overlapText(clash) }

  const { error } = await supabase.from('enrolments').insert(parsed.data)
  if (error) return { error: enrolError(error.code) }
  if (!(await syncLessons(supabase, parsed.data.class_id))) return { error: SYNC_FAIL }
  refresh()
  return { message: 'Student enrolled.' }
}

export async function endEnrolment(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const ends = dateYmd.safeParse(str(form, 'ends_on'))
  if (!ends.success) return { error: firstIssue(ends.error) }
  const { data: e } = await supabase.from('enrolments').select('class_id, student_id, starts_on').eq('id', id).maybeSingle()
  if (!e) return { error: NOT_FOUND }
  if (ends.data < e.starts_on) return { error: `End date must be on or after the start date (${e.starts_on}).` }
  const others = await classEnrolments(supabase, e.student_id, e.class_id)
  if (!others) return { error: SAVE_FAIL }
  const clash = overlappingEnrolment(others, e.starts_on, ends.data, id)
  if (clash) return { error: overlapText(clash) }
  const { data: upd, error } = await supabase.from('enrolments').update({ ends_on: ends.data }).eq('id', id).select('id')
  if (error) return { error: error.code === '23514' ? 'End date must be on or after the start date.' : error.code === '23P01' ? enrolError('23P01') : SAVE_FAIL }
  if (!upd?.length) return { error: NOT_FOUND }
  if (!(await isArchived(supabase, e.class_id)) && !(await syncLessons(supabase, e.class_id))) return { error: SYNC_FAIL }
  refresh()
  return { message: `Ends ${ends.data}.` }
}

/** Per-term fee override for a per_term enrolment. A blank amount removes the override. */
export async function setTermFee(enrolmentId: string, termId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(enrolmentId) || !UUID.test(termId)) return { error: NOT_FOUND }
  const { data: e } = await supabase.from('enrolments').select('pricing').eq('id', enrolmentId).maybeSingle()
  if (!e) return { error: NOT_FOUND }
  if (e.pricing !== 'per_term') return { error: 'Term fees only apply to per-term enrolments.' }

  const raw = str(form, 'dollars')
  if (raw.trim() === '') {
    const { error } = await supabase.from('enrolment_term_fees').delete().eq('enrolment_id', enrolmentId).eq('term_id', termId)
    if (error) return { error: SAVE_FAIL }
    refresh()
    return { message: 'Override removed.' }
  }
  const fee = centsFromDollars().safeParse(raw)
  if (!fee.success) return { error: firstIssue(fee.error) }
  const { error } = await supabase.from('enrolment_term_fees').upsert({ enrolment_id: enrolmentId, term_id: termId, fee_cents: fee.data })
  if (error) return { error: error.code === '23503' ? NOT_FOUND : SAVE_FAIL }
  refresh()
  return { message: 'Saved.' }
}

