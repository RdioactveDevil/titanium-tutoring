import { Metadata } from 'next'

export const metadata: Metadata = {
  title: { absolute: 'UCAT & Medical School Admissions Coaching Adelaide & Melbourne | Titanium Tutoring' },
  description: 'Expert UCAT coaching & MMI interview prep in Adelaide & Melbourne. Personal statement guidance & admissions strategy for medical school applicants in Australia.',
  alternates: { canonical: '/programs/medical-school-admissions' },
  openGraph: {
    title: 'UCAT & Medical School Admissions Coaching Adelaide & Melbourne | Titanium Tutoring',
    description: 'Expert UCAT coaching & MMI interview prep in Adelaide & Melbourne. Personal statement guidance & admissions strategy for medical school applicants in Australia.',
  },
}

export default function MedicalSchoolAdmissionsLayout({ children }: { children: React.ReactNode }) {
  return children
}
