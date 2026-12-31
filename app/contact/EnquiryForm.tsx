'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import SendButton from '../components/SendButton'
import { sendEnquiry } from '../components/sendEnquiry'

const years = ['Foundation / Prep', ...Array.from({ length: 10 }, (_, i) => `Year ${i + 1}`), 'VCE Year 11', 'VCE Year 12', 'SACE Year 11', 'SACE Year 12', 'Selective Entry Prep', 'NAPLAN']
const states = ['South Australia', 'Victoria', 'Other (Online)']

/** Field names must match enquiryFromForm in lib/office/enquiry. */
export default function EnquiryForm() {
  const router = useRouter()
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle')

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus('sending')
    if (await sendEnquiry(new FormData(e.currentTarget))) router.push('/contact/thank-you')
    else setStatus('error')
  }

  return (
    <form className="tt-form" id="consult-form" method="post" onSubmit={submit}>
      <h2 className="tt-h2">Tell us about your child</h2>
      <label>Your name<input type="text" name="name" autoComplete="name" required /></label>
      <label>Student’s first name <i>(optional)</i><input type="text" name="student_first_name" autoComplete="off" /></label>
      <div className="tt-form-trap" aria-hidden="true">
        <label>Company<input type="text" name="company" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label>Email<input type="email" name="email" autoComplete="email" required /></label>
      <label>Phone<input type="tel" name="phone" autoComplete="tel" required /></label>
      <label>Year level
        <select name="year" required defaultValue=""><option value="">Choose a year</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
      </label>
      <label>State
        <select name="state" required defaultValue=""><option value="">Choose a state</option>{states.map((s) => <option key={s}>{s}</option>)}</select>
      </label>
      <label>School<input type="text" name="school" autoComplete="off" required /></label>
      <label>Subject or goal<input type="text" name="subject" placeholder="Methods, scholarships, UCAT" autoComplete="off" required /></label>
      <label className="tt-form-wide">Anything else? <i>(optional)</i><textarea name="message" rows={3} /></label>
      <div className="tt-form-wide">
        {status === 'error' && (
          <p className="tt-form-error" role="alert">That didn’t send. Please try again, or email <a href="mailto:contact@titaniumtutoring.com">contact@titaniumtutoring.com</a>.</p>
        )}
        <SendButton className="tt-btn" sending={status === 'sending'}>Book your free call</SendButton>
      </div>
    </form>
  )
}
