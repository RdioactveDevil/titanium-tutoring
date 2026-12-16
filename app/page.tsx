import Link from 'next/link'
import Image from 'next/image'
import { testimonials } from './data/testimonials'
import './home.css'

const honourBoard = [
  { name: 'Alex Fazzioni', result: 'ATAR 98.55' },
  { name: 'Isabella Santos', result: 'ATAR 97.85' },
  { name: 'Jordan Kaur', result: 'ATAR 96.85' },
  { name: 'Tanelle Galea', result: 'Bond Medicine' },
  { name: 'Ethan Zhou', result: 'Melbourne High' },
  { name: 'Anika Patel', result: "Mac.Rob Girls' High" },
  { name: 'Mei Lin', result: 'Scholarship, top award' },
  { name: 'Kevin Zhao', result: 'AMC Distinction' },
  { name: "Sean O'Brien", result: 'State Maths Olympiad' },
]

const programGroups = [
  {
    heading: 'By year level',
    items: [
      { href: '/programs/primary-school', name: 'Primary school', years: 'Years 1–6', desc: 'Reading, writing and maths foundations, plus early selective-entry preparation.' },
      { href: '/programs/middle-school', name: 'Middle school', years: 'Years 7–9', desc: 'Maths and English, and the essay-writing program for Years 6 to 8.' },
      { href: '/programs/high-school', name: 'VCE and SACE', years: 'Years 10–12', desc: 'Maths Methods, Physics, Chemistry, Biology and English, taught to each study design.' },
    ],
  },
  {
    heading: 'Exams and entry',
    items: [
      { href: '/programs/middle-school/hast-exam', name: 'Selective entry and scholarships', years: 'HAST and school exams', desc: 'Weekly classes for Suzanne Cory, Melbourne High, Mac.Rob and private-school scholarships.' },
      { href: '/programs/naplan', name: 'NAPLAN', years: 'Years 3, 5, 7 and 9', desc: 'Numeracy and literacy skills that carry on into high school.' },
      { href: '/programs/exam-strategy', name: 'Maths competitions', years: 'AMC and olympiad', desc: 'Problem-solving beyond the school syllabus, for students who want harder maths.' },
      { href: '/programs/medical-school-admissions', name: 'Medical school admissions', years: 'UCAT and interviews', desc: 'UCAT practice, mock MMIs and application planning with a current medical student.' },
    ],
  },
]

const quoteSource = (badge: string) => testimonials.find(t => t.badge === badge)!
const quotes = [quoteSource('NAPLAN Band 9'), quoteSource('ATAR 98.55'), quoteSource('Bond University Medicine')]

