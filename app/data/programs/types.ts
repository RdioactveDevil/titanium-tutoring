import type { IconName } from '@/app/components/site/Icon'
import type { TestimonialCategory } from '@/app/data/testimonials'

export type Tile = { topic: string; label: string; name?: string; icon: IconName }

export type Tab = {
  /** Links a tab to its hero tile. Tabs in different answers can share a topic. */
  topic: string
  label: string
  title: string
  icon: IconName
  desc: string
  points: string[]
  guide?: string
}

export type Answer = {
  id: string
  label: string
  note: string
  heading: string
  tabs: string[]
  /** Tabs that only appear when their hero tile was tapped. */
  extras?: string[]
  /** Switches straight to another answer instead of asking again. */
  swap?: { to: string; label: string }
}

export type PickerData = {
  question: string
  /** Storage key. Pages that share a key ask the visitor only once. */
  remember: string
  changeLabel: string
  otherwise: string
  preview: { heading: string; title: string; tabs: string[]; icon: IconName }
  answers: Answer[]
  tabs: Record<string, Tab>
}

export type Quote = { quote: string; name: string; result: string }

export type Program = {
  slug: string
  path: string
  breadcrumb: string
  /** The page this one sits under, when that is not Programs itself. */
  parent?: { name: string; path: string }
  headline: string[]
  intro: string
  tiles: Tile[]
  picker: PickerData
  results: { heading: string; items: { result: string; name: string }[] }
  feature: {
    visual:
      | { kind: 'photo'; src: string; alt: string; position: string }
      | { kind: 'icon'; icon: IconName }
      | { kind: 'founder' }
    heading: string
    body: string
    quote: Quote
  }
  timing: { heading: string; items: { title: string; body: string }[] }
  reviews: { heading: string; items: Quote[] }
  faqs: { q: string; a: string }[]
  related: { title: string; body: string; href: string }[]
  closing: { heading: string; body: string }
  course: {
    name: string
    description: string
    level: string
    teaches: string[]
    reviewCategories: TestimonialCategory[]
  }
}
