import { useEffect, useRef } from 'react'

/** Brings a tool back to its top, and moves keyboard focus there, each time its screen changes. */
export function useScreenTop(screen: string) {
  const box = useRef<HTMLDivElement>(null)
  const last = useRef(screen)
  useEffect(() => {
    if (last.current === screen) return
    last.current = screen
    box.current?.focus({ preventScroll: true })
    box.current?.scrollIntoView({ block: 'start' })
  }, [screen])
  return box
}
