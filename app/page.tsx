import Image from 'next/image'
import Link from 'next/link'
import Icon, { type IconName } from './components/site/Icon'
import { classPhoto } from './data/photos'
import { ClosingCall, ResultsBand, Reviews } from './components/site/Sections'

const results = [
  { result: '99.10', name: 'Priya S.' },
  { result: '98.55', name: 'Alex F.' },
  { result: '98.00', name: 'Grace L.' },
  { result: '97.85', name: 'Isabella S.' },
  { result: '97.20', name: 'Elise M.' },
  { result: '96.85', name: 'Jordan K.' },
  { result: '95.60', name: 'Daniel O.' },
  { result: '95.00', name: 'Rohan P.' },
  { result: 'Bond Medicine', name: 'Tanelle G.' },
  { result: 'Monash Medicine', name: 'Callum D.' },
  { result: 'Melbourne High', name: 'Ethan Z.' },
  { result: 'Suzanne Cory', name: 'William H.' },
]

const doors: { icon: IconName; tone: string; title: string; body: string; cta: string; href: string }[] = [
  { icon: 'methods', tone: 'gold', title: 'School tutoring', body: 'Weekly classes from primary school to Year 12, across VCE and SACE. We find the gaps, then close them.', cta: 'See school classes', href: '/programs' },
  { icon: 'english', tone: 'sky', title: 'Selective entry and scholarships', body: 'HAST, Suzanne Cory, Melbourne High and private school scholarships. We know what the markers want.', cta: 'See selective entry', href: '/programs/middle-school/hast-exam' },
  { icon: 'stethoscope', tone: 'navy', title: 'Medical admissions', body: 'UCAT, interviews and applications, guided by a doctor who has been through the process.', cta: 'See medical admissions', href: '/programs/medical-school-admissions' },
]

const steps = [
  ['Understand', 'We diagnose exactly where the student is losing marks.'],
  ['Plan', 'We choose which topics to drill, and in what order.'],
  ['Execute', 'Weekly sessions, worksheets and topic tests.'],
  ['Reflect', 'We review every result and adjust the plan.'],
]

const reviews = [
  { quote: 'My daughter had serious test anxiety. Her tutor built her confidence session by session, normalising mistakes as part of the learning process.', name: 'Parent of Amara K.', result: 'ATAR 90.65' },
  { quote: 'Before joining Titanium I was struggling with essays and tricky maths problems. My tutor broke things down step by step.', name: 'Jasmine M., student', result: 'Scholarship winner' },
  { quote: 'Within six weeks of joining Titanium my exam scores jumped two grades.', name: 'Jordan K., student', result: 'ATAR 96.85' },
  { quote: 'She was offered a place at her first-choice school and we honestly did not expect it to happen so quickly.', name: 'Parent of Lily D.', result: 'HAST, selective entry' },
  { quote: 'That first-hand experience of the process was absolutely invaluable.', name: 'Callum D., student', result: 'Monash Medicine' },
]

const subjects: { icon: IconName; title: string; body: string; courses: string[] }[] = [
  { icon: 'methods', title: 'Maths Methods', body: 'Functions, calculus, probability and statistics, with SAC and folio strategy.', courses: ['VCE', 'SACE'] },
  { icon: 'specialist', title: 'Specialist Maths', body: 'Proof, vectors and complex numbers, taught from first principles.', courses: ['VCE', 'SACE'] },
  { icon: 'chemistry', title: 'Chemistry', body: 'Atomic structure to organic chemistry, plus calculation technique.', courses: ['VCE', 'SACE'] },
  { icon: 'physics', title: 'Physics', body: 'Motion, electricity, waves and modern physics, solved step by step.', courses: ['VCE', 'SACE'] },
  { icon: 'biology', title: 'Biology', body: 'Cells, genetics and evolution, with investigation design built in.', courses: ['SACE'] },
  { icon: 'english', title: 'English', body: 'Essays and text analysis, in the structures markers reward.', courses: ['VCE', 'SACE'] },
]

