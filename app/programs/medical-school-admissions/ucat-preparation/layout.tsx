import { Metadata } from 'next'

export const metadata: Metadata = {
  title: { absolute: 'UCAT Preparation Adelaide & Melbourne | Titanium Tutoring' },
  description: 'Expert UCAT coaching in Adelaide & Melbourne. All four subtests: Verbal Reasoning, Decision Making, Quantitative Reasoning & Situational Judgement. Book a free consultation.',
  alternates: { canonical: '/programs/medical-school-admissions/ucat-preparation' },
  openGraph: {
    title: 'UCAT Preparation Adelaide & Melbourne | Titanium Tutoring',
    description: 'Expert UCAT coaching in Adelaide & Melbourne. All four subtests: Verbal Reasoning, Decision Making, Quantitative Reasoning & Situational Judgement. Book a free consultation.',
  },
}

export default function UcatLayout({ children }: { children: React.ReactNode }) {
  return children
}
