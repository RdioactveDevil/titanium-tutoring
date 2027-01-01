import type { Metadata } from 'next'

const title = 'MMI Simulator: Practise a Medicine Interview Station'
const description = 'A free, timed Multiple Mini Interview station. Read the scenario, answer out loud, then see exactly what assessors mark.'

export const metadata: Metadata = {
  title: { absolute: `${title} | Titanium Tutoring` },
  description,
  alternates: { canonical: '/resources/mmi-simulator' },
  openGraph: { title, description },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
