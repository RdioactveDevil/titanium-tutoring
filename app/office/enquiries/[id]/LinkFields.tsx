'use client'

import { useState } from 'react'

type Card = { parent_name: string; email: string; phone: string; first_name: string; year_level: string; school: string; subjects: string }

/** Editable family/student fields, prefilled from the card. Controlled, so values survive a failed submit. Only shown for what is not yet linked. */
export default function LinkFields({ card, showFamily, showStudent }: { card: Card; showFamily: boolean; showStudent: boolean }) {
  const [v, setV] = useState({ ...card, last_name: '' })
  const bind = (k: keyof typeof v) => ({ name: k, value: v[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV((o) => ({ ...o, [k]: e.target.value })) })
  return (
    <>
      {showFamily && (
        <>
          <label>Parent name<input {...bind('parent_name')} required /></label>
          <label>Email<input {...bind('email')} /></label>
          <label>Phone<input {...bind('phone')} /></label>
        </>
      )}
      {showStudent && (
        <>
          <label>Student first name<input {...bind('first_name')} required /></label>
          <label>Student last name<input {...bind('last_name')} /></label>
          <label>Year level<input {...bind('year_level')} /></label>
          <label>School<input {...bind('school')} /></label>
          <label>Subjects<input {...bind('subjects')} /></label>
        </>
      )}
    </>
  )
}
