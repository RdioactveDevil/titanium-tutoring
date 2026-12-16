'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

// Review aid only: moves between the five mockups. Not part of any design.
export default function Switcher() {
  const path = usePathname()
  const n = Number(path.split('/')[2])
  if (!n) return null
  return (
    <div className="mk-switcher" role="navigation" aria-label="Mockups">
      <Link href={`/mockups/${n === 1 ? 5 : n - 1}`} aria-label="Previous mockup">‹</Link>
      <Link href="/mockups">Mockup {n} of 5</Link>
      <Link href={`/mockups/${n === 5 ? 1 : n + 1}`} aria-label="Next mockup">›</Link>
    </div>
  )
}
