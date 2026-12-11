'use server'

import type { SupabaseClient } from '@supabase/supabase-js'
import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/office/auth'
import { insertOneOffLesson } from '@/lib/office/data/lessons'
import { localDateTimeToIso } from '@/lib/office/time'
import { STAGES, type Enquiry, type Stage } from '@/lib/office/types'
import { classInput, familyInput, studentInput } from '@/lib/office/validation'
import type { ActionState } from '../ActionForm'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const str = (f: FormData, k: string) => String(f.get(k) ?? '')
const firstIssue = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? 'Invalid input'
const NOT_FOUND = 'Not found'
const SAVE_FAIL = 'Could not save changes. Please try again.'
const SOURCES = ['website', 'phone', 'referral', 'other'] as const

async function loadEnquiry(supabase: SupabaseClient, id: string): Promise<Enquiry | null> {
  if (!UUID.test(id)) return null
  const { data } = await supabase.from('enquiries').select('*').eq('id', id).maybeSingle()
  return (data as Enquiry | null) ?? null
}

const FIELD_LABEL: Record<string, string> = {
  parent_name: 'Parent name', email: 'Email', phone: 'Phone', first_name: 'Student first name', last_name: 'Student last name',
  year_level: 'Year level', school: 'School', subjects: 'Subjects',
}
const issueText = (e: { issues: { message: string; path: PropertyKey[] }[] }) => {
  const i = e.issues[0]
  const label = i ? FIELD_LABEL[String(i.path[0])] : undefined
  return `${label ? `${label}: ` : ''}${i?.message ?? 'Invalid input'}`
}
/** Form value, falling back to the card's own value when the field was not submitted. */
const field = (f: FormData, k: string, fallback: string | null | undefined) => (f.has(k) ? str(f, k) : fallback ?? '')

/**
 * Creates (or reuses) the family and student for a card and saves each link to the card straight away,
 * so a retry after a later failure reuses what already exists. Both records are validated before anything is inserted.
 * Link updates are guarded (`is null`) and checked for a matching row, so concurrent flows cannot each keep a new record.
 */
async function ensureLinks(
  supabase: SupabaseClient, enq: Enquiry, form: FormData, familyStatus: 'prospective' | 'active',
): Promise<{ familyId: string; studentId: string; created: string[] } | { error: string }> {
  const created: string[] = []
  let familyId = enq.family_id
  let studentId = enq.student_id

  const fam = familyId ? null : familyInput.safeParse({
    parent_name: field(form, 'parent_name', enq.parent_name), email: field(form, 'email', enq.email), phone: field(form, 'phone', enq.phone), other_contacts: '', notes: '',
  })
  if (fam && !fam.success) return { error: issueText(fam.error) }
  const stu = studentId ? null : studentInput.safeParse({
    first_name: field(form, 'first_name', enq.student_first_name), last_name: field(form, 'last_name', ''), year_level: field(form, 'year_level', enq.year_level),
    school: field(form, 'school', enq.school), subjects: field(form, 'subjects', enq.subject),
  })
  if (stu && !stu.success) return { error: issueText(stu.error) }

  if (!familyId && fam?.success) {
    const { data, error } = await supabase.from('families').insert({ ...fam.data, status: familyStatus }).select('id').single()
    if (error || !data) return { error: 'Could not create the family. Nothing was changed. Please try again.' }
    const newId = data.id as string
    const { data: linked, error: lErr } = await supabase.from('enquiries').update({ family_id: newId }).eq('id', enq.id).is('family_id', null).select('id')
    if (lErr) {
      await supabase.from('families').delete().eq('id', newId)
      return { error: 'Could not link a new family to this card, so it was not kept. Nothing was changed. Please try again.' }
    }
    if (linked?.length) {
      familyId = newId
      created.push('the family')
    } else {
      // Another flow linked a family first (or the card is gone): drop ours and reuse theirs.
      await supabase.from('families').delete().eq('id', newId)
      const fresh = await loadEnquiry(supabase, enq.id)
      if (!fresh) return { error: NOT_FOUND }
      familyId = fresh.family_id
      if (!familyId) return { error: SAVE_FAIL }
    }
  }
  const have = created.length ? 'The family was created and linked to this card, but ' : ''

  if (!studentId && stu?.success) {
    const { data, error } = await supabase.from('students').insert({ ...stu.data, family_id: familyId }).select('id').single()
    if (error || !data) return { error: `${have}${have ? 'the student could not be created' : 'Could not create the student'}. Please try again; the existing family will be reused.` }
    const newId = data.id as string
    const { data: linked, error: lErr } = await supabase.from('enquiries')
      .update({ student_id: newId, student_first_name: enq.student_first_name ?? stu.data.first_name }).eq('id', enq.id).is('student_id', null).select('id')
    if (lErr) {
      await supabase.from('students').delete().eq('id', newId)
      return { error: `${have}the student could not be linked to this card, so it was not kept. Please try again; the existing family will be reused.` }
    }
    if (linked?.length) {
      studentId = newId
      created.push('the student')
    } else {
      await supabase.from('students').delete().eq('id', newId)
      const fresh = await loadEnquiry(supabase, enq.id)
      if (!fresh) return { error: NOT_FOUND }
      studentId = fresh.student_id
      if (!studentId) return { error: SAVE_FAIL }
    }
  }
  return { familyId: familyId as string, studentId: studentId as string, created }
}

