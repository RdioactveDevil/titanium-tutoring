import type { Metadata } from 'next'
import Switcher from './_components/Switcher'
import './mockups.css'

export const metadata: Metadata = {
  title: 'Home page mockups',
  robots: { index: false, follow: false },
}

export default function MockupsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Switcher />
    </>
  )
}
