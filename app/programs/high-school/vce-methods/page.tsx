import type { Metadata } from 'next'
import SubjectPage from '@/app/components/subject/SubjectPage'
import { vceMethods } from '@/app/data/subjects/vce-methods'

const { title, description } = vceMethods.meta

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: vceMethods.path },
  openGraph: { title, description },
}

export default function VceMethods() {
  return <SubjectPage subject={vceMethods} />
}
