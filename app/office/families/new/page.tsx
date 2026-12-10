import Link from 'next/link'
import { requireAdmin } from '@/lib/office/auth'
import NewFamilyForm from '../NewFamilyForm'

export default async function NewFamilyPage() {
  await requireAdmin()
  return (
    <>
      <p className="office-muted"><Link href="/office/families">← All families</Link></p>
      <h1>New family</h1>
      <NewFamilyForm />
    </>
  )
}
