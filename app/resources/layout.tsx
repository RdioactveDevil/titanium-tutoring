import type { Metadata } from 'next'

const title = 'Free Study Tools, Guides and Downloads'
const description = 'Free tools and guides for school and medicine: a report card decoder, UCAT and interview practice, a medicine guide, and SACE subject breakdowns.'

export const metadata: Metadata = {
  title: { absolute: `${title} | Titanium Tutoring` },
  description,
  alternates: { canonical: '/resources' },
  openGraph: { title, description },
}

export default function ResourcesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
