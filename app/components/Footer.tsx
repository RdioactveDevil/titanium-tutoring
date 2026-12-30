import Link from 'next/link'
import Image from 'next/image'

const columns = [
  {
    title: 'Programs',
    links: [
      ['Primary school', '/programs/primary-school'],
      ['Middle school', '/programs/middle-school'],
      ['High school, VCE and SACE', '/programs/high-school'],
      ['Selective entry', '/programs/middle-school/hast-exam'],
      ['NAPLAN', '/programs/naplan'],
      ['Medical admissions', '/programs/medical-school-admissions'],
      ['MedMaxxers', '/programs/medmaxxers'],
    ],
  },
  {
    title: 'About',
    links: [
      ['Our story', '/about'],
      ['Our results', '/results'],
      ['In the news', '/results#news'],
      ['Get in touch', '/contact'],
    ],
  },
  {
    title: 'Free resources',
    links: [
      ['Blog', '/blog'],
      ['Selection score decoder', '/resources/selection-score-decoder'],
      ['MMI simulator', '/resources/mmi-simulator'],
      ['All resources', '/resources'],
    ],
  },
]

export default function Footer() {
  return (
    <footer className="tt tt-footer">
      <div className="tt-wrap">
        <div className="tt-footer-top">
          <div className="tt-footer-brand">
            <Image src="/logo-icon.png" alt="" width={64} height={64} />
            <div><b>Titanium Tutoring</b><span>Per aspera ad astra</span></div>
          </div>
          <div className="tt-actions">
            <Link href="/contact" className="tt-btn">Book a free call</Link>
            <a href="https://www.gradefarm.com.au" target="_blank" rel="noopener noreferrer" className="tt-btn tt-btn-ghost">Open GradeFarm</a>
          </div>
        </div>
        <div className="tt-footer-cols">
          {columns.map((c) => (
            <div key={c.title}>
              <p>{c.title}</p>
              {c.links.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
            </div>
          ))}
          <div>
            <p>Talk to us</p>
            <a href="tel:+61456753747" className="tt-footer-phone">0456 753 747</a>
            <a href="mailto:contact@titaniumtutoring.com">contact@titaniumtutoring.com</a>
            <span>Adelaide, Melbourne and online across Australia</span>
            <div className="tt-footer-social">
              <a href="https://www.facebook.com/titanium.tutoring" target="_blank" rel="noopener noreferrer" aria-label="Titanium Tutoring on Facebook">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
          </svg>
        </a>
        <a href="https://www.linkedin.com/company/titanium-tutoring-au/" target="_blank" rel="noopener noreferrer" aria-label="Titanium Tutoring on LinkedIn">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>
          </svg>
        </a>
            </div>
          </div>
        </div>
        <div className="tt-footer-end">
          <span>&copy; {new Date().getFullYear()} Titanium Tutoring</span>
          <Link href="/privacy">Privacy policy</Link>
          <a href="/office/login">Staff login</a>
        </div>
      </div>
    </footer>
  )
}
