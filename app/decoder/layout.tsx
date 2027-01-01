import type { Metadata } from 'next'

const title = 'Report Card Decoder'
const description = 'Share a school report and get it back in plain English, with what to work on first and a plan for this week. Free.'

export const metadata: Metadata = {
  title: { absolute: `${title} | Titanium Tutoring` },
  description,
  alternates: { canonical: '/decoder' },
  openGraph: { title, description },
}

export default function DecoderLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
