import type { Metadata } from 'next'
import SubjectPage from '@/app/components/subject/SubjectPage'
import { saceEnglish } from '@/app/data/subjects/sace'

const { title, description } = saceEnglish.meta

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: saceEnglish.path },
  openGraph: { title, description },
}

export default function SaceEnglish() {
  return <SubjectPage subject={saceEnglish} />
}
