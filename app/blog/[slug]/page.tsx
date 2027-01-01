import { notFound } from 'next/navigation'
import Link from 'next/link'
import { posts, getPost } from '@/app/data/posts'
import { ClosingCall } from '@/app/components/site/Sections'

export function generateStaticParams() {
  return posts.map(p => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) return {}
  return {
    title: { absolute: `${post.title} | Titanium Tutoring` },
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.excerpt,
    },
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    author: {
      '@type': 'Organization',
      name: 'Titanium Tutoring',
      url: 'https://titaniumtutoring.com.au',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Titanium Tutoring',
      url: 'https://titaniumtutoring.com.au',
    },
    url: `https://titaniumtutoring.com.au/blog/${post.slug}`,
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://titaniumtutoring.com.au/' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://titaniumtutoring.com.au/blog' },
      { '@type': 'ListItem', position: 3, name: post.title, item: `https://titaniumtutoring.com.au/blog/${post.slug}` },
    ],
  }

  const ids = post.sections.map((_, i) => `part-${i + 1}`)
  const sameTopic = posts.filter((p) => p.cat === post.cat && p.slug !== post.slug)
  const more = [...sameTopic, ...posts.filter((p) => p.cat !== post.cat)].slice(0, 3)

  return (
    <main className="tt">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />

      <header className="tt-wrap tt-post-head">
        <Link href="/blog" className="tt-back">All articles</Link>
        <h1>{post.title}</h1>
        <p className="tt-lead">{post.excerpt}</p>
        <div className="tt-post-meta"><span>{post.cat}</span><time dateTime={post.date}>{formatDate(post.date)}</time><span>{post.readMins} min read</span></div>
      </header>

      <div className="tt-wrap tt-post-body">
        <article>
          {post.sections.map((s, i) => (
            <section key={s.heading} id={ids[i]}>
              <h2>{s.heading}</h2>
              <p>{s.body}</p>
              {s.list && <ul>{s.list.map((item) => <li key={item}>{item}</li>)}</ul>}
            </section>
          ))}
        </article>
        <nav className="tt-post-side" aria-label="In this article">
          <b>In this article</b>
          {post.sections.map((s, i) => <a key={s.heading} href={`#${ids[i]}`}>{s.heading}</a>)}
        </nav>
      </div>

      <section className="tt-more">
        <div className="tt-wrap">
          <h2 className="tt-h2">Keep reading</h2>
          <div className="tt-related">
            {more.map((p) => <Link key={p.slug} href={`/blog/${p.slug}`}><b>{p.title}</b><span>{p.readMins} min read</span></Link>)}
          </div>
        </div>
      </section>

      <nav className="tt-wrap tt-related" aria-label="Related programs">
        {post.relatedPrograms.map((r) => <Link key={r.href} href={r.href}><b>{r.label}</b><span>{r.desc}</span></Link>)}
      </nav>

      <ClosingCall heading="Want help with this?" body="Tell us the year level and the goal. We will tell you where we would start." />
    </main>
  )
}