/**
 * Sibling of an existing family: links the card to that family, so booking a trial or enrolling
 * only creates the student, inside it. Guarded like ensureLinks: never replaces an existing link.
 */
export async function linkFamily(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const familyId = str(form, 'family_id')
  if (!UUID.test(familyId)) return { error: 'Choose a family.' }
  const { data: fam, error: fErr } = await supabase.from('families').select('id, parent_name, status').eq('id', familyId).maybeSingle()
  if (fErr) return { error: SAVE_FAIL }
  if (!fam || fam.status !== 'active') return { error: 'Choose an active family.' }
  const { data: linked, error } = await supabase.from('enquiries').update({ family_id: familyId }).eq('id', id).is('family_id', null).select('id')
  if (error) return { error: SAVE_FAIL }
  if (!linked?.length) {
    const fresh = await loadEnquiry(supabase, id)
    if (!fresh) return { error: NOT_FOUND }
    if (fresh.family_id === familyId) return { message: `Already linked to ${fam.parent_name}.` }
    return { error: 'This card is already linked to a family.' }
  }
  refresh()
  return { message: `Linked to ${fam.parent_name}. Booking a trial or enrolling adds the student to this family.` }
}

/** Manual entry (phone call, referral). Same validity rule as the website intake: parent name plus email or phone. */
export async function addEnquiry(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const source = str(form, 'source')
  if (!(SOURCES as readonly string[]).includes(source)) return { error: 'Choose a source.' }
  const cap = (k: string, n: number) => str(form, k).trim().slice(0, n) || null
  const row = {
    parent_name: cap('parent_name', 120), student_first_name: cap('student_first_name', 80), year_level: cap('year_level', 40),
    school: cap('school', 120), subject: cap('subject', 200), state: cap('state', 60), email: cap('email', 200), phone: cap('phone', 40),
    message: cap('message', 2000), source, stage: 'new',
  }
  if (!row.parent_name) return { error: 'Parent name is required.' }
  if (!row.email && !row.phone) return { error: 'Enter an email or a phone number.' }
  const { data, error } = await supabase.from('enquiries').insert(row).select('id').single()
  if (error || !data) return { error: 'Could not save the enquiry. Please try again.' }
  refresh()
  redirect(`/office/enquiries/${data.id}`)
}

/** Direct stage change for the quiet stages. Trial booked, Enrolled and Not proceeding go through their own flows. */
export async function moveStage(id: string, stage: string): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!STAGES.some((s) => s.value === stage)) return { error: 'Invalid stage' }
  if (stage === 'trial_booked') return { error: 'Book the trial lesson from the card to move it to Trial booked.' }
  if (stage === 'enrolled') return { error: 'Use Enrol on the card to move it to Enrolled.' }
  if (stage === 'not_proceeding') return { error: 'Give a reason on the card to move it to Not proceeding.' }
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const { data, error } = await supabase.from('enquiries').update({ stage: stage as Stage }).eq('id', id).select('id')
  if (error) return { error: SAVE_FAIL }
  if (!data?.length) return { error: NOT_FOUND }
  refresh()
  return {}
}

