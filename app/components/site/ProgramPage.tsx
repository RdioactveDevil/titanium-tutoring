import Image from 'next/image'
import Link from 'next/link'
import { shortName, testimonials } from '@/app/data/testimonials'
import type { Program } from '@/app/data/programs/types'
import Icon from './Icon'
import { Picker, PickerProvider, PickerTiles } from './Picker'
import { ClosingCall, ResultsBand, Reviews } from './Sections'

const SITE = 'https://titaniumtutoring.com.au'

function structuredData(p: Program) {
  const reviews = testimonials.filter((t) => p.course.reviewCategories.includes(t.cat) && t.name !== 'Undisclosed')
  const crumbs = [['Home', '/'], ['Programs', '/programs'], ...(p.parent ? [[p.parent.name, p.parent.path]] : []), [p.breadcrumb, p.path]]
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: p.course.name,
      description: p.course.description,
      url: SITE + p.path,
      provider: { '@type': 'Organization', name: 'Titanium Tutoring', url: SITE },
      educationalLevel: p.course.level,
      teaches: p.course.teaches,
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.9',
        bestRating: '5',
        worstRating: '1',
        reviewCount: String(reviews.length),
      },
      review: reviews.slice(0, 5).map((t) => ({
        '@type': 'Review',
        author: { '@type': 'Person', name: shortName(t) },
        reviewRating: { '@type': 'Rating', ratingValue: '5', bestRating: '5' },
        reviewBody: t.q,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: p.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ]
}

function FeatureVisual({ visual }: { visual: Program['feature']['visual'] }) {
  if (visual.kind === 'icon') {
    return <div className="tt-feature-art tt-tone-gold"><Icon name={visual.icon} /></div>
  }
  if (visual.kind === 'founder') {
    return (
      <div className="tt-feature-art tt-feature-founder">
        <Image src="/medmaxxers/founder.webp" alt="Dr Adhyayan Verma, founder, smiling with a stethoscope around his neck" width={408} height={682} />
      </div>
    )
  }
  return (
    <Image
      className="tt-feature-photo"
      src={visual.src}
      alt={visual.alt}
      width={1320}
      height={990}
      sizes="(max-width: 960px) 100vw, (max-width: 1640px) 46vw, 720px"
      style={{ objectPosition: visual.position }}
    />
  )
}

export default function ProgramPage({ program: p }: { program: Program }) {
  return (
    <main className="tt">
      {structuredData(p).map((data) => (
        <script key={data['@type']} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
      ))}

      <PickerProvider picker={p.picker} tiles={p.tiles}>
        <section className="tt-wrap tt-program-hero">
          <div>
            <h1>{p.headline.map((line) => <span key={line}>{line} </span>)}</h1>
            <p className="tt-lead">{p.intro}</p>
            <Link href="/contact" className="tt-btn">Book a free call</Link>
          </div>
          <PickerTiles />
        </section>
        <Picker />
      </PickerProvider>

      <ResultsBand {...p.results} />

      <section className="tt-wrap tt-feature">
        <FeatureVisual visual={p.feature.visual} />
        <div>
          <h2 className="tt-h2">{p.feature.heading}</h2>
          <p className="tt-lead">{p.feature.body}</p>
          <figure>
            <blockquote>{p.feature.quote.quote}</blockquote>
            <figcaption><b>{p.feature.quote.name}</b>, {p.feature.quote.result}</figcaption>
          </figure>
        </div>
      </section>

      <section className="tt-wrap tt-timing">
        <h2 className="tt-h2">{p.timing.heading}</h2>
        <div>
          {p.timing.items.map((t) => (
            <div key={t.title}><h3>{t.title}</h3><p>{t.body}</p></div>
          ))}
        </div>
      </section>

      <Reviews {...p.reviews} />

      <section className="tt-faq">
        <div className="tt-wrap">
          <h2 className="tt-h2">Before you call</h2>
          <div>
            {p.faqs.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="tt-wrap tt-related" aria-label="Other programs">
        {p.related.map((r) => (
          <Link key={r.href} href={r.href}><b>{r.title}</b><span>{r.body}</span></Link>
        ))}
      </section>

      <ClosingCall {...p.closing} />
    </main>
  )
}
