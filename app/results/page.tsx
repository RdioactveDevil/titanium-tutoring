import Image from 'next/image'
import Link from 'next/link'
import ReviewWall from '../components/site/ReviewWall'
import { ClosingCall } from '../components/site/Sections'
import { pressPapers } from '../data/press'

const top = [
  { tone: 'gold', result: '99.95', label: 'Our top ATAR' },
  { tone: 'sky', result: '99.10', label: 'ATAR' },
  { tone: 'navy', result: 'Monash', label: 'Medicine' },
  { tone: 'navy', result: 'Bond', label: 'Medicine' },
  { tone: 'gold', result: 'Melbourne High', label: 'Selective entry' },
  { tone: 'sky', result: 'Suzanne Cory', label: 'Selective entry' },
]

export default function Results() {
  return (
    <main className="tt">
      <section className="tt-wrap tt-program-hero">
        <div>
          <h1><span>The results </span><span>are in.</span></h1>
          <p className="tt-lead">ATARs, medical offers, selective schools and scholarships, told by the students and parents behind them.</p>
          <div className="tt-actions">
            <Link href="/contact" className="tt-btn">Book a free call</Link>
            <a href="#reviews" className="tt-btn tt-btn-line">Read the reviews</a>
          </div>
        </div>
        <ul className="tt-tiles tt-tiles-text">
          {top.map((t) => <li key={t.result} className={`tt-tile tt-tone-${t.tone}`}><b className={t.result.startsWith('99') ? 'is-score' : undefined}>{t.result}</b><span>{t.label}</span></li>)}
        </ul>
      </section>

      <section className="tt-band-sky" id="reviews">
        <div className="tt-wrap tt-stack">
          <h2 className="tt-h2">In their words</h2>
          <ReviewWall />
        </div>
      </section>

      <section className="tt-wrap tt-news" id="news">
        <a href="/press/advertiser.png" target="_blank" rel="noopener noreferrer" className="tt-clipping">
          <Image src="/press/advertiser.png" alt="Full-page story in The Advertiser, 29 January 2025, headlined Catch-up with a tutor. Opens the full page." width={1112} height={1317} sizes="(max-width: 960px) 90vw, 560px" />
        </a>
        <div>
          <h2 className="tt-h2">The papers asked. We answered.</h2>
          <figure>
            <blockquote>“Tutoring is most effective when goal-driven such as preparing for scholarship exams, selective school entry or maximising ATAR scores.”</blockquote>
            <figcaption><b>Adhyayan Verma</b>, Titanium Tutoring, 29 January 2025</figcaption>
          </figure>
          <ul className="tt-papers">
            {pressPapers.map((p) => (
              <li key={p.name}>
                <b>{p.name}</b>
                <a href={p.print} target="_blank" rel="noopener noreferrer" aria-label={`${p.name}, in print`}>In print</a>
                <a href={p.online} target="_blank" rel="noopener noreferrer" aria-label={`${p.name}, online`}>Online</a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ClosingCall heading="Yours is next." body="Tell us the goal. We will tell you what it takes to get there, and you keep the plan either way." />
    </main>
  )
}
