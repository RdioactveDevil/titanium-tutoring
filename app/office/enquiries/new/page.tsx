import Link from 'next/link'
import { requireAdmin } from '@/lib/office/auth'
import ActionForm from '../../ActionForm'
import { addEnquiry } from '../actions'

export default async function NewEnquiryPage() {
  await requireAdmin()
  return (
    <>
      <p className="office-muted"><Link href="/office/enquiries">← Enquiries</Link></p>
      <h1>Add enquiry</h1>
      <p className="office-muted">For phone calls and referrals. Enter a parent name and an email or phone number.</p>
      <ActionForm action={addEnquiry} submitLabel="Add enquiry">
        <div className="office-form-grid">
          <label>Source
            <select name="source" defaultValue="phone">
              <option value="phone">Phone</option><option value="referral">Referral</option><option value="website">Website</option><option value="other">Other</option>
            </select>
          </label>
          <label>Parent name<input name="parent_name" required /></label>
          <label>Email<input name="email" type="email" /></label>
          <label>Phone<input name="phone" /></label>
          <label>Student first name<input name="student_first_name" /></label>
          <label>Year level<input name="year_level" /></label>
          <label>School<input name="school" /></label>
          <label>Subject<input name="subject" /></label>
          <label>State<input name="state" /></label>
          <label className="office-wide">Message<textarea name="message" rows={3} /></label>
        </div>
      </ActionForm>
    </>
  )
}
