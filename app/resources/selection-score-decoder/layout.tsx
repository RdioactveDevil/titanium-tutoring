import type { Metadata } from 'next'

const title = 'Selection Score Decoder: How Medical Schools Weigh ATAR, UCAT and Interview'
const description = 'See how ATAR, UCAT and interview combine at every Australian direct-entry medicine program, and where your effort counts most. Free.'

export const metadata: Metadata = {
  title: { absolute: `${title} | Titanium Tutoring` },
  description,
  alternates: { canonical: '/resources/selection-score-decoder' },
  openGraph: { title, description },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