/** Form-bound variant of moveStage for buttons on the card page. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function setStage(id: string, stage: string, ..._rest: [ActionState, FormData]): Promise<ActionState> {
  const r = await moveStage(id, stage)
  return r.error ? r : { message: 'Saved.' }
}

export async function addNote(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, staff } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const body = str(form, 'body').trim()
  if (!body) return { error: 'Write a note first.' }
  if (body.length > 2000) return { error: 'Notes can be up to 2000 characters.' }
  const { error } = await supabase.from('enquiry_notes').insert({ enquiry_id: id, author_id: staff.id, body })
  if (error) return { error: error.code === '23503' ? NOT_FOUND : 'Could not save the note. Please try again.' }
  refresh()
  return { message: 'Note added.' }
}

export async function markNotProceeding(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  if (!UUID.test(id)) return { error: NOT_FOUND }
  const reason = str(form, 'reason').trim()
  if (!reason) return { error: 'Give a reason for not proceeding.' }
  if (reason.length > 500) return { error: 'The reason can be up to 500 characters.' }
  const { data, error } = await supabase.from('enquiries').update({ stage: 'not_proceeding', not_proceeding_reason: reason }).eq('id', id).select('family_id')
  if (error) return { error: SAVE_FAIL }
  if (!data?.length) return { error: NOT_FOUND }
  const familyId = (data[0] as { family_id: string | null }).family_id
  if (familyId) {
    // Active families are left alone; only a prospective one goes inactive.
    const { error: fErr } = await supabase.from('families').update({ status: 'inactive' }).eq('id', familyId).eq('status', 'prospective')
    if (fErr) return { error: 'The enquiry was marked Not proceeding, but its prospective family could not be set to inactive. Update it on the family page.' }
  }
  refresh()
  return { message: 'Marked not proceeding.' }
}

export async function bookTrial(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const enq = await loadEnquiry(supabase, id)
  if (!enq) return { error: NOT_FOUND }

  let startsAt: string
  try { startsAt = localDateTimeToIso(str(form, 'starts_at').trim()) } catch (e) { return { error: e instanceof Error ? e.message : 'Enter a valid date and time' } }
  const base = classInput.safeParse({
    name: 'Trial', kind: 'one_to_one', mode: str(form, 'mode'), location: str(form, 'location'), gradefarm_link: str(form, 'gradefarm_link'),
    tutor_id: str(form, 'tutor_id'), duration_minutes: str(form, 'duration_minutes'), starts_on: '2000-01-01',
  })
  if (!base.success) return { error: firstIssue(base.error) }
  const { data: tutor } = await supabase.from('staff').select('active').eq('id', base.data.tutor_id).maybeSingle()
  if (!tutor?.active) return { error: 'Choose an active tutor.' }

  const links = await ensureLinks(supabase, enq, form, 'prospective')
  if ('error' in links) return links
  const madeNote = links.created.length ? `Created ${links.created.join(' and ')} and linked ${links.created.length > 1 ? 'them' : 'it'} to this card, but ` : ''

  try {
    await insertOneOffLesson(supabase, {
      tutorId: base.data.tutor_id, startsAt, durationMinutes: base.data.duration_minutes, mode: base.data.mode,
      location: base.data.location ?? undefined, gradefarmLink: base.data.gradefarm_link ?? undefined, studentIds: [links.studentId], isTrial: true,
    })
  } catch {
    refresh()
    return { error: `${madeNote || ''}${madeNote ? 'the' : 'The'} trial lesson could not be created. Submit again to retry; the existing family and student will be reused.` }
  }
  const { data: moved, error } = await supabase.from('enquiries').update({ stage: 'trial_booked' }).eq('id', id).select('id')
  refresh()
  if (error || !moved?.length) return { error: 'The trial lesson was booked, but the card could not be moved to Trial booked. Move it by hand; do not book the trial again.' }
  return { message: 'Trial booked. It is on the calendar.' }
}

/** Creates or activates the family and student, marks the card Enrolled, then opens the family page with the enrol form ready. */
export async function enrol(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin()
  const enq = await loadEnquiry(supabase, id)
  if (!enq) return { error: NOT_FOUND }

  const links = await ensureLinks(supabase, enq, form, 'active')
  if ('error' in links) return links
  const { familyId, studentId } = links
  const { error: fErr } = await supabase.from('families').update({ status: 'active' }).eq('id', familyId).neq('status', 'active')
  if (fErr) return { error: 'The family and student are linked to this card, but the family could not be set to active. Please try again.' }
  const { data: stuRows, error: sErr } = await supabase.from('students').update({ active: true }).eq('id', studentId).select('id')
  if (sErr || !stuRows?.length) return { error: 'The family and student are linked to this card, but the student could not be activated. Please try again.' }
  const { data: moved, error } = await supabase.from('enquiries').update({ stage: 'enrolled' }).eq('id', id).select('id')
  if (error || !moved?.length) return { error: 'The family and student are ready, but the card could not be moved to Enrolled. Please try again.' }
  refresh()
  redirect(`/office/families/${familyId}?enrol=${studentId}`)
}
