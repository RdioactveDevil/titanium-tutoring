'use client'
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import SendButton from '../components/SendButton'
import { sendEnquiry } from '../components/sendEnquiry'
import { goals } from './goals'

const years = ['Foundation / Prep', ...Array.from({ length: 10 }, (_, i) => `Year ${i + 1}`), 'VCE Year 11', 'VCE Year 12', 'SACE Year 11', 'SACE Year 12', 'Selective Entry Prep', 'NAPLAN']
const states = ['South Australia', 'Victoria', 'Other (Online)']

/**
 * Three short steps, contact details last. Every field stays in the form throughout, so one
 * submit sends them all. Field names must match enquiryFromForm in lib/office/enquiry.
 */
export default function EnquiryForm() {
  const router = useRouter()
  const form = useRef<HTMLFormElement>(null)
  const [step, setStep] = useState(0)
  const [goal, setGoal] = useState(0)
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle')
  const { quote, name, result } = goals[goal]

  function go(to: number) {
    setStep(to)
    requestAnimationFrame(() => {
      const box = form.current
      box?.querySelector<HTMLElement>(`[data-step="${to}"] h2`)?.focus({ preventScroll: true })
      if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start' })
    })
  }

  // The browser can't point at an empty field in a hidden step, so each step checks its own.
  const stepIsFilled = () =>
    [...form.current!.querySelectorAll<HTMLInputElement>(`[data-step="${step}"] :is(input,select,textarea)`)].every((f) => f.reportValidity())

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (status === 'sending' || !stepIsFilled()) return
    if (step < 2) return go(step + 1)
    const data = new FormData(e.currentTarget)
    data.set('subject', `${goals[goal].label}: ${data.get('subject')}`)
    setStatus('sending')
    if (await sendEnquiry(data)) router.push('/contact/thank-you')
    else setStatus('error')
  }

  const back = <button type="button" className="tt-btn tt-btn-line" onClick={() => go(step - 1)}>Back</button>

  return (
    <div className="tt-talk-grid">
      <form className="tt-talk-form" ref={form} method="post" noValidate onSubmit={submit}>
        <div className="tt-talk-bar" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className={i <= step ? 'is-on' : undefined} />)}</div>
        <p className="tt-sr" aria-live="polite">Step {step + 1} of 3</p>

        <div data-step="0" hidden={step !== 0}>
          <h2 className="tt-h2" id="goal-title" tabIndex={-1}>What are you hoping for?</h2>
          <div className="tt-goals" role="radiogroup" aria-labelledby="goal-title">
            {goals.map((g, i) => (
              <label key={g.label}>
                <input type="radio" name="goal" value={g.label} checked={i === goal} onChange={() => setGoal(i)} />
                <span>{g.label}</span>
              </label>
            ))}
          </div>
          <div className="tt-actions"><button type={step === 0 ? 'submit' : 'button'} className="tt-btn">Next</button></div>
        </div>

        <div data-step="1" hidden={step !== 1}>
          <h2 className="tt-h2" tabIndex={-1}>Where are they now?</h2>
          <div className="tt-form">
            <label>Year level
              <select name="year" required defaultValue=""><option value="">Choose a year</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
            </label>
            <label>State
              <select name="state" required defaultValue=""><option value="">Choose a state</option>{states.map((s) => <option key={s}>{s}</option>)}</select>
            </label>
            <label>School<input type="text" name="school" autoComplete="off" required /></label>
            <label>Subject or exam<input type="text" name="subject" placeholder="Methods, English, UCAT" autoComplete="off" required /></label>
            <label className="tt-form-wide">What’s been getting in the way? <i>(optional)</i><textarea name="message" rows={3} /></label>
          </div>
          <div className="tt-actions">{back}<button type={step === 1 ? 'submit' : 'button'} className="tt-btn">Next</button></div>
        </div>

        <div data-step="2" hidden={step !== 2}>
          <h2 className="tt-h2" tabIndex={-1}>Thanks. Who should we call?</h2>
          <div className="tt-form">
            <label>Your name<input type="text" name="name" autoComplete="name" required /></label>
            <label>Student’s first name <i>(optional)</i><input type="text" name="student_first_name" autoComplete="off" /></label>
            <label>Email<input type="email" name="email" autoComplete="email" required /></label>
            <label>Phone<input type="tel" name="phone" autoComplete="tel" required /></label>
          </div>
          <div className="tt-form-trap" aria-hidden="true">
            <label>Company<input type="text" name="company" tabIndex={-1} autoComplete="off" /></label>
          </div>
          <p>We’ll call within 24 hours to set a time. You keep the written plan, whatever you decide.</p>
          {status === 'error' && (
            <p className="tt-form-error" role="alert">That didn’t send. Please try again, or email <a href="mailto:contact@titaniumtutoring.com">contact@titaniumtutoring.com</a>.</p>
          )}
          <div className="tt-actions">{back}<SendButton className="tt-btn" sending={status === 'sending'}>Book your free call</SendButton></div>
        </div>
      </form>

      <figure className="tt-talk-quote" aria-live="polite">
        <p>Someone who wanted the same thing</p>
        <blockquote>{quote}</blockquote>
        <figcaption><b>{result}</b><span>{name}</span></figcaption>
      </figure>
    </div>
  )
}
