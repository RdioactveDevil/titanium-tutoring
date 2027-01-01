import Link from 'next/link'
import Icon, { type IconName } from '../components/site/Icon'
import { ClosingCall } from '../components/site/Sections'

const SITE = 'https://titaniumtutoring.com.au'
const GUIDE = '/downloads/Titanium-Tutoring-Medicine-Student-Guide-2026.pdf'
const ERROR_LOG = '/downloads/UCAT-Error-Log-Titanium-Tutoring.xlsx'

const tools: { icon: IconName; tone: string; title: string; body: string; cta: string; href: string }[] = [
  { icon: 'test', tone: 'gold', title: 'Report card decoder', body: 'A school report in plain English, with what to work on first.', cta: 'Decode a report', href: '/decoder' },
  { icon: 'bars', tone: 'sky', title: 'Selection score decoder', body: 'See how each medical school weighs your ATAR, UCAT and interview.', cta: 'See your score', href: '/resources/selection-score-decoder' },
  { icon: 'flame', tone: 'navy', title: 'UCAT Gauntlet', body: 'Six questions on the real UCAT clock. Can you keep up?', cta: 'Start the clock', href: '/resources/ucat-gauntlet' },
  { icon: 'bubble', tone: 'blue', title: 'MMI simulator', body: 'Answer one interview station out loud, then see what assessors mark.', cta: 'Pick a station', href: '/resources/mmi-simulator' },
]

const guides = [
  { title: 'SACE Methods investigation', body: 'What each section needs, and how long it can be.', href: '/resources/sace-investigation-guide' },
  { title: 'HAST exam', body: 'What selective entry tests, in SA and Victoria.', href: '/programs/middle-school/hast-exam' },
  { title: 'UCAT subtests', body: 'All four, and how to approach each one.', href: '/programs/medical-school-admissions/ucat-preparation' },
  { title: 'Exam technique', body: 'For students who know it but don’t get the score.', href: '/programs/exam-strategy' },
]

const hs = '/programs/high-school'
const subjects: { icon: IconName; title: string; href: string }[] = [
  { icon: 'methods', title: 'Maths Methods', href: `${hs}/sace-methods` },
  { icon: 'chemistry', title: 'Chemistry', href: `${hs}/sace-chemistry` },
  { icon: 'physics', title: 'Physics', href: `${hs}/sace-physics` },
  { icon: 'biology', title: 'Biology', href: `${hs}/sace-biology` },
  { icon: 'english', title: 'English', href: `${hs}/sace-english` },
]

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'], ['Free resources', '/resources']].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
}

export default function Resources() {
  return (
    <main className="tt">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />

      <section className="tt-wrap tt-page-hero">
        <h1>Try it before you call us</h1>
        <p className="tt-lead">Free tools, guides and downloads, built by our tutors.</p>
      </section>

      <section className="tt-wrap tt-doors tt-doors-four">
        <h2 className="tt-sr">Tools</h2>
        <div>
          {tools.map((t) => (
            <article key={t.href}>
              <div className={`tt-door-art tt-tone-${t.tone}`}><Icon name={t.icon} /></div>
              <h3>{t.title}</h3>
              <p>{t.body}</p>
              <Link href={t.href} className="tt-btn tt-btn-line">{t.cta}</Link>
            </article>
          ))}
        </div>
      </section>

      <section className="tt-band-navy">
        <div className="tt-wrap tt-download">
          <div>
            <h2 className="tt-h2">How to get into medicine in Australia</h2>
            <p className="tt-lead">Fourteen pages: every pathway, the UCAT, the interview, a year by year timeline, and a plan B.</p>
            <a href={GUIDE} target="_blank" rel="noopener" className="tt-btn">Open the guide (PDF)</a>
          </div>
          <div>
            <h3>UCAT error log</h3>
            <p>Log every mistake and it shows you which subtest is costing you.</p>
            <a href={ERROR_LOG} download className="tt-btn tt-btn-ghost">Download for Excel</a>
          </div>
        </div>
      </section>

      <section className="tt-wrap tt-timing tt-timing-links tt-guides">
        <h2 className="tt-h2">Guides</h2>
        <div>{guides.map((g) => <Link key={g.href} href={g.href}><h3>{g.title}</h3><p>{g.body}</p></Link>)}</div>
      </section>

      <section className="tt-wrap tt-subjects">
        <h2 className="tt-h2">SACE, subject by subject</h2>
        <div>
          {subjects.map((s) => (
            <Link key={s.href} href={s.href} className="tt-tone-white">
              <div><h3>{s.title}</h3><div><span>Stage 2</span></div></div>
              <Icon name={s.icon} />
            </Link>
          ))}
          <Link href="/blog" className="tt-tone-white"><div><h3>Articles</h3><div><span>Blog</span></div></div><Icon name="pencil" /></Link>
        </div>
      </section>

      <ClosingCall heading="Ready for a real plan?" body="Tell us the year level and the goal. We will tell you where we would start, even if it is not with us." />
    </main>
  )
}
