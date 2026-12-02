/**
 * Small motion helpers for the landing page: scroll progress, visibility and
 * typing. Everything respects "reduce motion": callers get the final state.
 */
import { useEffect, useRef, useState, type RefObject } from 'react'

const reduceQuery = '(prefers-reduced-motion: reduce)'

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(reduceQuery).matches)
  useEffect(() => {
    const media = matchMedia(reduceQuery)
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}

/**
 * How far the page has scrolled through an element, from 0 to 1.
 *   pin:     a tall section with a sticky inner part (0 at its top, 1 when its end reaches the bottom)
 *   through: from the element entering at the bottom to leaving at the top
 *   leave:   from the element's top at the top of the screen until it has scrolled away
 */
export function useScrollProgress<T extends HTMLElement>(mode: 'pin' | 'through' | 'leave' = 'pin'): [RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight
      let value =
        mode === 'pin'
          ? -rect.top / Math.max(1, rect.height - vh)
          : mode === 'through'
            ? (vh - rect.top) / (vh + rect.height)
            : -rect.top / Math.max(1, rect.height)
      value = Math.min(1, Math.max(0, value))
      setProgress((previous) => (Math.abs(previous - value) < 0.001 ? previous : value))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [mode])

  return [ref, progress]
}

/** Whether an element is on screen. With `once`, it stays true after the first time. */
export function useInView<T extends Element>(threshold = 0.25, once = false): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          if (once) observer.disconnect()
        } else if (!once) {
          setInView(false)
        }
      },
      { threshold },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold, once])

  return [ref, inView]
}

/** Text that types itself out while `active`, and resets when it isn't. */
export function useTyped(text: string, active: boolean, msPerChar = 18): string {
  const reduced = useReducedMotion()
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!active || reduced) return
    let shown = 0
    const timer = setInterval(() => {
      shown = Math.min(text.length, shown + 2)
      setCount(shown)
      if (shown >= text.length) clearInterval(timer)
    }, msPerChar * 2)
    return () => {
      clearInterval(timer)
      setCount(0)
    }
  }, [active, reduced, text, msPerChar])

  if (reduced) return text
  return text.slice(0, count)
}

/** A value from 0 to 1 for part of a larger progress, e.g. the middle third. */
export function segment(progress: number, from: number, to: number): number {
  return Math.min(1, Math.max(0, (progress - from) / (to - from)))
}
