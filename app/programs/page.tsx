import Image from 'next/image'
import Link from 'next/link'
import Icon, { type IconName } from '../components/site/Icon'
import { ClosingCall, Reviews } from '../components/site/Sections'
import { classPhoto } from '../data/photos'

const SITE = 'https://titaniumtutoring.com.au'

const stages: { icon: IconName; tone: string; title: string; years: string; body: string; href: string }[] = [
  { icon: 'blocks', tone: 'gold', title: 'Primary school', years: 'Years 1 to 6', body: 'Maths, English and writing, starting from what was missed.', href: '/programs/primary-school' },
  { icon: 'shapes', tone: 'sky', title: 'Middle school', years: 'Years 7 to 9', body: 'Close the gaps now, before they cost marks in senior school.', href: '/programs/middle-school' },
  { icon: 'methods', tone: 'navy', title: 'High school', years: 'Years 10 to 12', body: 'VCE and SACE, taught to your study design and your exams.', href: '/programs/high-school' },
]

const goals = [
  { title: 'Selective entry and HAST', body: 'Selective schools and scholarships in SA and Victoria.', href: '/programs/middle-school/hast-exam' },
  { title: 'NAPLAN', body: 'Years 3, 5, 7 and 9, with no surprises on the day.', href: '/programs/naplan' },
  { title: 'Exam strategy', body: 'For students who know it but don’t get the score.', href: '/programs/exam-strategy' },
  { title: 'Medical admissions', body: 'UCAT, applications and interviews, led by a doctor.', href: '/programs/medical-school-admissions' },
  { title: 'UCAT preparation', body: 'All four subtests, on the clock from day one.', href: '/programs/medical-school-admissions/ucat-preparation' },
  { title: 'MedMaxxers', body: 'Methods, Chemistry and UCAT in one Year 12 group, SA.', href: '/programs/medmaxxers' },
]

const hs = '/programs/high-school'
const subjects: { icon: IconName; title: string; course: string; href: string }[] = [
  { icon: 'methods', title: 'Maths Methods', course: 'VCE', href: `${hs}/vce-methods` },
  { icon: 'methods', title: 'Maths Methods', course: 'SACE', href: `${hs}/sace-methods` },
  { icon: 'chemistry', title: 'Chemistry', course: 'SACE', href: `${hs}/sace-chemistry` },
  { icon: 'physics', title: 'Physics', course: 'SACE', href: `${hs}/sace-physics` },
  { icon: 'biology', title: 'Biology', course: 'SACE', href: `${hs}/sace-biology` },
  { icon: 'english', title: 'English', course: 'SACE', href: `${hs}/sace-english` },
]

const reviews = [
  { quote: 'My daughter went from a B student to finishing in the top five of her cohort.', name: 'Parent of Elise M.', result: 'ATAR 97.20' },
  { quote: 'I was behind in maths and really worried going into Year 7 NAPLAN. My teacher could not believe the improvement.', name: 'Jacob L., student', result: 'NAPLAN Band 9, numeracy' },
  { quote: 'She was offered a place at her first-choice school and we honestly did not expect it to happen so quickly.', name: 'Parent of Lily D.', result: 'HAST, selective entry' },
  { quote: 'Titanium taught me a pacing strategy that completely changed how I approach exam conditions.', name: 'Liam F., student', result: 'ATAR 92.40' },
  { quote: 'Titanium helped me with every layer of the medical admissions process. I am starting my degree this year.', name: 'Zara A., student', result: 'Medical school offer' },
]

const structuredData = [
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', '/'], ['Programs', '/programs']].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Titanium Tutoring programs',
    url: `${SITE}/programs`,
    itemListElement: [...stages, ...goals].map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.title, url: SITE + p.href })),
  },
]

export default function Programs() {
  return (
    <main className="tt">
      {structuredData.map((data) => (
        <script key={data['@type']} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
      ))}

      <section className="tt-wrap tt-home-hero">
        <div>
          <h1>Pick your finish line.</h1>
          <p className="tt-lead">Tutoring from Year 1 to Year 12, for selective entry, and for medicine. In person in Adelaide and Melbourne, and online across Australia.</p>
          <div className="tt-actions">
            <Link href="/contact" className="tt-btn">Book a free call</Link>
            <a href="#years" className="tt-btn tt-btn-line">Find your year</a>
          </div>
        </div>
        <div className="tt-home-art">
          <Image src={classPhoto.src} alt={classPhoto.alt} width={1320} height={990} sizes="(max-width: 960px) 100vw, (max-width: 1640px) 46vw, 720px" style={{ objectPosition: classPhoto.position }} priority />
        </div>
      </section>

      <section className="tt-wrap tt-doors" id="years">
        <h2 className="tt-h2">What year are you in?</h2>
        <div>
          {stages.map((s) => (
            <article key={s.title}>
              <div className={`tt-door-art tt-tone-${s.tone}`}><Icon name={s.icon} /></div>
              <h3>{s.title}</h3>
              <p><b>{s.years}.</b> {s.body}</p>
              <Link href={s.href} className="tt-btn tt-btn-line">See {s.title.toLowerCase()}</Link>
            </article>
          ))}
        </div>
      </section>

      <section className="tt-wrap tt-timing tt-timing-links tt-six">
        <h2 className="tt-h2">Or is there one big test?</h2>
        <div>
          {goals.map((g) => <Link key={g.href} href={g.href}><h3>{g.title}</h3><p>{g.body}</p></Link>)}
        </div>
      </section>

      <section className="tt-wrap tt-subjects">
        <h2 className="tt-h2">Straight to your subject</h2>
        <div>
          {subjects.map((s) => (
            <Link key={s.href} href={s.href} className="tt-tone-white">
              <div><h3>{s.title}</h3><div><span>{s.course}</span></div></div>
              <Icon name={s.icon} />
            </Link>
          ))}
        </div>
        <p className="tt-lead">Specialist Maths, and VCE English, Chemistry and Physics, are on the <Link href={`${hs}#subjects`}>high school page</Link>.</p>
      </section>

      <Reviews heading="From every year level" items={reviews} />

      <ClosingCall heading="Not sure which one?" body="Tell us the year level and the goal. We will tell you where we would start, even if it is not with us." />
    </main>
  )
}
