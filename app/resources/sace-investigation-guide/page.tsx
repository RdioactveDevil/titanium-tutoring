import Link from 'next/link'
import { ClosingCall } from '@/app/components/site/Sections'
import GuideTabs from './GuideTabs'

const SITE = 'https://titaniumtutoring.com.au'

const good = [
  'One variable whose effect on another you can measure',
  'Several specific cases that build to a pattern',
  'A general result you can write in algebra, then test',
  'A clear link to calculus, functions or statistics',
]
const avoid = [
  'The same calculation repeated with different numbers',
  'So broad that you never go deep on one idea',
  'A “result” that is just the formula you started with',
  'A real-world story where the maths comes second',
]

const faqs = [
  { q: 'How much is it worth?', a: 'The Mathematical Investigation is 20% of your final Stage 2 Mathematical Methods grade. Skills and Applications Tasks are 50% and the external exam is 30%.' },
  { q: 'How long should it be?', a: 'The maximum is 15 single-sided A4 pages. Depth matters more than length. A shorter investigation with rigorous reasoning beats a longer one that repeats itself.' },
  { q: 'Can I choose my own topic?', a: 'Schools usually set a topic area and you choose a direction within it. That choice matters. Some directions run out of maths quickly, and others lead to a real generalisation.' },
  { q: 'What is the difference between a conjecture and a proof?', a: 'A conjecture is a general statement that held in every case you tested. A proof shows it holds for every case in your scope. You can use either, as long as you label which one it is.' },
  { q: 'Who marks it?', a: 'Your school marks it against the SACE Board performance standards, from A to E, and the SACE Board moderates it. Markers look at the maths and at how clearly you explain it.' },
]

const structuredData = [
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', '/'], ['Free resources', '/resources'], ['SACE Methods investigation guide', '/resources/sace-investigation-guide']]
      .map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
]

export default function SaceInvestigationGuide() {
  return (
    <main className="tt">
      {structuredData.map((data) => (
        <script key={data['@type']} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
      ))}

      <section className="tt-wrap tt-page-hero">
        <h1>The SACE Methods investigation, section by section</h1>
        <p className="tt-lead">It is 20% of your final grade. Here is what an A looks like.</p>
      </section>

      <GuideTabs />

      <section className="tt-wrap tt-feature tt-topics">
        <div><h2 className="tt-h2">Topics that work</h2><ul>{good.map((t) => <li key={t}>{t}</li>)}</ul></div>
        <div><h2 className="tt-h2">Topics to avoid</h2><ul>{avoid.map((t) => <li key={t}>{t}</li>)}</ul></div>
      </section>

      <section className="tt-faq">
        <div className="tt-wrap">
          <h2 className="tt-h2">Quick answers</h2>
          <div>{faqs.map((f, i) => <details key={f.q} open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
        </div>
      </section>

      <nav className="tt-wrap tt-related" aria-label="Related pages">
        <Link href="/programs/high-school/sace-methods"><b>SACE Methods</b><span>Our classes, including the investigation.</span></Link>
        <Link href="/blog/sace-methods-mathematical-investigation"><b>The article version</b><span>With a week by week timeline.</span></Link>
        <Link href="/resources"><b>Free resources</b><span>All our tools, guides and downloads.</span></Link>
      </nav>

      <ClosingCall heading="Stuck on your draft?" body="Tell us your topic and where you are up to. We will tell you what we would fix first." />
    </main>
  )
}
