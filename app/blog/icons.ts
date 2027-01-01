import type { IconName } from '../components/site/Icon'
import type { Post } from '../data/posts'

const bySubject: [RegExp, IconName][] = [
  [/chemistry/, 'chemistry'], [/biology/, 'biology'], [/english|writing/, 'english'], [/methods/, 'methods'],
  [/interview/, 'bubble'], [/abstract/, 'shapes'], [/atar|entry-requirements/, 'bars'], [/selection|tutor/, 'flag'],
]
const byCategory: Record<string, IconName> = {
  VCE: 'methods', SACE: 'test', Medical: 'stethoscope', 'Selective Entry': 'flag', NAPLAN: 'pencil', Scholarship: 'medal',
}

export function postIcon(post: Pick<Post, 'slug' | 'cat'>): IconName {
  return bySubject.find(([words]) => words.test(post.slug))?.[1] ?? byCategory[post.cat] ?? 'test'
}
