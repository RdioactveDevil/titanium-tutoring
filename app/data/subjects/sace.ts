import { highSchool } from '../programs/high-school'
import type { Subject } from './types'
import { vceMethods } from './vce-methods'

type Group = Subject['features']['groups'][number]

const everyWeek: Group = vceMethods.features.groups[0]

const everySat: Group = {
  title: 'For every SAT',
  items: [
    { icon: 'file-pen-line', title: 'Practice SATs' },
    { icon: 'target', title: 'Personal study plan' },
    { icon: 'brain', title: 'Mistake bank' },
    { icon: 'messages-square', title: 'Feedback on your SATs' },
  ],
}

const forTheExam = (skill: Group['items'][number]): Group => ({
  title: 'For the exam',
  items: [
    { icon: 'trophy', title: 'The A+ question vault' },
    skill,
    { icon: 'clipboard-check', title: 'Full practice exams' },
    { icon: 'flame', title: 'Revision intensives' },
  ],
})

/** Investigations and SATs together are 70% of a science grade. */
const scienceFeatures: Group[] = [
  everyWeek,
  {
    title: 'For the first 70%',
    items: [everySat.items[0], { icon: 'flask-conical', title: 'Investigation skills' }, everySat.items[2], everySat.items[3]],
  },
  forTheExam(everySat.items[1]),
]

/** The founder's story, cut down for the subjects it is not about. */
const shortLetter: Subject['founder'] = {
  ...vceMethods.founder,
  after: [
    'The very next year, I topped my cohort in Methods. The friends I used to ask for help were now asking me.',
    'That’s why I teach. Nobody should feel that helpless in any subject. You only need to ask.',
  ],
}

const scienceScore: Subject['score'] = {
  heading: 'Three results make your grade',
  parts: [
    { percent: 30, label: 'Investigations' },
    { percent: 40, label: 'SATs at school' },
    { percent: 30, label: 'Final exam' },
  ],
}

const scienceQuote: Subject['quote'] = {
  headline: 'My weakest links.',
  text: 'Physics and Chemistry were my weakest links. Titanium matched me with a tutor who specialised in both and the targeted attention made a massive difference.',
  name: 'Rohan P., student',
  result: 'ATAR 95.00',
}

type Own = Pick<Subject, 'path' | 'name' | 'breadcrumb' | 'teaches' | 'promise' | 'topics' | 'score' | 'quote'> & {
  /** How the subject is named in the search description. */
  subject: string
  features: Group[]
  founder?: Subject['founder']
  faq: { q: string; a: string }
  worst?: string
  note?: [string, string]
  help?: string
}

const sace = ({ subject, features, founder = shortLetter, faq, worst = 'SAT', note, help = 'practice SATs and full exam preparation', ...own }: Own): Subject => ({
  ...own,
  meta: {
    title: `${own.breadcrumb} Tutoring Adelaide | Titanium Tutoring`,
    description: `${subject} tutoring for Stage 1 and Stage 2, in Adelaide and online. 90-minute weekly classes, ${help}. Book a free call.`,
  },
  region: 'Adelaide, South Australia',
  classes: 'High-performing 90-minute weekly classes for Years 11 and 12, across Adelaide and online.',
  photo: {
    src: '/class-group.jpg',
    alt: 'A Titanium tutor with a tablet working through a problem with three students around a table',
    note: note ?? ['70% is decided before the exam.', 'We start there.'],
  },
  results: vceMethods.results,
  features: { heading: 'Our secret to an A+', groups: features },
  founder,
  faqs: [
    { q: 'How often are classes?', a: 'Every week, for 90 minutes.' },
    { q: 'Can you help if we are behind mid-year?', a: 'Yes. We start with a diagnostic to find which topics are incomplete, then cover those gaps before the next assessment.' },
    { q: 'Is it in person or online?', a: 'In person in Adelaide, and online anywhere in Australia.' },
    faq,
  ],
  closing: { heading: `Bring us your worst ${worst}.`, body: vceMethods.closing.body },
})

const hs = highSchool.path

