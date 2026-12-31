import { highSchool } from '../programs/high-school'
import type { Subject } from './types'

export const vceMethods: Subject = {
  path: '/programs/high-school/vce-methods',
  name: 'VCE Maths Methods Tutoring',
  breadcrumb: 'VCE Mathematical Methods',
  meta: {
    title: 'VCE Mathematical Methods Tutoring Melbourne | Titanium Tutoring',
    description: 'VCE Maths Methods tutoring for Years 11 and 12, in Melbourne and online. 90-minute weekly classes, practice SACs and full exam preparation. Book a free call.',
  },
  teaches: ['Functions and Graphs', 'Differential Calculus', 'Integral Calculus', 'Probability', 'Statistics'],
  region: 'Melbourne, Victoria',
  promise: { first: 'You know the maths.', before: 'Now get the', mark: 'marks', after: 'for it.' },
  classes: 'High-performing 90-minute weekly classes for Years 11 and 12, across Melbourne and online.',
  photo: {
    src: '/lecture.jpg',
    alt: 'A Titanium tutor explaining the last question of an exam, with a chart of how few students got each part',
    note: ['Only 7% got part 5ci.', 'We teach that part.'],
    // A circle around "5ci. 7%" on the slide, then an arrow down to the note
    pen: [
      'M268 372C232 344 146 356 128 398C112 438 170 452 220 440C276 426 300 384 262 366C244 358 222 358 206 362',
      'M126 412C70 470 52 580 84 706M58 676L86 712L108 670',
    ],
  },
  results: {
    heading: 'Some of our students’ ATARs',
    items: [{ result: '99.95', name: 'Our top ATAR' }, ...highSchool.results.items],
  },
  features: {
    heading: 'Our secret to 40+ study scores',
    groups: [
      {
        title: 'Every week',
        items: [
          { icon: 'graduation-cap', title: '90-minute weekly class' },
          { icon: 'book-open', title: 'Course workbooks' },
          { icon: 'zap', title: 'Timed challenges' },
          { icon: 'chart-column', title: 'Progress tracking' },
        ],
      },
      {
        title: 'For every SAC',
        items: [
          { icon: 'file-pen-line', title: 'Practice SACs' },
          { icon: 'target', title: 'Personal study plan' },
          { icon: 'brain', title: 'Mistake bank' },
          { icon: 'messages-square', title: 'Feedback on your SACs' },
        ],
      },
      {
        title: 'For the exams',
        items: [
          { icon: 'trophy', title: 'The A+ question vault' },
          { icon: 'calculator', title: 'CAS mastery' },
          { icon: 'clipboard-check', title: 'Full practice exams' },
          { icon: 'flame', title: 'Revision intensives' },
        ],
      },
    ],
  },
  topics: {
    heading: 'No surprises on exam day',
    folders: [
      {
        tab: 'Functions',
        title: 'Functions and graphs',
        points: ['Domain, range and notation', 'Transformations', 'Polynomial, exponential and log functions', 'Circular functions', 'Inverse and composite functions', 'Reading and sketching graphs'],
      },
      {
        tab: 'Calculus',
        title: 'Differential calculus',
        points: ['Derivatives from first principles', 'Chain, product and quotient rules', 'Exponential, log and trig derivatives', 'Tangents and rates of change', 'Optimisation', 'Extended response technique'],
      },
      {
        tab: 'Integration',
        title: 'Integral calculus',
        points: ['Antidifferentiation', 'Definite integrals', 'The Fundamental Theorem of Calculus', 'Area between curves', 'The trapezium rule', 'Checking bounds and signs'],
      },
      {
        tab: 'Probability',
        title: 'Probability and statistics',
        points: ['Discrete and continuous random variables', 'Binomial distributions', 'Normal distributions', 'Conditional probability', 'Confidence intervals', 'CAS technique'],
      },
    ],
  },
  founder: {
    heading: 'Dear student,',
    opening: 'I failed my first maths test in Australia.',
    before: [
      'I’d just moved here from Saudi Arabia, in Year 10. I didn’t know what trigonometry was. I was the clueless one at the back of the class, asking my friends for help.',
      'I got a D in the exam. Then, when it was time to pick subjects, my teacher told me:',
    ],
    said: '“You’ll barely pass Methods.”',
    after: [
      'So I spent that summer on Methods. Every concept, from every book I could find: American, British, Indian, Korean, Chinese, IB.',
      'The very next year, I topped my cohort at a select-entry school. The friends I used to ask for help were now asking me.',
      'That’s why I teach. Nobody should feel that helpless in Methods. You only need to ask.',
    ],
    end: 'If a Year 10 failure can do it, so can you.',
    caption: 'From a D to a doctor.',
  },
  score: {
    heading: 'Three results make your study score',
    parts: [
      { percent: 40, label: 'School SACs' },
      { percent: 20, label: 'Exam 1, no CAS' },
      { percent: 40, label: 'Exam 2, with CAS' },
    ],
  },
  year: {
    heading: ['We finish early.', 'Then it’s all exam prep.'],
    bars: [
      { label: 'Unit 3', from: 1, to: 4.5 },
      { label: 'Unit 4', from: 4.5, to: 7 },
      { label: 'SAC practice', from: 1.4, to: 7 },
      { label: 'Exam prep', from: 7, to: 9.8 },
    ],
    exams: { from: 9.8, to: 10.95 },
  },
  quote: {
    headline: 'Then it clicked.',
    text: 'I struggled with Mathematical Methods all year. Within six weeks of joining Titanium my exam scores jumped two grades. The structured approach finally made calculus click for me.',
    name: 'Jordan K., student',
    result: 'ATAR 96.85',
  },
  faqs: [
    { q: 'How many sessions a week?', a: 'Most students need one or two, depending on the unit and how close the next SAC is.' },
    { q: 'Can you help if we are behind mid-year?', a: 'Yes. We start with a diagnostic to find which topics are incomplete, then cover those gaps before the next SAC.' },
    { q: 'Is it in person or online?', a: 'In person in Melbourne, and online anywhere in Australia.' },
    { q: 'Methods or Specialist?', a: 'Methods covers functions, calculus, probability and statistics. Specialist goes further into complex numbers, vectors and mechanics.' },
  ],
  closing: {
    heading: 'Bring us your worst SAC.',
    body: 'We’ll show you where the marks went and what we’d do about it. The call is free, and you keep the plan either way.',
  },
}
