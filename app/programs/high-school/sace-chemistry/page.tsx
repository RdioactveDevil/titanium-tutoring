import type { Metadata } from 'next'
import SubjectPage from '@/app/components/subject/SubjectPage'
import { saceChemistry } from '@/app/data/subjects/sace'

const { title, description } = saceChemistry.meta

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: saceChemistry.path },
  openGraph: { title, description },
}

export default function SaceChemistry() {
  return <SubjectPage subject={saceChemistry} />
}
