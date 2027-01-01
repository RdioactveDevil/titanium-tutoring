'use client'
import Link from 'next/link'
import { useState } from 'react'
import Icon, { type IconName } from '../components/site/Icon'

export type PostCard = { slug: string; title: string; cat: string; readMins: number; icon: IconName }

export default function BlogList({ posts }: { posts: PostCard[] }) {
  const [cat, setCat] = useState('All')
  const cats = ['All', ...new Set(posts.map((p) => p.cat))]
  const shown = posts.filter((p) => cat === 'All' || p.cat === cat)
  return (
    <section className="tt-wrap tt-subjects tt-posts">
      <div className="tt-pills" role="group" aria-label="Filter by topic">
        {cats.map((c) => <button key={c} type="button" className={`tt-pill${c === cat ? ' is-on' : ''}`} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      <p className="tt-sr" aria-live="polite">{shown.length} articles</p>
      <div>
        {shown.map((p) => (
          <Link key={p.slug} href={`/blog/${p.slug}`} className="tt-tone-white">
            <div><h3>{p.title}</h3><div><span>{p.cat}</span><span>{p.readMins} min</span></div></div>
            <Icon name={p.icon} />
          </Link>
        ))}
      </div>
    </section>
  )
}
