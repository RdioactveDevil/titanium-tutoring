import type { Metadata } from 'next'
import SubjectPage from '@/app/components/subject/SubjectPage'
import { saceMethods } from '@/app/data/subjects/sace'

const { title, description } = saceMethods.meta

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: saceMethods.path },
  openGraph: { title, description },
}

export default function SaceMethods() {
  return <SubjectPage subject={saceMethods} />
}