export default function Home() {
  return (
    <div className="home">
      <section className="h-hero">
        <div className="h-hero-inner">
          <div className="h-hero-copy">
            <h1>Tutoring from primary school to Year 12, in Adelaide, Melbourne and online</h1>
            <p className="h-hero-lead">
              Weekly classes and one-on-one lessons for VCE and SACE, selective-entry and scholarship exams,
              NAPLAN, maths competitions and medical school entry.
            </p>
            <div className="h-hero-actions">
              <Link href="/contact" className="h-btn h-btn-gold">Book a call</Link>
              <Link href="/programs" className="h-btn h-btn-outline">See programs</Link>
            </div>
            <p className="h-hero-phone">
              Or ring us on <a href="tel:+61456753747">0456 753 747</a>
            </p>
          </div>

          <figure className="h-board">
            <div className="h-board-frame">
              <p className="h-board-motto">Per Aspera Ad Astra</p>
              <ol className="h-board-list">
                {honourBoard.map((row, i) => (
                  <li key={row.name} style={{ '--i': i } as React.CSSProperties}>
                    <span className="h-board-name">{row.name}</span>
                    <span className="h-board-result">{row.result}</span>
                  </li>
                ))}
              </ol>
            </div>
            <figcaption>
              Some of our students and where they ended up. <Link href="/results">Read their stories</Link>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="h-press" aria-labelledby="press-heading">
        <div className="h-wrap h-press-inner">
          <Link href="/results" className="h-clipping">
            <Image
              src="/press/advertiser.png"
              alt="Clipping from The Advertiser, 29 January 2025: Catch-up with a tutor"
              width={1112}
              height={1317}
              sizes="(max-width: 700px) 90vw, 420px"
            />
          </Link>
          <div className="h-press-text">
            <h2 id="press-heading">In the papers</h2>
            <p>
              In January 2025 the back-to-school feature &ldquo;Catch-up with a tutor&rdquo; asked our co-founder how
              parents can tell if a child needs a tutor, and when to start.
            </p>
            <p className="h-press-papers">
              Printed in The Advertiser, the Herald Sun, The Daily Telegraph and The Courier-Mail.
            </p>
            <Link href="/results" className="h-link">See the clippings</Link>
          </div>
        </div>
      </section>

      <section className="h-programs" aria-labelledby="programs-heading">
        <div className="h-wrap h-programs-inner">
          <div className="h-programs-intro">
            <h2 id="programs-heading">Programs</h2>
            <p>
              Most students come once a week, in a small class or one-on-one. Tell us the year level and the goal,
              and we&apos;ll suggest where to start.
            </p>
          </div>
          <div className="h-programs-lists">
            {programGroups.map(group => (
              <div key={group.heading} className="h-program-group">
                <h3>{group.heading}</h3>
                <ul>
                  {group.items.map(item => (
                    <li key={item.name}>
                      <Link href={item.href} className="h-program">
                        <span className="h-program-name">{item.name}</span>
                        <span className="h-program-years">{item.years}</span>
                        <span className="h-program-desc">{item.desc}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="h-method" aria-labelledby="method-heading">
        <div className="h-wrap">
          <div className="h-method-head">
            <h2 id="method-heading">How a lesson works</h2>
            <p>
              Every lesson follows the four steps from George Pólya&apos;s <cite>How to Solve It</cite>. Here they
              are on a Year 10 question.
            </p>
          </div>

          <div className="h-sheet">
            <p className="h-sheet-q">
              A rectangle is 3&nbsp;cm longer than it is wide. Its area is 40&nbsp;cm². How wide is it?
            </p>
            <ol className="h-steps">
              <li>
                <h3>Understand</h3>
                <p>Say what you know and what you&apos;re looking for before writing anything.</p>
                <div className="h-work">
                  length = width + 3<br />
                  area = 40<br />
                  find the width
                </div>
              </li>
              <li>
                <h3>Plan</h3>
                <p>Choose a method. Here, name the unknown and build an equation.</p>
                <div className="h-work">
                  let width = <i>w</i><br />
                  <i>w</i>(<i>w</i> + 3) = 40
                </div>
              </li>
              <li>
                <h3>Execute</h3>
                <p>Carry it out carefully, one line at a time.</p>
                <div className="h-work">
                  <i>w</i>² + 3<i>w</i> − 40 = 0<br />
                  (<i>w</i> + 8)(<i>w</i> − 5) = 0<br />
                  <i>w</i> = 5 or <i>w</i> = −8
                </div>
              </li>
              <li>
                <h3>Reflect</h3>
                <p>Check the answer makes sense, and note what to do differently next time.</p>
                <div className="h-work">
                  a width can&apos;t be −8<br />
                  5 × 8 = 40 <span className="h-tick" aria-label="correct">✓</span><br />
                  width is 5&nbsp;cm
                </div>
              </li>
            </ol>
          </div>
          <p className="h-method-note">
            Tutors use the same steps to plan a student&apos;s term: find the gaps, decide what to work on, set
            weekly work and topic tests, then look at the results and adjust.
          </p>
        </div>
      </section>

      <section className="h-tutors" aria-labelledby="tutors-heading">
        <div className="h-wrap h-tutors-inner">
          <Image
            src="/lecture.jpg"
            alt="A Titanium tutor working through an exam question with a class"
            className="h-tutors-photo"
            width={1200}
            height={900}
            sizes="(max-width: 900px) 100vw, 560px"
          />
          <div className="h-tutors-text">
            <h2 id="tutors-heading">Who teaches</h2>
            <p>
              Our tutors are qualified teachers, university lecturers and subject specialists. Each student is
              matched to a tutor by subject and goal.
            </p>
            <p>
              Students aiming for medicine work with a current medical student who has been through UCAT and
              interviews recently.
            </p>
            <Link href="/about" className="h-link">About the team</Link>
          </div>
        </div>
      </section>

      <section className="h-results" aria-labelledby="results-heading">
        <div className="h-wrap">
          <h2 id="results-heading">What families say</h2>
          <div className="h-quotes">
            {quotes.map(q => (
              <figure key={q.name} className="h-quote">
                <p className="h-quote-result">{q.badge}</p>
                <blockquote>{q.q}</blockquote>
                <figcaption>{q.name}</figcaption>
              </figure>
            ))}
          </div>
          <Link href="/results" className="h-link">Read all results</Link>
        </div>
      </section>

      <section className="h-gf" aria-labelledby="gf-heading">
        <div className="h-wrap h-gf-inner">
          <div className="h-gf-text">
            <h2 id="gf-heading">Practice between lessons with GradeFarm</h2>
            <p>
              GradeFarm is our practice app for VCE and SACE subjects. It keeps track of the questions a student
              gets wrong and brings those topics back until they get them right. It&apos;s free to start.
            </p>
            <a href="https://www.gradefarm.com.au" target="_blank" rel="noopener noreferrer" className="h-link">
              Try GradeFarm<span className="h-visually-hidden"> (opens in a new tab)</span>
            </a>
          </div>
          <div className="h-gf-card" aria-hidden="true">
            <p className="h-gf-subject">Organic chemistry</p>
            <p className="h-gf-q">What is the IUPAC name for CH₃CH₂CH₂COOH?</p>
            <ul>
              <li className="is-correct">Butanoic acid</li>
              <li>Propanoic acid</li>
              <li>Pentanoic acid</li>
              <li>Ethanoic acid</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="h-cta" aria-labelledby="cta-heading">
        <div className="h-wrap h-cta-inner">
          <div>
            <h2 id="cta-heading">Not sure where to start?</h2>
            <p>
              Book a call and tell us about your child&apos;s subjects, results and goals. We&apos;ll suggest a
              program and a tutor, and send you a written plan afterwards.
            </p>
          </div>
          <div className="h-cta-actions">
            <Link href="/contact" className="h-btn h-btn-navy">Book a call</Link>
            <a href="tel:+61456753747" className="h-btn h-btn-plain">0456 753 747</a>
          </div>
        </div>
      </section>
    </div>
  )
}
