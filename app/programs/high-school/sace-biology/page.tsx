import type { Metadata } from 'next'
import SubjectPage from '@/app/components/subject/SubjectPage'
import { saceBiology } from '@/app/data/subjects/sace'

const { title, description } = saceBiology.meta

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: saceBiology.path },
  openGraph: { title, description },
}

export default function SaceBiology() {
  return <SubjectPage subject={saceBiology} />
}
