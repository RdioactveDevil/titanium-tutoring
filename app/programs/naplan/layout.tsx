import { Metadata } from 'next'

export const metadata: Metadata = {
  title: { absolute: 'NAPLAN Preparation Adelaide & Melbourne | Years 3, 5, 7 & 9 | Titanium Tutoring' },
  description: 'NAPLAN coaching in Adelaide & Melbourne for Years 3, 5, 7 & 9. Build numeracy & literacy fundamentals. Book your free consult today.',
  alternates: { canonical: '/programs/naplan' },
  openGraph: {
    title: 'NAPLAN Preparation Adelaide & Melbourne | Years 3, 5, 7 & 9 | Titanium Tutoring',
    description: 'NAPLAN coaching in Adelaide & Melbourne for Years 3, 5, 7 & 9. Build numeracy & literacy fundamentals. Book your free consult today.',
  },
}

export default function NaplanLayout({ children }: { children: React.ReactNode }) {
  return children
}
