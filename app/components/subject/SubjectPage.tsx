import localFont from 'next/font/local'
import Image from 'next/image'
import Link from 'next/link'
import Icon from '@/app/programs/medmaxxers/Icon'
import type { Subject } from '@/app/data/subjects/types'
import ScoreRail from './ScoreRail'
import TopicFolders from './TopicFolders'
import './subject.css'

const hand = localFont({ src: '../../programs/medmaxxers/fonts/caveat-latin-wght-normal.woff2', weight: '400 700', variable: '--sj-hand', preload: false })

const SITE = 'https://titaniumtutoring.com.au'
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']

const span = ({ from, to }: { from: number; to: number }) => ({
  left: `${(from / months.length) * 100}%`,
  width: `${((to - from) / months.length) * 100}%`,
})

function structuredData(s: Subject) {
  const crumbs = [['Home', '/'], ['Programs', '/programs'], ['High School', '/programs/high-school'], [s.breadcrumb, s.path]]
  const course = { '@type': 'CourseInstance', courseWorkload: 'PT1H30M' }
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: s.name,
      description: s.meta.description,
      url: SITE + s.path,
      inLanguage: 'en-AU',
      educationalLevel: 'High School (Years 11–12)',
      teaches: s.teaches,
      provider: { '@type': 'EducationalOrganization', name: 'Titanium Tutoring', url: SITE },
      hasCourseInstance: [{ ...course, courseMode: 'online' }, { ...course, courseMode: 'onsite', location: s.region }],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: s.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ]
}

export default function SubjectPage({ subject: s }: { subject: Subject }) {
  const review = (
    <section className={s.founder ? 'sj-quote' : 'sj-quote sj-quote-big'} id="reviews">
      <div className="sj-in">
        <h2>{s.quote.headline}</h2>
        <figure>
          <blockquote>{s.quote.text}</blockquote>
          <figcaption><b>{s.quote.name}</b>, {s.quote.result}</figcaption>
        </figure>
      </div>
    </section>
  )

  return (
    <main className={`sj ${hand.variable}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(s)) }} />

      <section className="sj-hero sj-graph">
        <div className="sj-in">
          <div className="sj-intro">
            <h1>{s.name}</h1>
            <p className="sj-promise">{s.promise.first}<br /><span>{s.promise.before} <mark>{s.promise.mark}</mark> {s.promise.after}</span></p>
            <p className="sj-classes">{s.classes}</p>
            <div className="sj-actions">
              <Link href="/contact" className="sj-btn">Book a free call</Link>
              <a href="#included" className="sj-btn sj-btn-line">See what you get</a>
            </div>
          </div>
          <div className="sj-photo">
            <div>
              <Image src={s.photo.src} alt={s.photo.alt} width={1200} height={900} sizes="(max-width: 960px) 100vw, (max-width: 1640px) 46vw, 720px" loading="eager" fetchPriority="high" />
              {s.photo.pen && <svg viewBox="0 0 1200 900" aria-hidden="true">{s.photo.pen.map((d) => <path key={d} d={d} pathLength={1} />)}</svg>}
            </div>
            {s.photo.note && <p className="sj-note"><b>{s.photo.note[0]}</b>{s.photo.note[1]}</p>}
          </div>
        </div>
      </section>

      <section className="sj-results" id="results">
        <h2>{s.results.heading}</h2>
        <ScoreRail items={s.results.items} />
      </section>

      <section className="sj-paper" id="included">
        <div className="sj-in">
          <h2>{s.features.heading}</h2>
          <div className="sj-features">
            {s.features.groups.map((g, i) => (
              <div key={g.title} className={`sj-g${i}`}>
                <h3>{g.title}</h3>
                <ul>{g.items.map((f) => <li key={f.title}><span><Icon name={f.icon} /></span>{f.title}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="topics">
        <div className="sj-in">
          <h2>{s.topics.heading}</h2>
          <TopicFolders folders={s.topics.folders} />
        </div>
      </section>

      {s.founder ? (
        <section className="sj-founder" id="founder">
          <div className="sj-in">
            <div className="sj-letter">
              <figure>
                <Image src="/medmaxxers/founder.webp" alt="Dr Adhyayan Verma, smiling, with a stethoscope around his neck" width={408} height={682} unoptimized />
                <figcaption>{s.founder.caption}</figcaption>
              </figure>
              <h2>{s.founder.heading}</h2>
              <p className="sj-opening">{s.founder.opening}</p>
              {s.founder.before.map((p) => <p key={p}>{p}</p>)}
              <p className="sj-said">{s.founder.said}</p>
              {s.founder.after.map((p) => <p key={p}>{p}</p>)}
              <p className="sj-end">{s.founder.end}</p>
              <p className="sj-sign">Adhyayan</p>
              <p className="sj-who"><b>Dr Adhyayan Verma, MD</b>Founder, Titanium Tutoring</p>
            </div>
          </div>
        </section>
      ) : review}

      <section id="score">
        <div className="sj-in">
          <h2>{s.score.heading}</h2>
          <ul className="sj-score">
            {s.score.parts.map((p) => <li key={p.label} style={{ flexGrow: p.percent }}><b>{p.percent}%</b>{p.label}</li>)}
          </ul>
        </div>
      </section>

      {s.year && (
        <section className="sj-graph" id="year">
          <div className="sj-in">
            <h2>{s.year.heading[0]}<br />{s.year.heading[1]}</h2>
            <div className="sj-year">
              <div className="sj-chart">
                <div className="sj-months">{months.map((m) => <span key={m}>{m}</span>)}</div>
                {s.year.bars.map((b) => <div className="sj-row" key={b.label}><div style={span(b)}>{b.label}</div></div>)}
                <div className="sj-exams" style={span(s.year.exams)} />
              </div>
              <p>exams</p>
            </div>
          </div>
        </section>
      )}

      {s.founder && review}

      <section className="sj-faq" id="faq">
        <div className="sj-in">
          <h2>Before you call</h2>
          <div>{s.faqs.map((f, i) => <details key={f.q} open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
        </div>
      </section>

      <section className="sj-paper sj-closing">
        <div className="sj-in">
          <h2>{s.closing.heading}</h2>
          <p>{s.closing.body}</p>
          <Link href="/contact" className="sj-btn">Book a free call</Link>
        </div>
      </section>
    </main>
  )
}