const rolling = ['high achievers', '99+ ATARs', 'duxes']

export default function Home() {
  return (
    <main className="tt">
      <section className="tt-wrap tt-home-hero">
        <div>
          <h1>
            <span className="tt-sr">Tomorrow’s high achievers, 99+ ATARs and duxes are in tonight’s class.</span>
            <span aria-hidden="true" className="tt-roll-lines">
              <span>Tomorrow’s</span>
              <span className="tt-roll-box">
                {rolling.map((text, i) => <span key={text} className="tt-roll" style={{ animationDelay: `${i * 3 - 0.5}s` }}>{text}</span>)}
              </span>
              <span>are in tonight’s class.</span>
            </span>
          </h1>
          <p className="tt-lead">Strategy-driven and premium tutoring for Australian students who won’t settle for less.</p>
          <div className="tt-actions">
            <Link href="/contact" className="tt-btn">Book a free call</Link>
            <a href="#programs" className="tt-btn tt-btn-line">Find a program</a>
          </div>
        </div>
        <div className="tt-home-art">
          <Image src={classPhoto.src} alt={classPhoto.alt} width={1320} height={990} sizes="(max-width: 960px) 100vw, (max-width: 1640px) 46vw, 720px" style={{ objectPosition: classPhoto.position }} priority />
          <div className="tt-home-score"><b>99.95</b><span>Our top student ATAR.</span></div>
          <div className="tt-home-quote"><p>Her tutor built her confidence session by session.</p><span>Parent of Amara K.</span></div>
        </div>
      </section>

      <ResultsBand heading="How our students finish" items={results} />

      <section className="tt-wrap tt-doors" id="programs">
        <h2 className="tt-h2">Three ways up the mountain</h2>
        <div>
          {doors.map((d) => (
            <article key={d.title}>
              <div className={`tt-door-art tt-tone-${d.tone}`}><Icon name={d.icon} /></div>
              <h3>{d.title}</h3>
              <p>{d.body}</p>
              <Link href={d.href} className="tt-btn tt-btn-line">{d.cta}</Link>
            </article>
          ))}
        </div>
      </section>

      <section className="tt-method" id="method">
        <div className="tt-wrap">
          <Image src="/lecture.jpg" alt="A Titanium tutor explaining an exam question at a projector screen" width={1200} height={900} sizes="(max-width: 960px) 100vw, (max-width: 1640px) 46vw, 720px" />
          <div>
            <h2 className="tt-h2">We teach how to think, not what to memorise</h2>
            <ol>{steps.map(([name, body]) => <li key={name}><b>{name}</b><span>{body}</span></li>)}</ol>
            <p>The four steps come from George Pólya’s How to Solve It.</p>
            <Link href="/about" className="tt-btn tt-btn-navy">Read our story</Link>
          </div>
        </div>
      </section>

      <Reviews heading="Parents and students, in their words" items={reviews} />

      <section className="tt-wrap tt-subjects">
        <h2 className="tt-h2">Pick a subject</h2>
        <div>
          {subjects.map((s) => (
            <Link key={s.title} href="/programs/high-school#subjects" className="tt-tone-white">
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                <div>{s.courses.map((c) => <span key={c}>{c}</span>)}</div>
              </div>
              <Icon name={s.icon} />
            </Link>
          ))}
        </div>
      </section>

      <section className="tt-press">
        <div className="tt-wrap">
          <span>As featured in</span>
          {['The Advertiser', 'Herald Sun', 'The Daily Telegraph', 'The Courier-Mail'].map((n) => <b key={n}>{n}</b>)}
        </div>
      </section>

      <ClosingCall
        heading="One call. A clearer path."
        body="Tell us where your child is losing marks. We will tell you what we would do about it, and you keep the plan either way."
      />
    </main>
  )
}
