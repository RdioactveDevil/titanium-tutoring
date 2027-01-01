import type { Metadata } from 'next'

const title = 'Blog: VCE, SACE, UCAT and NAPLAN Advice'
const description = 'Straight advice on VCE, SACE, UCAT, NAPLAN and selective entry from the Titanium Tutoring team in Adelaide and Melbourne.'

export const metadata: Metadata = {
  title: { absolute: `${title} | Titanium Tutoring` },
  description,
  alternates: { canonical: '/blog' },
  openGraph: { title, description },
}

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
