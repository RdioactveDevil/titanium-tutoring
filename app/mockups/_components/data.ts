import { testimonials } from '../../data/testimonials'

export const programs = [
  { href: '/programs/primary-school', name: 'Primary school', years: 'Years 1–6', desc: 'Reading, writing and maths foundations, plus early selective-entry preparation.' },
  { href: '/programs/middle-school', name: 'Middle school', years: 'Years 7–9', desc: 'Maths and English, and the essay-writing program for Years 6 to 8.' },
  { href: '/programs/high-school', name: 'VCE and SACE', years: 'Years 10–12', desc: 'Maths Methods, Physics, Chemistry, Biology and English, taught to each study design.' },
  { href: '/programs/middle-school/hast-exam', name: 'Selective entry and scholarships', years: 'HAST and school exams', desc: 'Weekly classes for Suzanne Cory, Melbourne High, Mac.Rob and private-school scholarships.' },
  { href: '/programs/naplan', name: 'NAPLAN', years: 'Years 3, 5, 7 and 9', desc: 'Numeracy and literacy skills that carry on into high school.' },
  { href: '/programs/medical-school-admissions', name: 'Medical school admissions', years: 'UCAT and interviews', desc: 'UCAT practice, mock MMIs and application planning with a current medical student.' },
]

// Positions are fractions of the hero, kept to the left and right edges so
// the named stars never sit under the centred headline on wide screens.
export const namedStars = [
  { name: 'Alex Fazzioni', result: 'ATAR 98.55', x: 0.1, y: 0.24 },
  { name: 'Tanelle Galea', result: 'Bond University Medicine', x: 0.19, y: 0.5 },
  { name: 'Ethan Zhou', result: 'Melbourne High School', x: 0.08, y: 0.72 },
  { name: 'Mei Lin', result: 'Scholarship, top award', x: 0.24, y: 0.84 },
  { name: 'Kevin Zhao', result: 'AMC Distinction', x: 0.78, y: 0.18 },
  { name: 'Jordan Kaur', result: 'ATAR 96.85', x: 0.9, y: 0.38 },
  { name: "Sean O'Brien", result: 'State Mathematics Olympiad', x: 0.81, y: 0.62 },
  { name: 'Anika Patel', result: "MacRobertson Girls' High", x: 0.92, y: 0.82 },
]

export const resultGroups = [
  { heading: 'ATAR', items: ['Alex Fazzioni, 98.55', 'Isabella Santos, 97.85', 'Jordan Kaur, 96.85', 'Rohan Pillai, 95.00', 'Sophie Andreou, 94.30'] },
  { heading: 'Selective schools', items: ['Ethan Zhou, Melbourne High', "Anika Patel, MacRobertson Girls'", 'William H., Suzanne Cory', 'John Monash Science School'] },
  { heading: 'Scholarships', items: ['Mei Lin, top award', 'Jasmine Manning', 'James R., two offers', 'Sam W., private school'] },
  { heading: 'Medicine', items: ['Tanelle Galea, Bond', 'Arjun M., UNSW', 'UCAT 90th percentile'] },
  { heading: 'Competitions', items: ['Kevin Zhao, AMC Distinction', "Sean O'Brien, State Olympiad", 'Lucas P., AMOC squad', 'Celine W., AMC top 10%'] },
]

const byBadge = (badge: string) => {
  const t = testimonials.find(x => x.badge === badge)
  if (!t) throw new Error(`No testimonial with badge ${badge}`)
  return t
}

export const quotes = {
  naplan: byBadge('NAPLAN Band 9'),
  atar: byBadge('ATAR 98.55'),
  medicine: byBadge('Bond University Medicine'),
  scholarship: byBadge('Scholarship Winner'),
  methods: byBadge('ATAR 96.85'),
  ucat: byBadge('UCAT 90th Percentile'),
  amc: byBadge('AMC Distinction'),
}

export const press = ['The Advertiser', 'Herald Sun', 'The Daily Telegraph', 'The Courier-Mail']

export const phone = { href: 'tel:+61456753747', label: '0456 753 747' }
