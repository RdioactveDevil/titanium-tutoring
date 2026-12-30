import ProgramPage from '@/app/components/site/ProgramPage'
import { medicalAdmissions } from '@/app/data/programs/medical-school-admissions'

export default function MedicalAdmissions() {
  return <ProgramPage program={medicalAdmissions} />
}
