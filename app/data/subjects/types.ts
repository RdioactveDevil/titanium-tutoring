import type { IconName } from '@/app/programs/medmaxxers/Icon'

export type Subject = {
  path: string
  /** Shown as the page headline and used as the course name. */
  name: string
  breadcrumb: string
  meta: { title: string; description: string }
  teaches: string[]
  region: string
  /** "You know the maths. Now get the [marks] for it." */
  promise: { first: string; before: string; mark: string; after: string }
  classes: string
  /** A 4:3 photo. `pen` holds red pen strokes, drawn on a 1200 by 900 grid over it. */
  photo: { src: string; alt: string; note?: [string, string]; pen?: string[] }
  results: { heading: string; items: { result: string; name: string }[] }
  features: { heading: string; groups: { title: string; items: { icon: IconName; title: string }[] }[] }
  topics: { heading: string; folders: { tab: string; title: string; points: string[] }[] }
  /** A letter in the founder's own words. `said` is the line a teacher once told them, written in red pen.
   *  Only for the subject the story is about. Without one, the review takes its place. */
  founder?: { heading: string; opening: string; before: string[]; said: string; after: string[]; end: string; caption: string }
  score: { heading: string; parts: { percent: number; label: string }[] }
  /** Months count from 0 (start of January) to 11 (end of November). Left out until we know when teaching finishes. */
  year?: { heading: [string, string]; bars: { label: string; from: number; to: number }[]; exams: { from: number; to: number } }
  quote: { headline: string; text: string; name: string; result: string }
  faqs: { q: string; a: string }[]
  closing: { heading: string; body: string }
}
