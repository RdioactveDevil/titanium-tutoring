'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import SummitHero from './components/SummitHero'
import { homeTestimonials, catLabel } from './data/testimonials'

export default function Home() {
  const didCount = useRef(false)

  useEffect(() => {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement
            setTimeout(() => el.classList.add('visible'), parseInt(el.dataset.delay || '0'))
            revealObs.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.1 }
    )
    document.querySelectorAll('.fade-in,.slide-left,.slide-right').forEach(el => revealObs.observe(el))

    const statsTrigger = document.querySelector('.stats-trigger')
    if (statsTrigger) {
      const cObs = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting && !didCount.current) {
          didCount.current = true
          document.querySelectorAll<HTMLElement>('[data-count]').forEach(el => {
            const target = parseFloat(el.dataset.count!)
            const suffix = el.dataset.suffix || ''
            const dec = parseInt(el.dataset.dec || '0')
            const t0 = performance.now()
            const tick = (now: number) => {
              const p = Math.min((now - t0) / 1600, 1)
              const ease = 1 - Math.pow(1 - p, 3)
              el.textContent = (target * ease).toFixed(dec) + suffix
              if (p < 1) requestAnimationFrame(tick)
            }
            requestAnimationFrame(tick)
          })
        }
      }, { threshold: 0.5 })
      cObs.observe(statsTrigger)
    }

    return () => revealObs.disconnect()
  }, [])

  return (
    <div className="home">
      <SummitHero />

      {/* ACHIEVEMENT TICKER */}
      {(() => {
        const items = [
          { label: 'ATAR 99.10', name: 'Parent of Priya S.' },
          { label: 'John Monash Science School', name: 'Selective Entry' },
          { label: 'Scholarship — Top Award', name: 'Mei Lin' },
          { label: 'Bond University Medicine', name: 'Tanelle Galea' },
          { label: 'NAPLAN Band 10', name: 'Multiple Students' },
          { label: 'AMC Distinction', name: 'Kevin Zhao' },
          { label: 'ATAR 98.55', name: 'Alex Fazzioni' },
          { label: 'Melbourne High School', name: 'Ethan Zhou' },
          { label: 'Scholarship Winner', name: 'Jasmine Manning' },
          { label: 'UCAT — 90th Percentile', name: 'Medical Admissions' },
          { label: 'ATAR 97.85', name: 'Isabella Santos' },
          { label: 'Suzanne Cory High School', name: 'William H.' },
          { label: 'Two Scholarship Offers', name: 'James R.' },
          { label: 'State Mathematics Olympiad', name: "Sean O'Brien" },
          { label: 'NAPLAN Band 9', name: 'Thomas G.' },
          { label: 'ATAR 96.85', name: 'Jordan Kaur' },
          { label: "MacRobertson Girls' High", name: 'Anika Patel' },
          { label: 'AMC Top 10%', name: 'Celine W.' },
          { label: 'UNSW Medicine', name: 'Arjun M.' },
          { label: 'ATAR 95.00', name: 'Rohan Pillai' },
          { label: '120+ Students', name: 'Supported & Counting' },
          { label: 'Private School Scholarship', name: 'Sam W.' },
          { label: 'AMOC Training Squad', name: 'Lucas P.' },
          { label: 'ATAR 94.30', name: 'Sophie Andreou' },
        ]
        const all = [...items, ...items]
        return (
          <div className="ticker-wrap">
            <div className="ticker-track">
              {all.map((item, i) => (
                <span key={i} className="ticker-item">
                  <span className="ticker-label">{item.label}</span>
                  <span className="ticker-name">{item.name}</span>
                  <span className="ticker-dot">✦</span>
                </span>
              ))}
            </div>
          </div>
        )
      })()}

      {/* AS FEATURED */}
      <div className="as-featured">
        <div className="as-featured-inner">
          <span className="as-featured-label">As featured on</span>
          <div className="as-featured-pubs">
            {['The Advertiser', 'Herald Sun', 'The Daily Telegraph', 'The Courier-Mail'].map(n => (
              <span key={n} className="pub-name">{n}</span>
            ))}
          </div>
        </div>
      </div>

      {/* SERVICES */}
      <section className="services">
        <div className="services-inner">
          <div className="section-header fade-in">
            <h2 className="section-title">Programs We Run</h2>
            <p className="lead" style={{ marginTop: 14 }}>From Year 3 to Year 12 — plus specialist entry and medical admissions. Every program is built around George Pólya&apos;s problem-solving method.</p>
            <div className="section-rule" />
          </div>
          <div className="services-grid">
            {[
              { n: '01', title: 'Year 3 to Year 12 Weekly Classes', desc: 'Structured weekly sessions across all year levels and subjects. Diagnose gaps, drill fundamentals, and build the consistency that compounds into results.' },
              { n: '02', title: 'Year 6–Year 8 Writing Mastery Program', desc: 'Essay structure, analytical writing, and persuasive technique for the critical middle-school years. The skills that make every English assessment easier from here.' },
              { n: '03', title: 'Australian Mathematics Competition and Olympiads Preparation', desc: 'Targeted preparation for the AMC and Mathematics Olympiad series. Problem-solving at the level that separates good from exceptional.' },
              { n: '04', title: 'Selective Entry and Scholarship Exams Weekly Classes', desc: 'Weekly coaching for HAST, Suzanne Cory, Melbourne High, and private-school scholarships. We know what the markers want.' },
              { n: '05', title: 'Medical School Admissions', desc: 'UCAT, interview technique, and portfolio preparation for Bond, Monash, UNSW and beyond. Guided by a current medical student who has been through the process.' },
            ].map(s => (
              <div className="service-card card-lift" key={s.n}>
                <span className="service-num">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY TITANIUM */}
      <section className="why">
        <div className="why-inner">
          <div className="why-photo-col slide-left">
            <Image
              src="/lecture.jpg"
              alt="Titanium Tutoring team in session"
              className="why-photo"
              width={800}
              height={560}
              style={{ objectFit: 'cover' }}
            />
            <div className="why-photo-placeholder" style={{ display: 'none' }}>
              <span style={{ fontSize: '2.5rem', opacity: .25 }}>📸</span>
              <span>Add your photo at<br /><code>public/lecture.jpg</code></span>
            </div>
            <div className="why-photo-badge">
              <span className="why-badge-num">7+</span>
              <span className="why-badge-lbl">Years of Results</span>
            </div>
          </div>
          <div className="why-content-col slide-right">
            <h2 className="section-title">Taught by Elite<br />Professionals</h2>
            <p className="lead" style={{ marginTop: 14 }}>Our team includes qualified teachers, university lecturers, and subject-area specialists — each selected for their academic credentials and proven ability to produce results.</p>
            <div className="why-grid">
              {[
                { title: "Pólya's Problem-Solving Method", desc: "Every session uses the four-step framework: Understand, Plan, Execute, Reflect. Students learn how to think, not just what to memorise." },
                { title: 'Personalised to the Individual', desc: 'No cookie-cutter programmes. Our educators diagnose exactly where each student is losing marks and build a targeted plan from there.' },
                { title: 'Nationally Press-Featured', desc: 'Our collective results have been independently recognised in The Advertiser, Herald Sun, Daily Telegraph, and Courier Mail.' },
              ].map((w, i) => (
                <div className="why-item" key={i}>
                  <h4><span className="check-mark">✓</span>{w.title}</h4>
                  <p>{w.desc}</p>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 28 }}>
              <Link href="/about" className="btn-gold-sm">Our Full Story →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* PÓLYA METHOD */}
      <section className="polya">
        <div className="polya-inner">
          <div className="section-header fade-in">
            <h2 className="section-title">Understand. Plan. Execute. Reflect.</h2>
            <p className="lead" style={{ marginTop: 14 }}>Inspired by George Pólya&apos;s How to Solve It — four steps we apply to every student, every week.</p>
            <div className="section-rule" />
          </div>
          <div className="polya-grid">
            {[
              { n: '01', t: 'Understand', b: 'Diagnose exactly where the student is — strengths, gaps, and how they think about problems.' },
              { n: '02', t: 'Plan', b: 'Build a personalised strategy: which topics to drill, which methods to rehearse, in what order.' },
              { n: '03', t: 'Execute', b: 'Weekly sessions, worksheets and topic tests. The work is visible and the pace is measurable.' },
              { n: '04', t: 'Reflect', b: 'Review every result. Adjust the plan. Repeat until the target is reached.' },
            ].map(s => (
              <div className="polya-card" key={s.n}>
                <span className="polya-step">Step {s.n}</span>
                <h3>{s.t}</h3>
                <p>{s.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* GRADEFARM SPOTLIGHT */}
      <section className="gf-spotlight">
        <div className="gf-spotlight-inner">
          <div>
            <div className="gf-wordmark">gradefarm<span>.</span></div>
            <p className="gf-headline">The Study Platform That Adapts to You</p>
            <p className="gf-desc">gradefarm. learns what your student struggles with and keeps drilling until they don&apos;t. Built on the same principles as our tutoring sessions — adaptive, personalised, and free to start.</p>
            <div className="gf-pills">
              <span className="gf-pill">Adaptive Practice</span>
              <span className="gf-pill">VCE &amp; SACE Subjects</span>
              <span className="gf-pill">Built for Australia</span>
              <span className="gf-pill">Free to Start</span>
            </div>
            <div className="gf-actions">
              <a href="https://www.gradefarm.com.au" target="_blank" rel="noopener noreferrer" className="gf-btn-primary">Try GradeFarm Free →</a>
              <a href="https://www.gradefarm.com.au" target="_blank" rel="noopener noreferrer" className="gf-btn-ghost">gradefarm.com.au ↗</a>
            </div>
          </div>
          <div className="gf-card-wrap">
            <div className="gf-card">
              <div className="gf-card-header">
                <span className="gf-card-subject">Organic Chemistry</span>
                <span className="gf-card-priority">🔥 Priority</span>
              </div>
              <p className="gf-card-q">What is the IUPAC name for CH₃CH₂CH₂COOH?</p>
              <div className="gf-card-options">
                <div className="gf-card-option gf-correct">
                  <span className="gf-card-option-letter">A</span>
                  <span className="gf-card-option-text">Butanoic acid</span>
                </div>
                <div className="gf-card-option">
                  <span className="gf-card-option-letter">B</span>
                  <span className="gf-card-option-text">Propanoic acid</span>
                </div>
                <div className="gf-card-option">
                  <span className="gf-card-option-letter">C</span>
                  <span className="gf-card-option-text">Pentanoic acid</span>
                </div>
                <div className="gf-card-option">
                  <span className="gf-card-option-letter">D</span>
                  <span className="gf-card-option-text">Ethanoic acid</span>
                </div>
              </div>
              <div className="gf-card-footer">
                <span className="gf-card-brand">gradefarm · by Titanium Tutoring</span>
                <span className="gf-card-streak">🔥 3 streak</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="testimonials">
        <div className="testimonials-inner">
          <div className="section-header fade-in">
            <h2 className="section-title">Champions in Their Own Right</h2>
            <div className="section-rule" />
          </div>
          <div className="testimonials-grid">
            {homeTestimonials.map((t, i) => (
              <div className="testimonial-card fade-in" key={i} data-delay={`${i * 80}`}>
                <span className={`testimonial-cat tcat-${t.cat}`}>{catLabel[t.cat]}</span>
                <blockquote>&ldquo;{t.q}&rdquo;</blockquote>
                <div className="testimonial-footer">
                  <span className="testimonial-name">{t.name}</span>
                  <span className="testimonial-badge">{t.badge}</span>
                </div>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 36 }}>
            <Link href="/results" className="btn-navy-sm">See All Results →</Link>
          </div>
        </div>
      </section>

      {/* MOTTO BANNER */}
      <div className="motto-banner">
        <div className="motto-banner-inner">
          <div className="motto-display">Per Aspera Ad Astra</div>
          <p className="motto-translation">&ldquo;Through hardships, to the stars.&rdquo;</p>
          <p className="motto-sub">The principle behind everything we do</p>
          <Link href="/contact" className="btn-gold">Book a Call</Link>
        </div>
      </div>
    </div>
  )
}
