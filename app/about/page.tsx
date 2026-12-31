import Image from 'next/image'
import Link from 'next/link'
import { ClosingCall } from '../components/site/Sections'
import { classPhoto } from '../data/photos'
import { pressPapers } from '../data/press'

const story = [
  { when: 'Year 10', body: 'I moved here from Saudi Arabia, failed my first maths test and finished with a D. My teacher said I would barely pass Methods.' },
  { when: 'That summer', body: 'I learned every concept from every book I could find: American, British, Indian, Korean, Chinese, IB.' },
  { when: 'Year 11', body: 'I topped my cohort at a select-entry school. The friends I used to ask for help were now asking me.' },
  { when: 'Today', body: 'I’m a doctor, and I run the place I needed in Year 10.' },
]

const steps = [
  ['Understand', 'Work out what the question is really asking.'],
  ['Plan', 'Choose the method before touching the working.'],
  ['Execute', 'Carry it out, under time.'],
  ['Reflect', 'Find the mistake, name it, and don’t make it twice.'],
]

const years = [
  { title: 'Primary', body: 'Reading, writing and number skills, before gaps have time to grow.', href: '/programs/primary-school' },
  { title: 'Years 7 to 9', body: 'Algebra, geometry and essays, built properly the first time.', href: '/programs/middle-school' },
  { title: 'Years 10 to 12', body: 'VCE and SACE, taught to the way each one is marked.', href: '/programs/high-school' },
  { title: 'Medicine', body: 'UCAT, interviews and applications, guided by a doctor.', href: '/programs/medical-school-admissions' },
]

export default function About() {
  return (
    <main className="tt">
      <section className="tt-wrap tt-home-hero">
        <div>
          <h1>We’ve sat where you’re sitting.</h1>
          <p className="tt-lead">Titanium was started by someone who got a D in Year 10 maths, and went on to become a doctor.</p>
          <div className="tt-actions">
            <Link href="/contact" className="tt-btn">Book a free call</Link>
            <Link href="/results" className="tt-btn tt-btn-line">See our results</Link>
          </div>
        </div>
        <figure className="tt-founder-card">
          <Image src="/medmaxxers/founder.webp" alt="Dr Adhyayan Verma, smiling, with a stethoscope around his neck" width={408} height={682} priority />
          <figcaption><b>Dr Adhyayan Verma, MD</b><span>Founder</span></figcaption>
        </figure>
      </section>

      <section className="tt-band-navy">
        <div className="tt-wrap tt-stack">
          <h2 className="tt-h2">From a D to a doctor</h2>
          <ol className="tt-story">
            {story.map((s) => <li key={s.when}><h3>{s.when}</h3><p>{s.body}</p></li>)}
          </ol>
          <div><Link href="/programs/high-school/vce-methods#founder" className="tt-btn">Read Adhyayan’s letter</Link></div>
        </div>
      </section>

      <section className="tt-wrap tt-feature">
        <Image className="tt-feature-photo" src={classPhoto.src} alt={classPhoto.alt} width={1320} height={990} sizes="(max-width: 960px) 100vw, (max-width: 1640px) 46vw, 720px" style={{ objectPosition: classPhoto.position }} />
        <div>
          <h2 className="tt-h2">Tutors who know the exam</h2>
          <p className="tt-lead">Qualified teachers, university lecturers and subject specialists. We match each student to a tutor by subject and goal.</p>
          <figure>
            <blockquote>My tutor was a current university student who had sat the exact same exams three years earlier.</blockquote>
            <figcaption><b>Parent of Priya S.</b>, ATAR 99.10</figcaption>
          </figure>
        </div>
      </section>

      <section className="tt-method">
        <div className="tt-wrap">
          <div>
            <h2 className="tt-h2">Four steps. Every question.</h2>
            <p className="tt-lead">It comes from George Pólya’s How to Solve It, and it works on an essay as well as an integral.</p>
          </div>
          <div><ol>{steps.map(([name, body]) => <li key={name}><b>{name}</b><span>{body}</span></li>)}</ol></div>
        </div>
      </section>

      <section className="tt-wrap tt-timing tt-timing-links">
        <h2 className="tt-h2">Start from any year</h2>
        <div>
          {years.map((y) => <Link key={y.title} href={y.href}><h3>{y.title}</h3><p>{y.body}</p></Link>)}
        </div>
      </section>

      <section className="tt-press">
        <div className="tt-wrap">
          <Link href="/results#news">As featured in</Link>
          {pressPapers.map((p) => <b key={p.name}>{p.name}</b>)}
        </div>
      </section>

      <ClosingCall heading="Come and ask us anything." body="Tell us where your child is now and where they want to be. The call is free, and you keep the plan either way." />
    </main>
  )
}
