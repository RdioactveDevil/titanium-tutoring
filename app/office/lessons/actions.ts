'use server'

import { refresh } from 'next/cache'
import { requireAdmin, requireStaff } from '@/lib/office/auth'
import { insertOneOffLesson, lessonRoster } from '@/lib/office/data/lessons'
import { localDateTimeToIso } from '@/lib/office/time'
import { classInput } from '@/lib/office/validation'
import type { ActionState } from '../ActionForm'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const str = (f: FormData, k: string) => String(f.get(k) ?? '')
const NOT_FOUND = 'Not found'
const SAVE_FAIL = 'Could not save changes. Please try again.'

/** Parses Adelaide-local datetime input, turning the thrown error into an ActionState error. */
function toIso(local: string): { iso: string } | { error: string } {
  try {
    return { iso: localDateTimeToIso(local.trim()) }
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Enter a valid date and time' }
  }
}

export async function createOneOffLesson(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const t = toIso(str(form, 'starts_at'))
  if ('error' in t) return t
  // Reuse the class schema for the shared fields (tutor, duration, mode, location, link).
  const base = classInput.safeParse({
    name: 'One-off', kind: 'one_to_one', mode: str(form, 'mode'), location: str(form, 'location'),
    gradefarm_link: str(form, 'gradefarm_link'), tutor_id: str(form, 'tutor_id'),
    duration_minutes: str(form, 'duration_minutes'), starts_on: '2000-01-01',
  })
  if (!base.success) return { error: base.error.issues[0]?.message ?? 'Invalid input' }
  const studentIds = [...new Set(form.getAll('student_ids').map(String))]
  if (studentIds.some((s) => !UUID.test(s))) return { error: 'Invalid student' }
  const isTrial = form.get('is_trial') === 'on'
  if (studentIds.length === 0 && !isTrial) return { error: 'Choose at least one student.' }

  const { data: tutor } = await supabase.from('staff').select('active').eq('id', base.data.tutor_id).maybeSingle()
  if (!tutor?.active) return { error: 'Choose an active tutor.' }
  try {
    await insertOneOffLesson(supabase, {
      tutorId: base.data.tutor_id, startsAt: t.iso, durationMinutes: base.data.duration_minutes, mode: base.data.mode,
      location: base.data.location ?? undefined, gradefarmLink: base.data.gradefarm_link ?? undefined, studentIds, isTrial,
    })
  } catch {
    return { error: 'Could not create the lesson. Please try again.' }
  }
  refresh()
  return { message: 'One-off lesson created.' }
}

/** Moves a lesson by changing starts_at only; scheduled_for stays so the weekly sync keeps it. */
export async function moveLesson(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const t = toIso(str(form, 'starts_at'))
  if ('error' in t) return t
  const { data, error } = await supabase.from('lessons').update({ starts_at: t.iso })
    .eq('id', id).eq('status', 'scheduled').is('recorded_at', null).select('id')
  if (error) return { error: SAVE_FAIL }
  if (!data?.length) return { error: 'Only upcoming, unrecorded lessons can be moved.' }
  refresh()
  return { message: 'Moved.' }
}

export async function coverLesson(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const tutorId = str(form, 'tutor_id')
  if (!UUID.test(id) || !UUID.test(tutorId)) return { error: NOT_FOUND }
  const { data: tutor } = await supabase.from('staff').select('active').eq('id', tutorId).maybeSingle()
  if (!tutor?.active) return { error: 'Choose an active tutor.' }
  const { data, error } = await supabase.from('lessons').update({ tutor_id: tutorId })
    .eq('id', id).eq('status', 'scheduled').is('recorded_at', null).select('id')
  if (error) return { error: SAVE_FAIL }
  if (!data?.length) return { error: 'Only unrecorded lessons can be covered.' }
  refresh()
  return { message: 'Tutor changed.' }
}

