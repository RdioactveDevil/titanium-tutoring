import { redirect } from 'next/navigation'
import { requireStaff } from '@/lib/office/auth'

export default async function OfficeHome() {
  const { staff } = await requireStaff()
  if (staff.role !== 'admin') redirect('/office/calendar')
  // Task 16 fills in the dashboard.
  return (
    <section>
      <h1>Dashboard</h1>
    </section>
  )
}
