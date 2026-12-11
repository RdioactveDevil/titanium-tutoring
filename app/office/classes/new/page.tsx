import Link from 'next/link'
import { requireAdmin } from '@/lib/office/auth'
import { listTutors } from '@/lib/office/data/staff'
import { adelaideDate } from '@/lib/office/time'
import ActionForm from '../../ActionForm'
import ClassFields from '../ClassFields'
import { createClass } from '../actions'

export default async function NewClassPage() {
  const { supabase } = await requireAdmin()
  const tutors = (await listTutors(supabase, { includeAdmins: true })).filter((t) => t.active)
  return (
    <>
      <p className="office-muted"><Link href="/office/classes">← All classes</Link></p>
      <h1>New class</h1>
      <p className="office-muted">Leave weekday and start time blank for an ad-hoc class with no weekly pattern.</p>
      <ActionForm action={createClass} submitLabel="Create class">
        <ClassFields tutors={tutors} today={adelaideDate(new Date().toISOString())} />
      </ActionForm>
    </>
  )
}
