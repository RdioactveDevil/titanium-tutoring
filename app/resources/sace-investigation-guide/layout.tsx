import type { Metadata } from 'next'

const title = 'SACE Mathematical Methods Investigation Guide'
const description = 'What each section of the Stage 2 Mathematical Methods investigation needs, which topics work, how long it can be, and how to reach an A.'

export const metadata: Metadata = {
  title: { absolute: `${title} | Titanium Tutoring` },
  description,
  alternates: { canonical: '/resources/sace-investigation-guide' },
  openGraph: { title, description },
}

export default function SaceInvestigationGuideLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
