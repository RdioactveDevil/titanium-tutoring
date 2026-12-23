import type { Metadata } from 'next'
import localFont from 'next/font/local'
import Image from 'next/image'
import ApplyForm from './ApplyForm'
import Folders from './Folders'
import Hero from './Hero'
import { FOUNDING_HOURLY, FOUNDING_PLACES, HOURLY, WEEKLY_HOURS, dollars, extras, extrasTotal, faqs } from './data'
import './medmaxxers.css'

const sans = localFont({ src: './fonts/instrument-sans-latin-wght-normal.woff2', weight: '400 700', variable: '--mm-sans' })
const hand = localFont({ src: './fonts/caveat-latin-wght-normal.woff2', weight: '400 700', variable: '--mm-hand', preload: false })

const title = 'MedMaxxers | Year 12 Medicine Pathway in South Australia'
const description = 'Methods, Chemistry and UCAT in one Year 12 program for South Australian students aiming for medicine. Three 1.5-hour classes a week, from $55 an hour. Apply for 2027.'

export const metadata: Metadata = {
  title: { absolute: `${title} | Titanium Tutoring` },
  description,
  alternates: { canonical: '/programs/medmaxxers' },
  openGraph: { title, description },
}

const SITE = 'https://titaniumtutoring.com.au'

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Programs', item: `${SITE}/programs` },
      { '@type': 'ListItem', position: 3, name: 'MedMaxxers', item: `${SITE}/programs/medmaxxers` },
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: 'MedMaxxers',
    description,
    url: `${SITE}/programs/medmaxxers`,
    inLanguage: 'en-AU',
    educationalLevel: 'Year 12',
    provider: { '@type': 'EducationalOrganization', name: 'Titanium Tutoring', url: SITE },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
]

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']

// Where each bar sits across the January to November chart, in percent.
const bars = [
  { label: 'Methods', left: 8, width: 86, background: 'var(--mm-ink)', color: '#fff' },
  { label: 'Chemistry', left: 8, width: 86, background: '#3a4870', color: '#fff' },
  { label: 'UCAT', left: 8, width: 57, background: 'var(--mm-yellow)', color: 'var(--mm-ink)' },
  { label: 'Applications', left: 65.4, width: 28.6, background: 'var(--mm-blue)', color: '#fff' },
  { label: 'Interviews', left: 72, width: 28, background: '#7f9ff2', color: 'var(--mm-ink)' },
]

const steps = [
  { title: 'Tell us about the student', text: 'The form takes about two minutes.' },
  { title: 'Sit a free diagnostic', text: 'It shows us both where to start.' },
  { title: 'Meet with us as a family', text: 'We talk through goals, workload and fit.' },
  { title: 'Get your offer', text: 'With class times and your group confirmed.' },
]