export const saceMethods = sace({
  path: `${hs}/sace-methods`,
  name: 'SACE Maths Methods Tutoring',
  breadcrumb: 'SACE Mathematical Methods',
  subject: 'SACE Maths Methods',
  teaches: ['Differential Calculus', 'Integral Calculus', 'Logarithmic Functions', 'Random Variables', 'Normal Distribution', 'Confidence Intervals'],
  promise: vceMethods.promise,
  features: [everyWeek, everySat, forTheExam({ icon: 'calculator', title: 'Calculator mastery' })],
  topics: {
    heading: 'No surprises on exam day',
    folders: [
      { tab: 'Calculus', title: 'Further differentiation', points: ['Chain, product and quotient rules', 'Exponential functions', 'Trigonometric functions', 'Logarithmic functions', 'Second derivatives and curve sketching', 'Optimisation'] },
      { tab: 'Integration', title: 'Integral calculus', points: ['Antidifferentiation', 'Area under a curve', 'Definite integrals', 'The Fundamental Theorem of Calculus', 'Area between curves', 'Motion and rates of change'] },
      { tab: 'Probability', title: 'Random variables', points: ['Discrete random variables', 'Expected value and standard deviation', 'Bernoulli and binomial distributions', 'Continuous random variables', 'Normal distributions', 'Standardising'] },
      { tab: 'Statistics', title: 'Sampling and confidence', points: ['Sample means and sums', 'The central limit theorem', 'Confidence intervals for a mean', 'Confidence intervals for a proportion', 'Choosing a sample size', 'Testing a claim'] },
    ],
  },
  founder: vceMethods.founder,
  score: {
    heading: 'Three results make your grade',
    parts: [
      { percent: 50, label: 'SATs at school' },
      { percent: 20, label: 'Investigation' },
      { percent: 30, label: 'Final exam' },
    ],
  },
  quote: vceMethods.quote,
  faq: { q: 'Do you help with the investigation?', a: 'Yes. We teach how to plan, analyse and write one up against the performance standards. The work you hand in stays your own.' },
})

const investigationFaq = { q: 'Do you help with investigations?', a: 'Yes. We teach how to design one, analyse the data and write the report against the performance standards. The work you hand in stays your own.' }

export const sacePhysics = sace({
  path: `${hs}/sace-physics`,
  name: 'SACE Physics Tutoring',
  breadcrumb: 'SACE Physics',
  subject: 'SACE Physics',
  teaches: ['Motion and Relativity', 'Electricity and Magnetism', 'Light and Atoms', 'Physics Investigations'],
  promise: { first: 'You know the formulas.', before: 'Now get the', mark: 'marks', after: 'for them.' },
  features: scienceFeatures,
  topics: {
    heading: 'No surprises on exam day',
    folders: [
      { tab: 'Motion', title: 'Motion and relativity', points: ['Projectile motion', 'Forces and momentum', 'Circular motion', 'Gravitation and satellites', 'Einstein’s relativity', 'Multi-step problems'] },
      { tab: 'Electricity', title: 'Electricity and magnetism', points: ['Electric fields', 'Charges moving in electric fields', 'Magnetic fields', 'Charges moving in magnetic fields', 'Electromagnetic induction', 'Generators and transformers'] },
      { tab: 'Light', title: 'Light and atoms', points: ['Wave behaviour of light', 'Interference and diffraction', 'Wave-particle duality', 'The photoelectric effect', 'Structure of the atom', 'The Standard Model'] },
      { tab: 'Practicals', title: 'Investigations', points: ['Designing an experiment', 'Choosing variables', 'Graphs and lines of best fit', 'Uncertainty and error', 'Evaluating a method', 'Science as a human endeavour'] },
    ],
  },
  score: scienceScore,
  quote: scienceQuote,
  faq: investigationFaq,
})

export const saceChemistry = sace({
  path: `${hs}/sace-chemistry`,
  name: 'SACE Chemistry Tutoring',
  breadcrumb: 'SACE Chemistry',
  subject: 'SACE Chemistry',
  teaches: ['Monitoring the Environment', 'Managing Chemical Processes', 'Organic and Biological Chemistry', 'Managing Resources'],
  promise: { first: 'You know the reactions.', before: 'Now get the', mark: 'marks', after: 'for them.' },
  features: scienceFeatures,
  topics: {
    heading: 'No surprises on exam day',
    folders: [
      { tab: 'Monitoring', title: 'Monitoring the environment', points: ['Global warming and climate change', 'Photochemical smog', 'Volumetric analysis', 'Titration calculations', 'Chromatography', 'Atomic spectroscopy'] },
      { tab: 'Processes', title: 'Managing chemical processes', points: ['Rates of reactions', 'Energy profile diagrams', 'Equilibrium and yield', 'Le Chatelier’s principle', 'Equilibrium constants', 'Optimising production'] },
      { tab: 'Organic', title: 'Organic and biological chemistry', points: ['Alcohols, aldehydes and ketones', 'Carbohydrates', 'Carboxylic acids and esters', 'Amines and amides', 'Triglycerides', 'Proteins'] },
      { tab: 'Resources', title: 'Managing resources', points: ['Fuels and energy', 'Galvanic cells', 'Water treatment', 'Soil chemistry', 'Metals and polymers', 'Recycling materials'] },
    ],
  },
  score: scienceScore,
  quote: scienceQuote,
  faq: investigationFaq,
})

