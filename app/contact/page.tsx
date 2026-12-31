import { Reviews } from '../components/site/Sections'
import EnquiryForm from './EnquiryForm'

const steps = [
  ['Send the form', 'It takes about two minutes.'],
  ['We call you', 'Within 24 hours, to set a time that suits.'],
  ['You get a plan', 'In writing. Yours to keep, whatever you decide.'],
]

const reviews = [
  { quote: 'The personalised plan her tutor built around her weak points was unlike anything a school classroom can offer. We are so glad we made the call.', name: 'Parent of Elise M.', result: 'ATAR 97.20' },
  { quote: 'Melbourne High was my goal from Year 4. Titanium treated it as seriously as I did.', name: 'Ethan Z., student', result: 'Melbourne High School' },
  { quote: 'My son was working at Band 5 in numeracy going into Year 5. After two terms with Titanium he sat NAPLAN and scored Band 9.', name: 'Parent of Thomas G.', result: 'NAPLAN Band 9' },
  { quote: 'That skill has helped me in every school task since.', name: 'Oliver M., student', result: 'Scholarship winner' },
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
      <section className="tt-band-sky tt-contact">
        <div className="tt-wrap">
          <div>
            <h1>One free call. One clear plan.</h1>
            <ol className="tt-next">{steps.map(([name, body]) => <li key={name}><b>{name}</b><span>{body}</span></li>)}</ol>
            <p className="tt-direct">Rather talk now? <a href="tel:+61456753747">0456 753 747</a><a href="mailto:contact@titaniumtutoring.com">contact@titaniumtutoring.com</a></p>
          </div>
          <EnquiryForm />
        </div>
      </section>

      <Reviews heading="They made the call" items={reviews} />

      <section className="tt-faq">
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
