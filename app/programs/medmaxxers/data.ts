import type { IconName } from './Icon'

/** Standard price, and the price for the first FOUNDING_PLACES families, locked in for 2027. */
export const HOURLY = 60
export const FOUNDING_HOURLY = 55
export const FOUNDING_PLACES = 10
/** Three 1.5-hour classes. */
export const WEEKLY_HOURS = 4.5

type Feature = { icon: IconName; title: string; text: string }

export const subjects: { tab: string; name: string; features: Feature[] }[] = [
  {
    tab: 'Methods',
    name: 'Mathematical Methods',
    features: [
      { icon: 'graduation-cap', title: 'Weekly 90-Minute Masterclasses', text: 'Learn it, practise it and test it in one class.' },
      { icon: 'book-open', title: 'Exclusive Course Workbooks', text: 'Written for this program, with full worked solutions.' },
      { icon: 'target', title: 'Personalised Study Plans', text: 'Know exactly what to work on each week.' },
      { icon: 'messages-square', title: 'Academic Support Between Classes', text: 'Stuck on homework? Ask us before the next class.' },
      { icon: 'trophy', title: 'The A+ Question Vault', text: 'Our hardest exam-style questions, sorted by skill.' },
      { icon: 'chart-column', title: 'Live Performance Tracking', text: 'See every quiz and test result in one place.' },
      { icon: 'zap', title: 'Weekly Timed Challenges', text: 'Build speed without losing accuracy.' },
      { icon: 'file-pen-line', title: 'School Test Preparation', text: 'Practice tests before each of your school tests.' },
      { icon: 'brain', title: 'Personalised Mistake Bank', text: "Your errors, retested until they're gone." },
      { icon: 'calculator', title: 'Calculator Mastery', text: 'The shortcuts that save minutes in an exam.' },
      { icon: 'clipboard-check', title: 'Full Practice Exams', text: 'Sit a whole paper, then go through it with your tutor.' },
      { icon: 'flame', title: 'Exam Revision Intensives', text: 'Extra sessions when it matters most.' },
    ],
  },
  {
    tab: 'Chemistry',
    name: 'Chemistry',
    features: [
      { icon: 'graduation-cap', title: 'Weekly 90-Minute Masterclasses', text: 'One big idea explained, practised and tested.' },
      { icon: 'book-open', title: 'Exclusive Course Workbooks', text: 'Clear diagrams, notes and full worked solutions.' },
      { icon: 'target', title: 'Personalised Study Plans', text: 'Know exactly what to work on each week.' },
      { icon: 'messages-square', title: 'Academic Support Between Classes', text: 'Stuck on homework? Ask us before the next class.' },
      { icon: 'trophy', title: 'The A+ Question Vault', text: 'Our hardest exam-style questions, sorted by skill.' },
      { icon: 'chart-column', title: 'Live Performance Tracking', text: 'See every quiz and test result in one place.' },
      { icon: 'pen-line', title: 'Full-Mark Answer Training', text: 'Learn the wording that earns every mark.' },
      { icon: 'flask-conical', title: 'Practical Report Coaching', text: 'Feedback on how to plan, analyse and evaluate.' },
      { icon: 'layers', title: 'Quick-Fire Flashcards', text: 'Key terms and reactions, five minutes a day.' },
      { icon: 'calculator', title: 'Calculation Drills', text: 'Practise until the maths feels automatic.' },
      { icon: 'clipboard-check', title: 'Full Practice Exams', text: 'Sit a whole paper, then go through it with your tutor.' },
      { icon: 'flame', title: 'Exam Revision Intensives', text: 'Extra sessions when it matters most.' },
    ],
  },
  {
    tab: 'UCAT',
    name: 'UCAT, then admissions',
    features: [
      { icon: 'graduation-cap', title: 'Weekly 90-Minute Masterclasses', text: 'UCAT until test day, then admissions.' },
      { icon: 'target', title: 'Personalised Study Plans', text: 'Built around your weakest section.' },
      { icon: 'lightbulb', title: 'The Strategy Playbook', text: 'A clear method for every question type.' },
      { icon: 'trophy', title: 'The UCAT Question Vault', text: 'Practice for all four sections of the test.' },
      { icon: 'timer', title: 'Timed Section Sprints', text: 'Learn to answer, guess or move on.' },
      { icon: 'monitor', title: 'Full Mock UCATs', text: 'On a computer, then reviewed question by question.' },
      { icon: 'chart-column', title: 'Live Score Tracking', text: 'See every section move from mock to mock.' },
      { icon: 'messages-square', title: 'Academic Support Between Classes', text: 'Stuck on homework? Ask us before the next class.' },
      { icon: 'file-pen-line', title: 'Application Coaching', text: 'Help with every form, preference and deadline.' },
      { icon: 'mic', title: 'Mock Interview Circuits', text: 'Practise under pressure, with feedback every time.' },
      { icon: 'stethoscope', title: 'Ethics and Role-Play Training', text: 'Handle the hard conversations calmly.' },
      { icon: 'compass', title: 'Your University Game Plan', text: 'Where to apply, and a strong plan B.' },
    ],
  },
]

