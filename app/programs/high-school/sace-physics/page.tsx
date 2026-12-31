import type { Metadata } from 'next'
import SubjectPage from '@/app/components/subject/SubjectPage'
import { sacePhysics } from '@/app/data/subjects/sace'

const { title, description } = sacePhysics.meta

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: sacePhysics.path },
  openGraph: { title, description },
}

export default function SacePhysics() {
  return <SubjectPage subject={sacePhysics} />
}
