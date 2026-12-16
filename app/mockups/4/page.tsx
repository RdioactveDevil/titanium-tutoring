import Link from 'next/link'
import Image from 'next/image'
import HeroCanvas from '../_components/HeroCanvas'
import YearFinder from '../_components/YearFinder'
import { quotes, phone } from '../_components/data'

export default function MockupFour() {
  return (
    <div className="mk">
      <section className="mk-hero">
        <HeroCanvas mode="orbits" />
        <div className="mk-hero-inner">
          <h1>Through hardships, to the stars.</h1>
          <p className="mk-lead" style={{ marginBottom: 0 }}>
            Tutoring from Year 1 to Year 12 in Adelaide, Melbourne and online.
          </p>
          <YearFinder />
        </div>
      </section>

      <section className="mk-section">
        <div className="mk-wrap">
          <h2>Three things every student gets</h2>
          <div className="m4-cols">
            <div>
              <h3>A plan of their own</h3>
              <p>We start by finding exactly where marks are being lost, then decide what to work on and in what order.</p>
            </div>
            <div>
              <h3>The same method every lesson</h3>
              <p>Understand the problem, plan, carry it out, check it. George Pólya’s four steps, used on every question.</p>
            </div>
            <div>
              <h3>Practice between lessons</h3>
              <p>VCE and SACE students can use GradeFarm, our practice app, which brings back the questions they got wrong.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="m4-band">
        <Image src="/lecture.jpg" alt="" width={2000} height={1500} sizes="100vw" />
        <figure>
          <blockquote>“{quotes.scholarship.q}”</blockquote>
          <figcaption>{quotes.scholarship.name}, {quotes.scholarship.badge}</figcaption>
        </figure>
      </section>

      <section className="mk-section mk-raise">
        <div className="mk-wrap m4-press">
          <Link href="/results" className="m4-clip">
            <Image src="/press/advertiser.png" alt="Clipping from The Advertiser, 29 January 2025: Catch-up with a tutor" width={1112} height={1317} sizes="340px" />
          </Link>
          <div>
            <h2>In the papers</h2>
            <p>
              In January 2025 the back-to-school feature “Catch-up with a tutor” asked our co-founder how parents can
              tell if a child needs a tutor, and when to start. It ran in The Advertiser, the Herald Sun, The Daily
              Telegraph and The Courier-Mail.
            </p>
            <Link href="/results" className="mk-link">See the clippings</Link>
          </div>
        </div>
      </section>

      <section className="mk-cta">
        <h2>Talk to us first</h2>
        <p>A short call about your child’s subjects and goals. We’ll suggest a program and a tutor.</p>
        <div className="mk-actions">
          <Link href="/contact" className="mk-btn mk-btn-gold">Book a call</Link>
          <a href={phone.href} className="mk-btn mk-btn-ghost">{phone.label}</a>
        </div>
      </section>
    </div>
  )
}
