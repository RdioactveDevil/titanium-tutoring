'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { contactTestimonials, catLabel } from '../data/testimonials'

export default function Contact() {
  const router = useRouter()
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [formStatus, setFormStatus] = useState<'idle' | 'submitting' | 'error'>('idle')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFormStatus('submitting')
    const form = e.currentTarget
    const data = new FormData(form)
    const [formspree, intake] = await Promise.allSettled([
      fetch('https://formspree.io/f/mjgjorqe', {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
      }),
      fetch('/api/enquiries', { method: 'POST', body: data, signal: AbortSignal.timeout(8000) }),
    ])
    if (formspree.status === 'fulfilled' && !formspree.value.ok) {
      const text = await formspree.value.text().catch(() => '')
      let body: unknown = {}
      try { body = JSON.parse(text) } catch { body = { _raw: text } }
      console.error('Formspree submission failed', formspree.value.status, body)
    } else if (formspree.status === 'rejected') {
      console.error('Formspree fetch threw an exception', formspree.reason)
    }
    if (intake.status === 'fulfilled' && !intake.value.ok) console.error('Enquiry intake failed', intake.value.status)
    else if (intake.status === 'rejected') console.error('Enquiry intake fetch threw an exception')
    const ok = (r: PromiseSettledResult<Response>) => r.status === 'fulfilled' && r.value.ok
    if (ok(formspree) || ok(intake)) {
      router.push('/contact/thank-you')
    } else {
      setFormStatus('error')
    }
  }

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement
            setTimeout(() => el.classList.add('visible'), parseInt(el.dataset.delay || '0'))
            obs.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.1 }
    )
    document.querySelectorAll('.fade-in,.slide-left,.slide-right').forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [])

  const faqs = [
    {
      q: 'Is there any cost?',
      a: 'None at all. The call is completely complimentary — our way of understanding your child\'s situation properly before recommending anything.'
    },
    {
      q: 'What will we actually cover on the call?',
      a: 'We listen to where your child is, where they need to be, and what has stood in the way. Then we map out a strategy tailored to them. You will leave with a clear picture of what to do next.'
    },
    {
      q: 'What if we are not in SA or VIC?',
      a: 'No issue. We work with students across Australia — all sessions are available online, and the call itself is by video or phone wherever you are.'
    },
    {
      q: 'What happens after the call?',
      a: 'You receive a written strategy summary — yours to keep regardless of what you decide. If you choose to move forward, we match your child with the right tutor and begin immediately.'
    },
    {
      q: 'How do I know if my child needs a tutor?',
      a: 'If your child is consistently scoring below where they want to be, struggling to keep up with their class, underperforming on tests relative to their effort, or preparing for a high-stakes exam like NAPLAN, selective entry, or VCE or SACE — tutoring is almost certainly the fastest lever. Book a call and we will give you an honest assessment.'
    },
    {
      q: 'What areas of Adelaide and Melbourne do you serve?',
      a: 'We serve students across greater Adelaide (including the Hills, Northern, Southern, and Western suburbs) and greater Melbourne (including the Eastern, Northern, and inner suburbs). We also work with students across all of South Australia and Victoria, and nationally online.'
    },
    {
      q: 'Do you offer VCE tutoring and SACE tutoring, or only one curriculum?',
      a: 'Both. Our tutors are specialists in both the Victorian Certificate of Education (VCE) and the South Australian Certificate of Education (SACE). We coach to the specific study design, performance standards, and exam format of each curriculum.'
    },
    {
      q: 'How quickly can we get started?',
      a: 'Typically within a week of your strategy call. We match your child with the right tutor based on subject, year level, and learning style — then schedule the first session at a time that suits your family.'
    },
  ]

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      { '@type': 'Question', name: 'Is there any cost for the strategy call?', acceptedAnswer: { '@type': 'Answer', text: 'None at all. The call is completely complimentary — our way of understanding your child\'s situation properly before recommending anything.' } },
      { '@type': 'Question', name: 'What will we actually cover on the call?', acceptedAnswer: { '@type': 'Answer', text: 'We listen to where your child is, where they need to be, and what has stood in the way. Then we map out a strategy tailored to them.' } },
      { '@type': 'Question', name: 'What if we are not in SA or VIC?', acceptedAnswer: { '@type': 'Answer', text: 'No issue. We work with students across Australia — all sessions are available online.' } },
      { '@type': 'Question', name: 'How do I know if my child needs a tutor?', acceptedAnswer: { '@type': 'Answer', text: 'If your child is consistently scoring below where they want to be, struggling to keep up, or preparing for a high-stakes exam like NAPLAN, selective entry, or VCE/SACE — tutoring is almost certainly the fastest lever.' } },
      { '@type': 'Question', name: 'What areas of Adelaide and Melbourne do you serve?', acceptedAnswer: { '@type': 'Answer', text: 'We serve students across greater Adelaide and greater Melbourne, as well as all of South Australia and Victoria, and nationally online.' } },
      { '@type': 'Question', name: 'Do you offer VCE tutoring and SACE tutoring, or only one curriculum?', acceptedAnswer: { '@type': 'Answer', text: 'Both. Our tutors are specialists in both VCE and SACE, coaching to the specific study design and exam format of each curriculum.' } },
      { '@type': 'Question', name: 'How quickly can we get started?', acceptedAnswer: { '@type': 'Answer', text: 'Typically within a week of your strategy call. We match your child with the right tutor and schedule the first session at a time that suits your family.' } },
    ],
  }

  const benefits = [
    {
      icon: '◎',
      title: 'Precise Gap Diagnosis',
      desc: 'We identify exactly where your child is dropping marks — not a general overview, a subject-by-subject breakdown.'
    },
    {
      icon: '◈',
      title: 'Written Strategy to Keep',
      desc: 'You leave with a structured plan: which topics, in what order, and over what timeline — yours regardless of what you decide.'
    },
    {
      icon: '◇',
      title: 'Matched to the Right Tutor',
      desc: 'Every student is different. We match based on learning style, goals, and curriculum — not availability.'
    },
    {
      icon: '◉',
      title: 'No Pressure, Ever',
      desc: 'This is a genuine conversation. Take our strategy and walk away if you wish — we would rather earn your trust than your signature.'
    },
  ]

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      {/* ============================================================
          HERO — cream/paper, centered, serif-led
          ============================================================ */}
      <section className="ch-hero">
        <div className="ch-hero-rule" aria-hidden="true" />

        <div className="ch-hero-inner">
          <span className="ch-eyebrow">No Obligation · Strategy Call</span>

          <h1 className="ch-heading">
            Students who work with us<br />
            <em>go further.</em>
          </h1>

          <p className="ch-sub">
            Tell us where your child is. We will map out exactly what is holding them back and hand you a written strategy to take away — no strings attached.
          </p>

          <a href="#consult-form" className="btn-navy-lg">
            Book Your Call
          </a>

          <p className="ch-scarcity">
            <span className="ch-scarcity-dot" />
            Limited call slots available each week
          </p>

          <div className="ch-stats">
            <div className="ch-stat-item">
              <span className="ch-stat-num">99.95</span>
              <span className="ch-stat-lbl">Top student ATAR</span>
            </div>
            <div className="ch-stat-divider" />
            <div className="ch-stat-item">
              <span className="ch-stat-num">120+</span>
              <span className="ch-stat-lbl">Students supported</span>
            </div>
            <div className="ch-stat-divider" />
            <div className="ch-stat-item">
              <span className="ch-stat-num">7+</span>
              <span className="ch-stat-lbl">Years of results</span>
            </div>
            <div className="ch-stat-divider" />
            <div className="ch-stat-item">
              <span className="ch-stat-num">✦</span>
              <span className="ch-stat-lbl">Scholarship &amp; selective-entry wins</span>
            </div>
          </div>

          <div className="ch-press">
            <span className="ch-press-label">As featured on</span>
            <div className="as-featured-pubs">
              {[
                { label: 'The Advertiser', src: '/press/advertiser.png' },
                { label: 'Herald Sun', src: '/press/herald.png' },
                { label: 'The Daily Telegraph', src: '/press/telegraph.png' },
                { label: 'The Courier-Mail', src: '/press/courier.png' },
              ].map(p => (
                <a
                  key={p.label}
                  href={p.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pub-name ch-pub-link"
                >
                  {p.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PROCESS STRIP */}
      <div className="consult-process">
        <div className="consult-process-inner">
          <div className="consult-process-step fade-in">
            <span className="consult-process-num">01</span>
            <div>
              <div className="consult-process-label">Fill in the form below</div>
              <div className="consult-process-desc">Takes about 2 minutes</div>
            </div>
          </div>
          <div className="consult-process-arrow" aria-hidden="true">→</div>
          <div className="consult-process-step fade-in" data-delay="100">
            <span className="consult-process-num">02</span>
            <div>
              <div className="consult-process-label">We reach out within 24 h</div>
              <div className="consult-process-desc">At a time that suits you</div>
            </div>
          </div>
          <div className="consult-process-arrow" aria-hidden="true">→</div>
          <div className="consult-process-step fade-in" data-delay="200">
            <span className="consult-process-num">03</span>
            <div>
              <div className="consult-process-label">Your written strategy is ready</div>
              <div className="consult-process-desc">Yours to keep, no matter what</div>
            </div>
          </div>
        </div>
      </div>

      {/* BENEFITS */}
      <section className="consult-benefits">
        <div className="consult-benefits-inner">
          <div className="section-header fade-in">
            <span className="eyebrow">What You Walk Away With</span>
            <h2 className="section-title">One Call. A Clearer Path Forward.</h2>
            <p className="lead" style={{ marginTop: 14 }}>No fluff, no filler — a focused conversation that ends with a plan your child can act on.</p>
            <div className="section-rule" />
          </div>
          <div className="consult-benefits-grid">
            {benefits.map((b, i) => (
              <div className="consult-benefit-card fade-in" key={i} data-delay={`${i * 80}`}>
                <span className="consult-benefit-icon">{b.icon}</span>
                <h3>{b.title}</h3>
                <p>{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FORM + TESTIMONIALS */}
      <section className="consult-main" id="consult-form">
        <div className="consult-main-inner">

          {/* LEFT — testimonials */}
          <div className="consult-proof fade-in">
            <span className="eyebrow">What Our Students Say</span>
            <h2 className="section-title" style={{ fontSize: 'clamp(22px,3vw,30px)' }}>Results That Speak for Themselves</h2>
            <div className="consult-testimonials">
              {contactTestimonials.map((t, i) => (
                <div className="consult-testimonial" key={i}>
                  <span className={`testimonial-cat tcat-${t.cat}`}>{catLabel[t.cat]}</span>
                  <blockquote>&ldquo;{t.q}&rdquo;</blockquote>
                  <div className="consult-testimonial-footer">
                    <span className="testimonial-name">{t.name}</span>
                    <span className="testimonial-badge">{t.badge}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="consult-contact-details">
              <span className="eyebrow" style={{ marginBottom: 8 }}>Prefer to call or email directly?</span>
              <a href="tel:+61456753747" className="consult-contact-link">+61 456 753 747</a>
              <a href="mailto:contact@titaniumtutoring.com" className="consult-contact-link">contact@titaniumtutoring.com</a>
              <p style={{ fontSize: 13, color: 'var(--ink-3)', marginTop: 6 }}>South Australia · Victoria · Online Australia-wide</p>
            </div>
          </div>

          {/* RIGHT — form */}
          <div className="consult-form-wrap fade-in" data-delay="80">
            <div className="consult-form-header">
              <p className="consult-form-prompt">Takes 2 minutes</p>
              <h3 className="consult-form-title">Book Your Call</h3>
              <p className="ch-scarcity" style={{ justifyContent: 'flex-start', marginTop: 10 }}>
                <span className="ch-scarcity-dot" />
                Limited slots — we keep groups small
              </p>
            </div>
            <form className="contact-form" onSubmit={handleSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Parent Name</label>
                    <input type="text" name="name" placeholder="Your name" required />
                  </div>
                  <div className="form-group">
                    <label>Student Year Level</label>
                    <select name="year" required>
                      <option value="">Select year...</option>
                      <option>Foundation / Prep</option>
                      <option>Year 1</option>
                      <option>Year 2</option>
                      <option>Year 3</option>
                      <option>Year 4</option>
                      <option>Year 5</option>
                      <option>Year 6</option>
                      <option>Year 7</option>
                      <option>Year 8</option>
                      <option>Year 9</option>
                      <option>Year 10</option>
                      <option>VCE Year 11</option>
                      <option>VCE Year 12</option>
                      <option>SACE Year 11</option>
                      <option>SACE Year 12</option>
                      <option>Selective Entry Prep</option>
                      <option>NAPLAN</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Student&apos;s First Name <span style={{ fontWeight: 400, color: 'var(--ink-3)' }}>(optional)</span></label>
                  <input type="text" name="student_first_name" placeholder="Your child's first name" />
                </div>
                <div style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }} aria-hidden="true">
                  <label>Company<input type="text" name="company" tabIndex={-1} autoComplete="off" /></label>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Email Address</label>
                    <input type="email" name="email" placeholder="your@email.com" required />
                  </div>
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input type="tel" name="phone" placeholder="e.g. 0412 345 678" required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>State / Location</label>
                    <select name="state" required>
                      <option value="">Select state...</option>
                      <option>South Australia</option>
                      <option>Victoria</option>
                      <option>Other (Online)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>School Attending</label>
                    <input type="text" name="school" placeholder="Student's current school" required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Subject / Goal</label>
                  <input type="text" name="subject" placeholder="e.g. Mathematical Methods, scholarship prep, UCAT..." required />
                </div>
                <div className="form-group">
                  <label>Anything else we should know? <span style={{ fontWeight: 400, color: 'var(--ink-3)' }}>(optional)</span></label>
                  <textarea name="message" placeholder="What are the main challenges your child is facing?" />
                </div>
                {formStatus === 'error' && (
                  <p className="consult-form-error">
                    Something went wrong — please try again or email us directly at <a href="mailto:contact@titaniumtutoring.com">contact@titaniumtutoring.com</a>.
                  </p>
                )}
                <button type="submit" className="btn-consult-submit" disabled={formStatus === 'submitting'}>
                  {formStatus === 'submitting' ? 'Sending…' : 'Book Your Call'}
                </button>
              </form>
          </div>

        </div>
      </section>

      {/* FAQ */}
      <section className="consult-faq">
        <div className="consult-faq-inner">
          <div className="section-header fade-in">
            <span className="eyebrow">Common Questions</span>
            <h2 className="section-title">Straight Answers.</h2>
            <div className="section-rule" />
          </div>
          <div className="consult-faq-list">
            {faqs.map((f, i) => (
              <div className={`consult-faq-item${openFaq === i ? ' open' : ''}`} key={i}>
                <button
                  className="consult-faq-q"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                >
                  <span>{f.q}</span>
                  <span className="consult-faq-chevron" aria-hidden="true">{openFaq === i ? '−' : '+'}</span>
                </button>
                {openFaq === i && <div className="consult-faq-a">{f.a}</div>}
              </div>
            ))}
          </div>
          <div className="consult-faq-cta fade-in">
            <p>Any other questions? Reach out directly and we will get back to you promptly.</p>
            <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap', marginTop: 20 }}>
              <a href="tel:+61456753747" className="btn-navy-sm">Call +61 456 753 747</a>
              <a href="mailto:contact@titaniumtutoring.com" className="btn-gold-sm">Email Us</a>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
