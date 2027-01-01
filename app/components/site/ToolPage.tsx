import Link from 'next/link'
import { ClosingCall } from './Sections'

const tools = [
  { href: '/resources/selection-score-decoder', title: 'Selection score decoder', body: 'How each medical school weighs your ATAR, UCAT and interview.' },
  { href: '/resources/ucat-gauntlet', title: 'UCAT Gauntlet', body: 'Six questions on the real UCAT clock.' },
  { href: '/resources/mmi-simulator', title: 'MMI simulator', body: 'One timed interview station, then what assessors mark.' },
  { href: '/decoder', title: 'Report card decoder', body: 'A school report in plain English, with what to work on first.' },
]

const SITE = 'https://titaniumtutoring.com.au'

/** The page around a free tool: the tool on a sky band, the other tools, then the call. */
export default function ToolPage({ path, name, closing, children }: { path: string; name: string; closing: { heading: string; body: string }; children: React.ReactNode }) {
  const crumbs = [['Home', '/'], ['Free resources', '/resources'], [name, path]]
  return (
    <main className="tt">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map(([label, href], i) => ({ '@type': 'ListItem', position: i + 1, name: label, item: SITE + href })),
      }) }} />
      <section className="tt-tool"><div className="tt-wrap">{children}</div></section>
      <nav className="tt-wrap tt-related" aria-label="More free tools">
        {tools.filter((t) => t.href !== path).map((t) => <Link key={t.href} href={t.href}><b>{t.title}</b><span>{t.body}</span></Link>)}
      </nav>
      <ClosingCall {...closing} />
    </main>
  )
}