export const saceBiology = sace({
  path: `${hs}/sace-biology`,
  name: 'SACE Biology Tutoring',
  breadcrumb: 'SACE Biology',
  subject: 'SACE Biology',
  teaches: ['DNA and Proteins', 'Cells as the Basis of Life', 'Homeostasis', 'Evolution'],
  promise: { first: 'You know the content.', before: 'Now get the', mark: 'marks', after: 'for it.' },
  features: scienceFeatures,
  topics: {
    heading: 'No surprises on exam day',
    folders: [
      { tab: 'DNA', title: 'DNA and proteins', points: ['DNA structure and replication', 'Transcription and translation', 'Enzymes', 'Gene expression', 'Mutations', 'DNA technology'] },
      { tab: 'Cells', title: 'Cells as the basis of life', points: ['Cell structure', 'Membrane transport', 'Photosynthesis and respiration', 'Cell metabolism', 'Mitosis and meiosis', 'Cell culture'] },
      { tab: 'Homeostasis', title: 'Homeostasis', points: ['Stimulus and response', 'The nervous system', 'Hormones', 'Blood glucose', 'Body temperature', 'Water balance'] },
      { tab: 'Evolution', title: 'Evolution', points: ['Evidence and phylogenetic trees', 'Natural selection', 'Gene pools and genetic drift', 'Speciation', 'Succession', 'Human impact on biodiversity'] },
    ],
  },
  score: scienceScore,
  quote: {
    headline: 'Never lost in a crowd.',
    text: 'The small group format meant my questions never got lost in a crowd. Every session felt like a one-on-one because the groups were so tight.',
    name: 'Marcus Y., student',
    result: 'ATAR 93.75',
  },
  faq: investigationFaq,
})

export const saceEnglish = sace({
  path: `${hs}/sace-english`,
  name: 'SACE English Tutoring',
  breadcrumb: 'SACE English',
  subject: 'SACE English',
  teaches: ['Responding to Texts', 'Creating Texts', 'Writer’s Statement', 'Comparative Analysis'],
  promise: { first: 'You’ve read the book.', before: 'Now get the', mark: 'marks', after: 'for it.' },
  help: 'detailed essay feedback and comparative analysis support',
  // Stage 2 English has no exam: the external 30% is a written comparative analysis
  note: ['There’s no exam in English.', 'So every draft counts.'],
  features: [
    { title: 'Every week', items: [everyWeek.items[0], everyWeek.items[1], { icon: 'pen-line', title: 'Timed writing' }, everyWeek.items[3]] },
    {
      title: 'For every task',
      items: [
        { icon: 'file-pen-line', title: 'Practice responses' },
        { icon: 'target', title: 'Personal study plan' },
        { icon: 'brain', title: 'Mistake bank' },
        { icon: 'messages-square', title: 'Feedback on your writing' },
      ],
    },
    {
      title: 'For the final essay',
      items: [
        { icon: 'trophy', title: 'A+ essay examples' },
        { icon: 'book-open', title: 'Choosing your two texts' },
        { icon: 'layers', title: 'Essay planning' },
        { icon: 'compass', title: 'Comparison technique' },
      ],
    },
  ],
  topics: {
    heading: 'Every task, covered',
    folders: [
      { tab: 'Responding', title: 'Responding to texts', points: ['Finding an argument', 'Topic sentences', 'Embedding quotes', 'Explaining the effect', 'Film and visual texts', 'Oral responses'] },
      { tab: 'Creating', title: 'Creating texts', points: ['Narratives', 'Persuasive writing', 'Memoir and reflection', 'Voice and point of view', 'Structure', 'Editing'] },
      { tab: 'Statement', title: 'Writer’s statement', points: ['Purpose', 'Audience', 'Context', 'Explaining your choices', 'Language and style', 'Staying inside the word limit'] },
      { tab: 'Comparing', title: 'Comparative analysis', points: ['Choosing two texts', 'Writing the question', 'One argument across both texts', 'Integrated paragraphs', 'Comparing language and style', 'Conclusions'] },
    ],
  },
  score: {
    heading: 'Three results make your grade',
    parts: [
      { percent: 30, label: 'Responding to texts' },
      { percent: 40, label: 'Creating texts' },
      { percent: 30, label: 'Final essay' },
    ],
  },
  quote: {
    headline: 'Every habit, tracked.',
    text: 'The essay feedback I received was more detailed than anything my school teacher provided. My tutor tracked my writing habits across every submission and helped me eliminate recurring weaknesses one by one.',
    name: 'Isabella S., student',
    result: 'ATAR 97.85',
  },
  worst: 'essay',
  faq: { q: 'Is there an exam in SACE English?', a: 'No. The final 30% is a comparative analysis of two texts you choose, up to 2,000 words, marked by the SACE Board.' },
})
