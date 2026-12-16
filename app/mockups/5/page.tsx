import Link from 'next/link'
import HeroCanvas from '../_components/HeroCanvas'
import { programs, quotes, phone } from '../_components/data'

// Each chart shows only the two points the family described: before and after.
const stories = [
  { title: 'Band 5 to Band 9', detail: 'NAPLAN numeracy, after two terms.', from: 'Band 5', to: 'Band 9', rise: 0.8, who: quotes.naplan.name },
  { title: 'Up two grades in six weeks', detail: 'Mathematical Methods exam scores.', from: 'Start', to: '+2 grades', rise: 0.5, who: quotes.methods.name },
  { title: 'UCAT 90th percentile', detail: 'Fourth sitting, the first with our program.', from: '3rd sitting', to: '90th', rise: 0.7, who: 'Medical applicant' },
]

const term = [
  { title: 'Find the gaps', body: 'Work out where the student is: strengths, gaps, and how they think about problems.' },
  { title: 'Make a plan', body: 'Decide which topics to drill and which methods to rehearse, in what order.' },
  { title: 'Weekly lessons', body: 'Lessons, worksheets and topic tests. The work is visible and the pace is measurable.' },
  { title: 'Review and adjust', body: 'Look at every result, change the plan, and repeat until the target is reached.' },
]

function Chart({ from, to, rise }: { from: string; to: string; rise: number }) {
  const x1 = 50, x2 = 270, y1 = 150, y2 = 150 - rise * 120
  return (
    <svg className="m5-chart" viewBox="0 0 320 180" role="img" aria-label={`From ${from} to ${to}`}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#081e6d" strokeWidth="2.5" />
      <circle cx={x1} cy={y1} r="6" fill="#faf6ee" stroke="#081e6d" strokeWidth="2.5" />
      <circle cx={x2} cy={y2} r="7" fill="#f3be43" stroke="#081e6d" strokeWidth="2.5" />
      <text x={x1} y={y1 + 24} textAnchor="middle" fontSize="13" fill="#5f6785">{from}</text>
      <text x={x2} y={y2 - 16} textAnchor="middle" fontSize="14" fontWeight="600" fill="#081e6d">{to}</text>
    </svg>
  )
}

export default function MockupFive() {
  return (
    <div className="mk">
      <section className="mk-hero">
        <HeroCanvas mode="graph" />
        <div className="mk-hero-inner">
          <h1>Steady progress, from Year 1 to Year 12.</h1>
          <p className="mk-lead">
            VCE, SACE, NAPLAN, selective-entry and medical school tutoring in Adelaide, Melbourne and online.
          </p>
          <div className="mk-actions">
            <Link href="/contact" className="mk-btn mk-btn-gold">Book a call</Link>
            <Link href="/programs" className="mk-btn mk-btn-ghost">See programs</Link>
          </div>
        </div>
      </section>

      <section className="mk-section">
        <div className="mk-wrap">
          <h2>Before and after</h2>
          <p className="mk-narrow">Three students, in their families’ words.</p>
          <div className="m5-stories">
            {stories.map(s => (
              <article key={s.title} className="m5-story">
                <Chart from={s.from} to={s.to} rise={s.rise} />
                <div className="m5-story-body">
                  <h3>{s.title}</h3>
                  <p>{s.detail}</p>
                  <p className="m5-who">{s.who}</p>
                </div>
              </article>
            ))}
          </div>
          <Link href="/results" className="mk-link" style={{ marginTop: 32 }}>Read all results</Link>
        </div>
      </section>

      <section className="mk-section mk-raise">
        <div className="mk-wrap">
          <h2>A term with us</h2>
          <ol className="m5-term">
            {term.map(s => (
              <li key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mk-section">
        <div className="mk-wrap">
          <h2>Programs</h2>
          <table className="m5-table">
            <tbody>
              {programs.map(p => (
                <tr key={p.href}>
                  <th scope="row"><Link href={p.href}>{p.name}</Link></th>
                  <td>{p.years}</td>
                  <td>{p.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mk-cta">
        <h2>Start with a call</h2>
        <p>Tell us where your child is now and where they want to be. We’ll suggest where to start.</p>
        <div className="mk-actions">
          <Link href="/contact" className="mk-btn mk-btn-gold">Book a call</Link>
          <a href={phone.href} className="mk-btn mk-btn-ghost">{phone.label}</a>
        </div>
      </section>
    </div>
  )
}
