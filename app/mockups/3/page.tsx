import Link from 'next/link'
import HeroCanvas from '../_components/HeroCanvas'
import ProgramTabs from '../_components/ProgramTabs'
import { quotes, phone } from '../_components/data'

export default function MockupThree() {
  return (
    <div className="mk">
      <section className="mk-hero">
        <HeroCanvas mode="symbols" />
        <div className="mk-hero-inner">
          <h1>We teach students how to work a problem out.</h1>
          <p className="mk-lead">
            Maths, science and English tutoring from Year 1 to Year 12, in Adelaide, Melbourne and online.
          </p>
          <div className="mk-actions">
            <Link href="/contact" className="mk-btn mk-btn-gold">Book a call</Link>
            <Link href="/programs" className="mk-btn mk-btn-ghost">See programs</Link>
          </div>
        </div>
      </section>

      <section className="mk-section">
        <div className="mk-wrap mk-center">
          <h2>How a lesson works</h2>
          <p>Every lesson follows the four steps from George Pólya’s <cite>How to Solve It</cite>. Here they are on a Year 10 question.</p>
          <div className="m3-sheet">
            <p className="m3-q">A rectangle is 3&nbsp;cm longer than it is wide. Its area is 40&nbsp;cm². How wide is it?</p>
            <ol className="m3-steps">
              <li>
                <h3>Understand</h3>
                <p>Say what you know and what you’re looking for before writing anything.</p>
                <div className="m3-work">length = width + 3<br />area = 40<br />find the width</div>
              </li>
              <li>
                <h3>Plan</h3>
                <p>Choose a method. Here, name the unknown and build an equation.</p>
                <div className="m3-work">let width = <i>w</i><br /><i>w</i>(<i>w</i> + 3) = 40</div>
              </li>
              <li>
                <h3>Execute</h3>
                <p>Carry it out carefully, one line at a time.</p>
                <div className="m3-work"><i>w</i>² + 3<i>w</i> − 40 = 0<br />(<i>w</i> + 8)(<i>w</i> − 5) = 0<br /><i>w</i> = 5 or <i>w</i> = −8</div>
              </li>
              <li>
                <h3>Reflect</h3>
                <p>Check the answer makes sense, and note what to do differently next time.</p>
                <div className="m3-work">a width can’t be −8<br />5 × 8 = 40 <span className="m3-tick" aria-label="correct">✓</span><br />width is 5&nbsp;cm</div>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className="mk-section mk-raise">
        <div className="mk-wrap">
          <h2>Programs</h2>
          <ProgramTabs />
        </div>
      </section>

      <section className="mk-section">
        <div className="mk-wrap">
          <h2>When it clicks</h2>
          <div className="m3-quotes">
            {[quotes.methods, quotes.amc].map(q => (
              <figure key={q.name} className="mk-quote">
                <p className="mk-quote-result">{q.badge}</p>
                <blockquote>{q.q}</blockquote>
                <figcaption>{q.name}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="mk-cta">
        <h2>Book a call</h2>
        <p>Tell us which subjects are hard right now. We’ll suggest a program and a tutor who knows them well.</p>
        <div className="mk-actions">
          <Link href="/contact" className="mk-btn mk-btn-gold">Book a call</Link>
          <a href={phone.href} className="mk-btn mk-btn-ghost">{phone.label}</a>
        </div>
      </section>
    </div>
  )
}
