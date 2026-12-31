import Image from 'next/image'
import Link from 'next/link'
import { classPhoto } from '../data/photos'
import { pressPapers } from '../data/press'
import EnquiryForm from './EnquiryForm'

const takeaways = [
  ['What’s holding them back', 'Subject by subject, down to the topic.'],
  ['A written plan', 'Which topics, in what order, by when.'],
  ['The right tutor', 'Matched to their goal and how they learn.'],
]

const reviews = [
  { tone: 'gold', quote: 'My daughter went from a B student to finishing in the top five of her cohort. The personalised plan her tutor built around her weak points was unlike anything a school classroom can offer. We are so glad we made the call.', name: 'Parent of Elise M.', result: 'ATAR 97.20' },
  { tone: 'sky', quote: 'My son was working at Band 5 in numeracy going into Year 5. After two terms with Titanium he sat NAPLAN and scored Band 9.', name: 'Parent of Thomas G.', result: 'NAPLAN Band 9' },
  { tone: 'navy', quote: 'Melbourne High was my goal from Year 4. Titanium treated it as seriously as I did.', name: 'Ethan Z., student', result: 'Melbourne High School' },
]

const faqs = [
  { q: 'Is the call really free?', a: 'Yes. You also keep the written plan, whatever you decide.' },
  { q: 'What happens on the call?', a: 'We ask where your child is now, where they want to be and what has got in the way. Then we map out what to do next.' },
  { q: 'How soon can we start?', a: 'Usually within a week of the call. We match your child with a tutor by subject, year level and learning style, then book the first session.' },
  { q: 'How do I know if my child needs a tutor?', a: 'Common signs are marks that don’t match the effort, trouble keeping up in class, or a big exam ahead such as NAPLAN, selective entry, VCE or SACE. Ask us on the call and we will give you an honest answer.' },
  { q: 'Do you teach both VCE and SACE?', a: 'Yes. We teach to the study design, performance standards and exam format of each one.' },
  { q: 'Where are you?', a: 'Across Adelaide and Melbourne, and online everywhere else in Australia.' },
]

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
}

export default function Contact() {
  return (
    <main className="tt">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <section className="tt-call-hero">
        <div className="tt-wrap">
          <h1>Students who work with us go further.</h1>
          <p className="tt-lead">Tell us where your child is. We’ll work out what’s holding them back and give you a written plan to fix it.</p>
          <a href="#consult-form" className="tt-btn">Book a free call</a>
          <ul className="tt-proof">
            <li className="tt-tone-gold"><b>99.95</b><span>Our top ATAR</span></li>
            <li className="tt-tone-sky"><b>Monash</b><span>Medicine</span></li>
            <li><Image src={classPhoto.src} alt={classPhoto.alt} width={1320} height={990} sizes="(max-width: 960px) 90vw, 480px" priority /></li>
            <li className="tt-tone-navy"><b>Melbourne High</b><span>Selective entry</span></li>
            <li className="tt-tone-gold"><b>Band 9</b><span>NAPLAN</span></li>
          </ul>
        </div>
      </section>

      <section className="tt-press">
        <div className="tt-wrap">
          <Link href="/results#news">As featured in</Link>
          {pressPapers.map((p) => <b key={p.name}>{p.name}</b>)}
        </div>
      </section>

      <section className="tt-wrap tt-takeaways">
        <h2 className="tt-h2">What you walk away with</h2>
        <ul>{takeaways.map(([title, body]) => <li key={title}><h3>{title}</h3><p>{body}</p></li>)}</ul>
      </section>

      <section className="tt-wrap tt-plan-reviews">
        <h2 className="tt-h2">What a plan can do</h2>
        <div>
          {reviews.map((r) => (
            <figure key={r.name} className={`tt-review tt-review-${r.tone}`}>
              <blockquote>{r.quote}</blockquote>
              <figcaption><b>{r.result}</b><span>{r.name}</span></figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="tt-band-sky tt-talk" id="consult-form">
        <div className="tt-wrap">
          <h2 className="tt-talk-title">Let’s talk about your child.</h2>
          <p className="tt-lead">Start with what matters to them. Your number comes last.</p>
          <EnquiryForm />
          <p className="tt-talk-direct">Rather talk now? Call <a href="tel:+61456753747">0456 753 747</a> or email <a href="mailto:contact@titaniumtutoring.com">contact@titaniumtutoring.com</a></p>
        </div>
      </section>

      <section className="tt-faq tt-faq-white">
        <div className="tt-wrap">
          <h2 className="tt-h2">Before you call</h2>
          <div>
            {faqs.map((f, i) => <details key={f.q} open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}
          </div>
        </div>
      </section>
    </main>
  )
}
