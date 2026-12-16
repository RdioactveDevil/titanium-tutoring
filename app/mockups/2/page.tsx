import Link from 'next/link'
import HeroCanvas from '../_components/HeroCanvas'
import { namedStars, programs, quotes, resultGroups, phone } from '../_components/data'

export default function MockupTwo() {
  return (
    <div className="mk">
      <section className="mk-hero">
        <HeroCanvas mode="stars" stars={namedStars} />
        <div className="mk-hero-inner">
          <h1>Every gold star here is one of our students.</h1>
          <p className="mk-lead">
            <span className="mk-hint-mouse">Point at one</span><span className="mk-hint-touch">Tap one</span> to see where they ended up. We tutor from Year 1 to Year 12, in Adelaide, Melbourne and online.
          </p>
          <div className="mk-actions">
            <Link href="/contact" className="mk-btn mk-btn-gold">Book a call</Link>
            <Link href="/results" className="mk-btn mk-btn-ghost">See all results</Link>
          </div>
          <ul className="mk-sr">
            {namedStars.map(s => <li key={s.name}>{s.name}: {s.result}</li>)}
          </ul>
        </div>
      </section>

      <section className="mk-section">
        <div className="mk-wrap">
          <h2>Where our students ended up</h2>
          <p className="mk-narrow">A selection of results from students in Adelaide and Melbourne.</p>
          <div className="m2-register">
            {resultGroups.map(g => (
              <div key={g.heading}>
                <h3>{g.heading}</h3>
                <ul>{g.items.map(item => <li key={item}>{item}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mk-section mk-raise">
        <figure className="m2-feature">
          <blockquote>“{quotes.naplan.q}”</blockquote>
          <figcaption><strong>{quotes.naplan.name}</strong>, {quotes.naplan.badge}</figcaption>
        </figure>
      </section>

      <section className="mk-section">
        <div className="mk-wrap">
          <h2>Programs</h2>
          <ul className="m2-programs">
            {programs.map(p => (
              <li key={p.href}>
                <Link href={p.href}>
                  <h3>{p.name}<span className="m2-years">{p.years}</span></h3>
                  <p>{p.desc}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mk-cta">
        <h2>Your child could be next on this list</h2>
        <p>Book a call and tell us where they are now and where they’d like to be.</p>
        <div className="mk-actions">
          <Link href="/contact" className="mk-btn mk-btn-gold">Book a call</Link>
          <a href={phone.href} className="mk-btn mk-btn-ghost">{phone.label}</a>
        </div>
      </section>
    </div>
  )
}
