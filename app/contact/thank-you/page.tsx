import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Thank You — We\'ll Be in Touch',
  description: 'Your enquiry has been received. We will reach out within 24 hours to arrange your free strategy call.',
  robots: { index: false },
  alternates: { canonical: '/contact/thank-you' },
}

const next = [
  ['We call you', 'Within 24 hours, to set a time that suits your family.'],
  ['We talk', 'Where your child is now, and where they want to be.'],
  ['You get a plan', 'In writing. Yours to keep, whatever you decide.'],
]

export default function ThankYou() {
  return (
    <main className="tt">
      <section className="tt-band-sky tt-contact">
        <div className="tt-wrap">
          <div>
            <h1>Got it. Talk soon.</h1>
            <p className="tt-lead">Your details are with us. If it’s urgent, call <a href="tel:+61456753747">0456 753 747</a>.</p>
            <div className="tt-actions">
              <Link href="/results" className="tt-btn">See our results</Link>
              <Link href="/programs" className="tt-btn tt-btn-line">Browse programs</Link>
            </div>
          </div>
          <div className="tt-form">
            <h2 className="tt-h2 tt-form-wide">What happens next</h2>
            <ol className="tt-next tt-form-wide">{next.map(([name, body]) => <li key={name}><b>{name}</b><span>{body}</span></li>)}</ol>
          </div>
        </div>
      </section>
    </main>
  )
}