export default function MedMaxxers() {
  return (
    <main className={`mmx ${sans.variable} ${hand.variable}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Hero />

      <section id="classes">
        <div className="mm-in">
          <div className="mm-head">
            <h2>Three classes a week, everything you need</h2>
            <p>Open each folder to see what comes with your classes.</p>
          </div>
          <Folders />
        </div>
      </section>

      <section id="year" className="mm-graph">
        <div className="mm-in">
          <div className="mm-head">
            <h2>One year, planned around the UCAT</h2>
            <p>Testing runs from 1 July to 5 August 2027. Everything before it builds up to that day, and everything after it turns to applications and exams.</p>
          </div>
          <div className="mm-year">
            <div className="mm-chart">
              <div className="mm-months">
                {months.map(m => <span key={m}>{m[0]}<span>{m.slice(1)}</span></span>)}
              </div>
              {bars.map(({ label, left, width, background, color }) => (
                <div className="mm-row" key={label}>
                  <div style={{ left: `${left}%`, width: `${width}%`, background, color }}>{label}</div>
                </div>
              ))}
              <div className="mm-test" />
            </div>
            <p className="mm-test-label">UCAT testing</p>
          </div>
        </div>
      </section>

      <section id="extras">
        <div className="mm-in">
          <div className="mm-head">
            <h2>Included in your membership</h2>
            <p>Everything here is included in the price of your classes. There&apos;s nothing extra to pay.</p>
          </div>
          <table className="mm-table">
            <thead>
              <tr><th scope="col">What you get</th><th scope="col">Value per term</th><th scope="col">You pay extra</th></tr>
            </thead>
            <tbody>
              {extras.map(e => (
                <tr key={e.name}>
                  <th scope="row">{e.name}<span>{e.text}</span></th>
                  <td>{e.value ? <s>{dollars(e.value)}</s> : 'Included'}</td>
                  <td><b>$0</b></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr><th scope="row">Total additional value</th><td><s>{dollars(extrasTotal)}</s></td><td><b>$0</b></td></tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section id="founder" className="mm-founder">
        <div className="mm-in">
          <h2>I was you.</h2>
          <div className="mm-letter">
            <Image src="/medmaxxers/founder.webp" alt="Dr Adhyayan Verma, smiling, with a stethoscope around his neck" width={408} height={682} unoptimized />
            <div>
              <p className="mm-lead">Dear student, my name is Adhyayan Verma. I sat Methods, Chemistry and the UCAT, and now I&apos;m a doctor.</p>
              <p>Since then, my team and I have tutored hundreds of students. We found that getting into medicine has a trifecta:</p>
              <ul>
                <li className="mm-k0">Methods</li>
                <li className="mm-k1">Chemistry</li>
                <li className="mm-k2">UCAT</li>
              </ul>
              <p>So we put all three in one room, with one plan, and people who want it as much as you do.</p>
              <p className="mm-end">One day, I&apos;d like to call you a colleague.</p>
              <p className="mm-who"><b>Dr Adhyayan Verma, MD</b>Founder, Titanium Tutoring</p>
            </div>
          </div>
        </div>
      </section>

      <section id="price" className="mm-price">
        <div className="mm-in">
          <div className="mm-head">
            <h2>Pay less an hour, and get far more</h2>
            <p>One hourly price covers all three classes and every extra.</p>
          </div>
          <div className="mm-versus">
            <div className="mm-regular">
              <h3>Regular group classes</h3>
              <p className="mm-amount"><s>$65–$70</s></p>
              <p className="mm-per">an hour</p>
              <ul>
                <li>Methods, Chemistry and UCAT booked separately</li>
                <li>Extras worth {dollars(extrasTotal)} a term not included</li>
              </ul>
            </div>
            <div className="mm-ours">
              <h3>With MedMaxxers</h3>
              <p className="mm-amount">${FOUNDING_HOURLY}</p>
              <p className="mm-per">an hour for the first {FOUNDING_PLACES} families</p>
              <p className="mm-week">{dollars(FOUNDING_HOURLY * WEEKLY_HOURS)} a week for all three classes, locked in for all of 2027.</p>
              <p className="mm-then">Once those places are gone, it&apos;s ${HOURLY} an hour, or {dollars(HOURLY * WEEKLY_HOURS)} a week.</p>
              <p className="mm-plus">Plus {dollars(extrasTotal)} of extras every term, for $0.</p>
              <a className="mm-btn mm-dark" href="#apply">Apply for 2027</a>
            </div>
          </div>
        </div>
      </section>

      <section id="apply">
        <div className="mm-in mm-apply">
          <div>
            <h2>Places are by application</h2>
            <ol>
              {steps.map(s => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}
            </ol>
          </div>
          <ApplyForm />
        </div>
      </section>

      <section id="faq" className="mm-faq">
        <div className="mm-in">
          <div className="mm-head"><h2>Questions parents ask</h2></div>
          <div className="mm-faqs">
            {faqs.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
          </div>
        </div>
      </section>
    </main>
  )
}
