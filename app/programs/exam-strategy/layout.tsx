import { Metadata } from 'next'

export const metadata: Metadata = {
  title: { absolute: 'Exam Strategy & Mindset Coaching Adelaide & Melbourne | Titanium Tutoring' },
  description: 'VCE, SACE & NAPLAN exam strategy coaching in Adelaide & Melbourne. Master time management, stress resilience & exam technique.',
  alternates: { canonical: '/programs/exam-strategy' },
  openGraph: {
    title: 'Exam Strategy & Mindset Coaching Adelaide & Melbourne | Titanium Tutoring',
    description: 'VCE, SACE & NAPLAN exam strategy coaching in Adelaide & Melbourne. Master time management, stress resilience & exam technique.',
  },
}

export default function ExamStrategyLayout({ children }: { children: React.ReactNode }) {
  return children
}
