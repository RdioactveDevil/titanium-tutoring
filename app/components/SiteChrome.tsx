'use client'

import { usePathname } from 'next/navigation'

// Marketing-site chrome (nav, footer, cookie banner, analytics) must not
// appear inside the private back office, so render nothing under /office.
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  if (path === '/office' || path.startsWith('/office/')) return null
  return <>{children}</>
}
