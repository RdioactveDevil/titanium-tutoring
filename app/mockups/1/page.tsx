import Link from 'next/link'
import Image from 'next/image'
import HeroCanvas from '../_components/HeroCanvas'
import { programs, quotes, phone } from '../_components/data'

export default function MockupOne() {
  const picked = [quotes.atar, quotes.scholarship, quotes.medicine]
  return (
    <div className="mk">
      <section className="mk-hero">
        <HeroCanvas mode="network" />
        <div className="mk-hero-inner">
          <h1>Through hardships, to the stars.</h1>
          <p className="mk-lead">
            VCE, SACE, NAPLAN and selective-entry tutoring in Adelaide, Melbourne and online, from Year 1 to Year 12.
          </p>
          <div className="mk-actions">
            <Link href="/contact" className="mk-btn mk-btn-gold">Book a call</Link>
            <Link href="/programs" className="mk-btn mk-btn-ghost">See programs</Link>
          </div>
          <p className="mk-hero-note">
            As featured in <strong>The Advertiser</strong>, <strong>Herald Sun</strong>, <strong>The Daily Telegraph</strong> and <strong>The Courier-Mail</strong>
          </p>
        </div>
      </section>

      <section className="mk-section mk-raise">
        <div className="mk-wrap mk-center">
          <h2>Programs</h2>
          <p>From Year 1 to Year 12, plus entry exams and medical school admissions.</p>
          <div className="m1-programs">
            {programs.map(p => (
              <Link key={p.href} href={p.href} className="m1-program">
                <h3>{p.name}</h3>
                <span className="m1-program-years">{p.years}</span>
                <p>{p.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mk-section">
        <div className="mk-wrap m1-why">
          <Image src="/lecture.jpg" alt="A Titanium tutor working through an exam question with a class" width={1200} height={900} sizes="(max-width: 800px) 100vw, 560px" />
          <div>
            <h2>Who teaches</h2>
            <p>
              Qualified teachers, university lecturers and subject specialists. Each student is matched to a tutor by
              subject and goal, and starts with a look at exactly where they’re losing marks.
            </p>
            <p>
              Every lesson follows George Pólya’s four steps: understand the problem, make a plan, carry it out, then
              look back and check.
            </p>
            <Link href="/about" className="mk-link">About the team</Link>
          </div>
        </div>
      </section>

      <section className="mk-section mk-raise">
        <div className="mk-wrap mk-center">
          <h2>What families say</h2>
          <div className="m1-quotes">
            {picked.map(q => (
              <figure key={q.name} className="mk-quote">
                <p className="mk-quote-result">{q.badge}</p>
                <blockquote>{q.q}</blockquote>
                <figcaption>{q.name}</figcaption>
              </figure>
            ))}
          </div>
          <Link href="/results" className="mk-link" style={{ marginTop: 40 }}>Read all results</Link>
        </div>
      </section>

      <section className="mk-cta">
        <h2>Not sure where to start?</h2>
        <p>Tell us your child’s year level, subjects and goal. We’ll suggest a program and a tutor.</p>
        <div className="mk-actions">
          <Link href="/contact" className="mk-btn mk-btn-gold">Book a call</Link>
          <a href={phone.href} className="mk-btn mk-btn-ghost">{phone.label}</a>
        </div>
      </section>
    </div>
  )
}
