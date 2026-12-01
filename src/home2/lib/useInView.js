import { useEffect, useRef } from 'react'
import { ScrollTrigger } from './story'

/** Run `fn` once when `ref` scrolls into view. */
export function useInView(ref, fn, start = 'top 78%') {
  const cb = useRef(fn)
  useEffect(() => {
    cb.current = fn
  })
  useEffect(() => {
    if (!ref.current) return
    const st = ScrollTrigger.create({
      trigger: ref.current,
      start,
      once: true,
      onEnter: () => cb.current(),
    })
    return () => st.kill()
  }, [ref, start])
}
