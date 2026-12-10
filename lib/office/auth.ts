import type { SupabaseClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { createOfficeClient } from './supabase/server'
import type { Staff } from './types'

export type OfficeNavItem = { href: string; label: string }

const ADMIN_NAV: OfficeNavItem[] = [
  { href: '/office', label: 'Dashboard' },
  { href: '/office/enquiries', label: 'Enquiries' },
  { href: '/office/calendar', label: 'Calendar' },
  { href: '/office/families', label: 'Families' },
  { href: '/office/classes', label: 'Classes' },
  { href: '/office/tutors', label: 'Tutors' },
  { href: '/office/money', label: 'Money' },
  { href: '/office/settings', label: 'Settings' },
]

const TUTOR_NAV: OfficeNavItem[] = [
  { href: '/office/calendar', label: 'Calendar' },
  { href: '/office/pay', label: 'My pay' },
]

export function officeNav(role: 'admin' | 'tutor'): OfficeNavItem[] {
  return (role === 'admin' ? ADMIN_NAV : TUTOR_NAV).map((i) => ({ ...i }))
}

export async function requireStaff(): Promise<{ supabase: SupabaseClient; staff: Staff }> {
  const supabase = await createOfficeClient()
  // getUser() verifies the JWT with the auth server; never trust getSession() here.
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) redirect('/office/login')

  const { data: staff } = await supabase.from('staff').select('*').eq('id', user.id).maybeSingle()
  if (!staff || !staff.active) redirect('/office/login')

  return { supabase, staff: staff as Staff }
}

export async function requireAdmin(): Promise<{ supabase: SupabaseClient; staff: Staff }> {
  const ctx = await requireStaff()
  if (ctx.staff.role !== 'admin') redirect('/office/calendar')
  return ctx
}
