import Link from 'next/link'
import { requireAdmin } from '@/lib/office/auth'
import { daysBetweenYmd, sortForColumn } from '@/lib/office/enquiry'
import { adelaideDate } from '@/lib/office/time'
import type { Enquiry } from '@/lib/office/types'
import Board, { type BoardCard } from './Board'

export default async function EnquiriesPage() {
  const { supabase } = await requireAdmin()
  const [enqRes, setRes] = await Promise.all([
    supabase.from('enquiries').select('*'),
    supabase.from('settings').select('stale_enquiry_days').eq('id', 1).maybeSingle(),
  ])
  if (enqRes.error) throw enqRes.error
  const staleDays = (setRes.data as { stale_enquiry_days: number } | null)?.stale_enquiry_days ?? 14
  const today = adelaideDate(new Date().toISOString())

  const cards: BoardCard[] = sortForColumn((enqRes.data ?? []) as Enquiry[]).map((e) => {
    const days = Math.max(0, daysBetweenYmd(adelaideDate(e.last_contacted_at ?? e.created_at), today))
    return {
      id: e.id,
      stage: e.stage,
      title: e.student_first_name || e.parent_name || 'Unnamed enquiry',
      sub: [e.student_first_name ? e.parent_name : null, e.year_level, e.subject].filter(Boolean).join(' · '),
      days,
      stale: e.stage !== 'enrolled' && e.stage !== 'not_proceeding' && days >= staleDays,
    }
  })

  return (
    <>
      <h1>Enquiries</h1>
      <div className="office-filter">
        <Link className="office-btn" href="/office/enquiries/new">Add enquiry</Link>
        <p className="office-muted">Cards go red after {staleDays} days without contact. Drag a card, or use its stage menu.</p>
      </div>
      <Board cards={cards} />
    </>
  )
}
