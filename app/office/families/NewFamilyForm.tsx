import ActionForm from '../ActionForm'
import { createFamily } from './actions'

/** New family + first student. Used by /office/families/new and (later) the CRM "Convert to family". */
export default function NewFamilyForm({ defaults = {} }: {
  defaults?: Partial<Record<'parent_name' | 'email' | 'phone' | 'student_first_name' | 'student_year_level' | 'student_school' | 'student_subjects', string>>
}) {
  return (
    <ActionForm action={createFamily} submitLabel="Create family">
      <h2 className="office-h2" style={{ marginTop: 0 }}>Parent</h2>
      <div className="office-form-grid">
        <label>Parent name<input name="parent_name" defaultValue={defaults.parent_name} required /></label>
        <label>Email<input name="email" type="email" defaultValue={defaults.email} /></label>
        <label>Phone<input name="phone" defaultValue={defaults.phone} /></label>
        <label className="office-wide">Other contacts<textarea name="other_contacts" rows={2} /></label>
        <label className="office-wide">Notes<textarea name="notes" rows={2} /></label>
      </div>
      <h2 className="office-h2">First student</h2>
      <div className="office-form-grid">
        <label>First name<input name="student_first_name" defaultValue={defaults.student_first_name} required /></label>
        <label>Last name<input name="student_last_name" /></label>
        <label>Year level<input name="student_year_level" defaultValue={defaults.student_year_level} /></label>
        <label>School<input name="student_school" defaultValue={defaults.student_school} /></label>
        <label>Subjects<input name="student_subjects" defaultValue={defaults.student_subjects} /></label>
      </div>
    </ActionForm>
  )
}
