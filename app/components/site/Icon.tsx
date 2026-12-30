// Line drawings used on tiles, cards and panels. The line follows the text
// colour; the two fills come from the tone class around it (see site.css).
const drawings = {
  methods: <><path d="M20 100V16M12 92h96"/><path d="M28 34c14 66 42 66 72-8V92H28z" fill="var(--i-fill)" stroke="none"/><path d="M28 34c14 66 42 66 72-8"/><path d="M58 88 108 50" strokeDasharray="2 8"/><circle cx="80" cy="62" r="6" fill="var(--i-alt)"/></>,
  specialist: <><path d="M24 44 60 24l36 20-36 20z" fill="var(--i-fill)"/><path d="M24 44v40l36 20V64M96 44v40l-36 20"/><path d="M60 104 100 14m0 0-12 8m12-8 3 14"/></>,
  chemistry: <><path d="M34 74h52l12 22a8 8 0 0 1-7 12H29a8 8 0 0 1-7-12z" fill="var(--i-fill)" stroke="none"/><path d="M48 14h24M52 14v34L22 96a8 8 0 0 0 7 12h62a8 8 0 0 0 7-12L68 48V14M34 74h52"/><circle cx="50" cy="90" r="5" fill="var(--i-alt)"/><circle cx="70" cy="84" r="3.5" fill="var(--i-alt)"/></>,
  physics: <><ellipse cx="60" cy="60" rx="48" ry="18"/><ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(60 60 60)"/><ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(120 60 60)"/><circle cx="60" cy="60" r="11" fill="var(--i-fill)"/><circle cx="108" cy="60" r="5" fill="currentColor"/><circle cx="36" cy="18.500" r="5" fill="currentColor"/></>,
  biology: <><path d="M60 108c-40-20-44-60 0-94 44 34 40 74 0 94z" fill="var(--i-fill)"/><path d="M60 112V34M60 58l18-14M60 58 42 44M60 80l24-16M60 80 36 64"/></>,
  english: <><path d="M60 34C46 22 28 20 12 24v68c16-4 34-2 48 10z" fill="var(--i-fill)"/><path d="M60 34c14-12 32-14 48-10v68c-16-4-34-2-48 10z" fill="var(--i-alt)"/><path d="M72 46c8-4 16-6 24-6M72 60c8-4 16-6 24-6M72 74c6-3 10-4 16-5"/></>,
  blocks: <><rect x="42" y="16" width="36" height="36" rx="4" fill="var(--i-fill)"/><rect x="20" y="60" width="36" height="36" rx="4" fill="var(--i-alt)"/><rect x="64" y="60" width="36" height="36" rx="4" fill="var(--i-fill)"/><path d="M55 34h10M60 29v10M33 78h10M77 73l10 10M87 73 77 83"/></>,
  pencil: <><path d="M24 96l8-28 48-48 20 20-48 48z" fill="var(--i-alt)"/><path d="M70 30l20 20 10-10-20-20z" fill="var(--i-fill)"/><path d="M24 96l8-28 20 20z" fill="var(--i-fill)"/><path d="M64 100h36"/></>,
  test: <><rect x="24" y="22" width="72" height="84" rx="8" fill="var(--i-alt)"/><rect x="44" y="12" width="32" height="20" rx="6" fill="var(--i-fill)"/><path d="M38 52l6 6 10-12M38 80l6 6 10-12M66 54h18M66 82h18"/></>,
  medal: <><path d="M42 14l18 34 18-34M30 14h24M66 14h24"/><circle cx="60" cy="76" r="30" fill="var(--i-fill)"/><path d="M60 60l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="var(--i-alt)"/></>,
  shapes: <><circle cx="36" cy="38" r="20" fill="var(--i-fill)"/><rect x="66" y="18" width="38" height="38" rx="4" fill="var(--i-alt)"/><path d="M36 68l22 36H14z" fill="var(--i-alt)"/><path d="M85 68l20 18-20 18-20-18z" fill="var(--i-fill)"/></>,
  flame: <><path d="M62 12c4 22 32 32 32 60a34 34 0 0 1-68 0c0-16 10-24 14-36 6 4 8 10 8 16 10-8 16-22 14-40z" fill="var(--i-fill)"/><path d="M60 106c-12 0-18-8-18-17 0-10 10-14 14-24 10 8 22 14 22 25 0 9-7 16-18 16z" fill="var(--i-alt)"/></>,
  bubble: <><path d="M20 20h80a8 8 0 0 1 8 8v44a8 8 0 0 1-8 8H58l-22 22V80H20a8 8 0 0 1-8-8V28a8 8 0 0 1 8-8z" fill="var(--i-fill)"/><path d="M34 42h52M34 58h34"/></>,
  bars: <><path d="M16 14v90h92"/><rect x="28" y="66" width="18" height="38" fill="var(--i-alt)"/><rect x="55" y="46" width="18" height="58" fill="var(--i-fill)"/><rect x="82" y="24" width="18" height="80" fill="var(--i-alt)"/></>,
  flag: <><path d="M10 104l34-50 20 26 14-18 32 42z" fill="var(--i-alt)"/><path d="M44 54V14l30 11-30 12" fill="var(--i-fill)"/><path d="M10 104l34-50 20 26 14-18 32 42z"/></>,
  talk: <><path d="M16 18h52a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H40L26 72V58H16a6 6 0 0 1-6-6V24a6 6 0 0 1 6-6z" fill="var(--i-fill)"/><path d="M86 44h18a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6H94v14L80 86H54a6 6 0 0 1-6-6v-8" /><path d="M26 38h32"/></>,
  venn: <><circle cx="44" cy="60" r="32" fill="var(--i-fill)"/><circle cx="76" cy="60" r="32"/><path d="M60 32.300a32 32 0 0 1 0 55.400 32 32 0 0 1 0-55.400z" fill="var(--i-alt)"/></>,
  scales: <><path d="M60 16v84M36 104h48M22 34h76"/><path d="M22 34 8 68h28zM98 34 84 68h28z"/><path d="M8 68a14 14 0 0 0 28 0zM84 68a14 14 0 0 0 28 0z" fill="var(--i-fill)"/><circle cx="60" cy="20" r="6" fill="var(--i-alt)"/></>,
  calendar: <><rect x="14" y="24" width="92" height="80" rx="8" fill="var(--i-alt)"/><path d="M14 48V32a8 8 0 0 1 8-8h76a8 8 0 0 1 8 8v16z" fill="var(--i-fill)"/><path d="M14 48h92M38 14v18M82 14v18M46 76l10 10 20-22"/></>,
  stethoscope: <><path d="M34 14v26a20 20 0 0 0 40 0V14M34 14h-8M74 14h8M54 60v18a24 24 0 0 0 46 0V68"/><circle cx="100" cy="56" r="11" fill="var(--i-fill)"/></>,
}

export type IconName = keyof typeof drawings

export default function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {drawings[name]}
    </svg>
  )
}
