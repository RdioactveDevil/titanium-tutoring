'use client'
import { useEffect, useRef, useState } from 'react'
import SendButton from '@/app/components/SendButton'
import { sendEnquiry } from '@/app/components/sendEnquiry'

export default function ApplyForm() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const done = useRef<HTMLDivElement>(null)

  useEffect(() => { if (status === 'sent') done.current?.focus() }, [status])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setStatus('sending')
    setStatus((await sendEnquiry(data)) ? 'sent' : 'error')
  }

  if (status === 'sent') {
    return (
      <div className="mm-form" ref={done} tabIndex={-1} role="status">
        <h3>We&apos;ve got your application</h3>
        <p>We&apos;ll be in touch to arrange the free diagnostic. If you need us sooner, email <a href="mailto:contact@titaniumtutoring.com">contact@titaniumtutoring.com</a>.</p>
      </div>
    )
  }

  return (
    <form className="mm-form" method="post" onSubmit={onSubmit}>
      <h3>Apply for 2027</h3>
      <input type="hidden" name="subject" value="MedMaxxers 2027 application" />
      <input type="hidden" name="state" value="South Australia" />
      <div className="mm-trap" aria-hidden="true">
        <label>Company<input type="text" name="company" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="mm-two">
        <label>Parent name<input name="name" required maxLength={120} autoComplete="name" /></label>
        <label>Student first name<input name="student_first_name" required maxLength={120} autoComplete="off" /></label>
      </div>
      <div className="mm-two">
        <label>Email<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
        <label>Phone<input name="phone" type="tel" required maxLength={40} autoComplete="tel" /></label>
      </div>
      <div className="mm-two">
        <label>Year level in 2027
          <select name="year" required defaultValue="Year 12 in 2027">
            <option value="Year 12 in 2027">Year 12</option>
            <option value="Year 11 in 2027 (registering interest)">Year 11 (register interest)</option>
          </select>
        </label>
        <label>School<input name="school" required maxLength={160} autoComplete="off" /></label>
      </div>
      <label>Why medicine? (optional)<textarea name="message" rows={3} maxLength={1900} /></label>
      {status === 'error' && (
        <p className="mm-error" role="alert">That didn&apos;t send. Please try again, or email us at <a href="mailto:contact@titaniumtutoring.com">contact@titaniumtutoring.com</a>.</p>
      )}
      <SendButton className="mm-btn mm-gold" sending={status === 'sending'}>Send application</SendButton>
    </form>
  )
}
