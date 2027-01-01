import type { Metadata } from 'next'

const title = 'UCAT Gauntlet: Six Questions on the Real UCAT Clock'
const description = 'Six original UCAT-style questions at the real time per question. See how the speed feels before you decide how to prepare. Free, no sign-up.'

export const metadata: Metadata = {
  title: { absolute: `${title} | Titanium Tutoring` },
  description,
  alternates: { canonical: '/resources/ucat-gauntlet' },
  openGraph: { title, description },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