/** Cancels an upcoming lesson as cancelled by Titanium Tutoring (holiday weeks). */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function cancelUpcoming(id: string, ..._rest: [ActionState, FormData]): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const { data: l } = await supabase.from('lessons').select('status, recorded_at').eq('id', id).maybeSingle()
  if (!l) return { error: NOT_FOUND }
  if (l.status !== 'scheduled' || l.recorded_at) return { error: 'Only unrecorded, scheduled lessons can be cancelled.' }
  const { error } = await supabase.rpc('record_lesson', { p_lesson_id: id, p_status: 'cancelled', p_cancelled_by: 'tt' })
  if (error) return { error: 'Could not cancel the lesson. Please try again.' }
  refresh()
  return { message: 'Cancelled.' }
}

const RECORD_ERRORS: [string, string][] = [
  ['record absence instead', 'Family cancellations of group classes are recorded as absences. Choose "Happened" and tick the student who is away.'],
  ['forbidden', 'You can only record your own lessons.'],
  ['lesson not found', 'Lesson not found.'],
  ['invalid status', 'Choose whether the lesson happened or was cancelled.'],
  ['invalid cancelled_by', 'Choose who cancelled the lesson.'],
  ['lesson not started', "This lesson hasn't started yet, so it can't be marked as happened. You can record a cancellation now."],
]

/** Records a lesson as happened (with absences) or cancelled. Allowed for the lesson's tutor or an admin. */
export async function recordLesson(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireStaff()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const status = str(form, 'status')
  if (status !== 'happened' && status !== 'cancelled') return { error: 'Choose whether the lesson happened or was cancelled.' }

  let args: Record<string, unknown>
  if (status === 'cancelled') {
    const by = str(form, 'cancelled_by')
    if (by !== 'family' && by !== 'tutor' && by !== 'tt') return { error: 'Choose who cancelled the lesson.' }
    let noticeAt: string | null = null
    const raw = str(form, 'notice_at').trim()
    if (raw) {
      const t = toIso(raw)
      if ('error' in t) return t
      noticeAt = t.iso
    }
    args = { p_lesson_id: id, p_status: status, p_absent: [], p_absent_notice: {}, p_cancelled_by: by, p_notice_at: noticeAt }
  } else {
    const absent = [...new Set(form.getAll('absent').map(String))]
    if (absent.some((s) => !UUID.test(s))) return { error: 'Invalid student' }
    if (absent.length) {
      let roster
      try { roster = await lessonRoster(supabase, [id]) } catch { return { error: SAVE_FAIL } }
      const ok = new Set(roster.map((r) => r.student_id))
      if (absent.some((s) => !ok.has(s))) return { error: 'Invalid student' }
    }
    const notice: Record<string, string> = {}
    for (const sid of absent) {
      const raw = str(form, `notice_${sid}`).trim()
      if (!raw) continue
      const t = toIso(raw)
      if ('error' in t) return t
      notice[sid] = t.iso
    }
    args = { p_lesson_id: id, p_status: status, p_absent: absent, p_absent_notice: notice, p_cancelled_by: null, p_notice_at: null }
  }

  const { error } = await supabase.rpc('record_lesson', args)
  if (error) {
    const hit = RECORD_ERRORS.find(([k]) => error.message?.includes(k))
    return { error: hit ? hit[1] : 'Could not record the lesson. Please try again.' }
  }
  refresh()
  return { message: 'Recorded.' }
}

/** Admin only: replaces the computed charge and tutor-pay flags. Sets flags_overridden. */
export async function overrideFlags(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const { data: rows, error: e1 } = await supabase.from('lesson_students').select('student_id').eq('lesson_id', id)
  if (e1) return { error: SAVE_FAIL }
  const charges: Record<string, boolean> = {}
  for (const r of rows ?? []) charges[r.student_id as string] = form.get(`charge_${r.student_id}`) === 'on'
  const { error } = await supabase.rpc('override_lesson_flags', {
    p_lesson_id: id, p_pay_tutor: form.get('pay_tutor') === 'on', p_charges: charges,
  })
  if (error) return { error: 'Could not override the flags. Please try again.' }
  refresh()
  return { message: 'Flags overridden.' }
}