/** `value` is dollars per term. Items without one show as "Included". */
export const extras: { name: string; text: string; value?: number }[] = [
  { name: 'GradeFarm', text: 'Unlimited online practice questions.', value: 210 },
  { name: 'Medical admissions strategy sessions', text: 'Plan where to apply, and what each university looks for.', value: 150 },
  { name: 'Complete resource library', text: 'Notes, worksheets and worked solutions for all three subjects.', value: 150 },
  { name: 'Mock UCAT examinations', text: 'Full tests under real conditions, then reviewed.', value: 150 },
  { name: 'Monthly doctor mentoring', text: 'With our founder, Dr Adhyayan Verma, who has been through it.', value: 120 },
  { name: 'Academic support between classes', text: 'Stuck on homework? Ask us before the next class.', value: 200 },
  { name: 'School assessment preparation', text: 'Get ready for each test and assignment.', value: 100 },
  { name: 'MedMaxxers private community', text: 'Students who all want what you want.' },
  { name: 'Personalised progress reports', text: "So families always know how it's going." },
  { name: 'Mock interviews after UCAT', text: 'Practise until they feel familiar.' },
  { name: 'University application support', text: 'Help with forms, preferences and deadlines.' },
]

export const extrasTotal = extras.reduce((sum, e) => sum + (e.value ?? 0), 0)

export const dollars = (n: number) => `$${n.toLocaleString('en-AU', { minimumFractionDigits: n % 1 ? 2 : 0 })}`

export const faqs: { q: string; a: string }[] = [
  { q: 'How much does it cost in total?', a: 'The first 10 families pay $2,475 for a 10-week term, at $55 an hour. Once those places are gone, it costs $2,700 for a 10-week term, at $60 an hour. Term 4 is shorter because of exams, so you only pay for the classes we run. Both prices cover all three weekly classes, and the extras are included.' },
  { q: 'How does the price for the first 10 families work?', a: 'The first 10 families to accept a place pay $55 an hour for all of 2027. Once those places are gone, new families pay $60 an hour. Everyone gets the same classes and extras.' },
  { q: 'When and where are the classes?', a: 'We confirm days, times and location with your offer, before you commit to anything.' },
  { q: 'Why keep the third class once the UCAT is done?', a: "Because the work isn't finished. Applications are due and some medical schools interview, so that class switches to applications and interview practice." },
  { q: 'Can my child take only one or two of the subjects?', a: 'Yes, as regular Titanium group classes at the standard rate. The MedMaxxers price is for all three together.' },
  { q: 'Does every medical school require Methods and Chemistry?', a: "No, but they're the most common choice for future med students, and the most useful. Together they keep the widest range of universities open to you, and both tend to scale well, which helps your ATAR. Every university sets its own prerequisites, so we check your subjects against your preferences at the family meeting." },
  { q: 'My child is in Year 11. Can they apply?', a: "Register your interest with the same form. We'll contact you when a Year 11 group opens." },
]
