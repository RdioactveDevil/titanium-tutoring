import Link from 'next/link'
import Icon from '../components/site/Icon'
import { ClosingCall } from '../components/site/Sections'
import { posts } from '../data/posts'
import BlogList from './BlogList'
import { postIcon } from './icons'

const sorted = [...posts].sort((a, b) => b.date.localeCompare(a.date))

export default function Blog() {
  const [latest, ...rest] = sorted
  return (
    <main className="tt">
      <section className="tt-wrap tt-page-hero">
        <h1>What we tell our own students</h1>
        <p className="tt-lead">Exams, subjects and entry tests, explained by the people who teach them.</p>
      </section>
      <div className="tt-wrap">
        <Link href={`/blog/${latest.slug}`} className="tt-latest">
          <div>
            <i>Latest</i>
            <b>{latest.title}</b>
            <p>{latest.excerpt}</p>
          </div>
          <div className="tt-latest-art"><Icon name={postIcon(latest)} /></div>
        </Link>
      </div>
      <BlogList posts={rest.map((p) => ({ slug: p.slug, title: p.title, cat: p.cat, readMins: p.readMins, icon: postIcon(p) }))} />
      <ClosingCall heading="Want this for your child?" body="Tell us the year level and the goal. We will tell you where we would start." />
    </main>
  )
}
