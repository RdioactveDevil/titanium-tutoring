import type { Metadata } from 'next'
import Link from 'next/link'
import { createOfficeClient } from '@/lib/office/supabase/server'
import { officeNav } from '@/lib/office/auth'
import type { Staff } from '@/lib/office/types'
import { signOut } from './actions/auth'
import './office.css'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'TT Office',
}

// The layout only decorates; pages do the authorisation via requireStaff()/requireAdmin().
export default async function OfficeLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createOfficeClient()
  const { data: { user } } = await supabase.auth.getUser()
  let staff: Staff | null = null
  if (user) {
    const { data } = await supabase.from('staff').select('*').eq('id', user.id).maybeSingle()
    if (data?.active) staff = data as Staff
  }

  return (
    <div className="office">
      {staff && (
        <header className="office-bar">
          <span className="office-brand">TT Office</span>
          <div className="office-links" role="navigation" aria-label="Office">
            {officeNav(staff.role).map((i) => (
              <Link key={i.href} href={i.href}>{i.label}</Link>
            ))}
          </div>
          <form action={signOut} className="office-signout">
            <span className="office-who">{staff.full_name}</span>
            <button type="submit">Sign out</button>
          </form>
        </header>
      )}
      <div className="office-body">{children}</div>
    </div>
  )
}
