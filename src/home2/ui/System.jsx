import { useRef, useEffect } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, reducedMotion } from '../lib/story'
import { sfx } from '../lib/sfx'
import { useInView } from '../lib/useInView'

const GLYPHS = {
  alert: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 7v6.5M12 16.2v.8" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 10.5V17M12 7v.8" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
    </svg>
  ),
  quest: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 12.5l2.6 2.6L16.5 9" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  ),
  gate: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <ellipse cx="12" cy="12" rx="6" ry="8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <ellipse cx="12" cy="12" rx="2.4" ry="4" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  ),
}

export function Glyph({ name = 'alert', className = '' }) {
  return <span className={`glyph ${className}`}>{GLYPHS[name]}</span>
}

/**
 * The System window: thin luminous frame, bracket corners, header bar.
 * Opens like the anime UI: a horizontal line that expands vertically.
 */
export function SystemWindow({ title, glyph = 'info', className = '', children, onOpen, delay = 0, ...rest }) {
  const ref = useRef(null)
  useInView(ref, () => {
    const el = ref.current
    if (!el) return
    if (reducedMotion) {
      el.classList.add('is-open')
      onOpen?.()
      return
    }
    const tl = gsap.timeline({ delay })
    tl.set(el, { visibility: 'visible' })
      .fromTo(el, { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(49.6% 0% 49.6% 0%)', duration: 0.01 })
      .fromTo(el.querySelector('.sw-scan'), { scaleX: 0 }, { scaleX: 1, duration: 0.32, ease: 'power3.out' }, 0)
      .to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'expo.out', onStart: () => sfx('open') }, 0.3)
      .add(() => {
        el.classList.add('is-open')
        onOpen?.()
      }, 0.55)
  })
  return (
    <section ref={ref} className={`sys-window ${className}`} {...rest}>
      <span className="sw-scan" aria-hidden="true" />
      <span className="sw-c tl" aria-hidden="true" />
      <span className="sw-c tr" aria-hidden="true" />
      <span className="sw-c bl" aria-hidden="true" />
      <span className="sw-c br" aria-hidden="true" />
      {title && (
        <header className="sw-head">
          <Glyph name={glyph} />
          <span className="sw-title">{title}</span>
        </header>
      )}
      <div className="sw-body">{children}</div>
    </section>
  )
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>[]#'

/** Scrambles into its text when it enters the viewport (or when `play` flips true). */
export function Scramble({ text, as: Tag = 'span', className = '', play, duration = 1, delay = 0, onView = true }) {
  const ref = useRef(null)
  const run = () => {
    if (!ref.current) return
    if (reducedMotion) {
      ref.current.textContent = text
      return
    }
    gsap.to(ref.current, {
      duration,
      delay,
      scrambleText: { text, chars: CHARS, speed: 0.6, revealDelay: 0.15 },
    })
  }
  useInView(ref, () => onView && play === undefined && run(), 'top 90%')
  useEffect(() => {
    if (play) run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, text])
  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden="true">
        {' '}
      </span>
    </Tag>
  )
}

export function ChapterHead({ index, title, kicker }) {
  const ref = useRef(null)
  useGSAP(
    () => {
      if (reducedMotion) return
      const line = ref.current.querySelector('.ch-line')
      const big = ref.current.querySelector('.ch-num')
      gsap.fromTo(line, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top 85%', end: 'top 45%', scrub: true } })
      gsap.fromTo(big, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top 95%', end: 'top 50%', scrub: true } })
    },
    { scope: ref }
  )
  return (
    <header ref={ref} className="ch-head">
      <span className="ch-num" aria-hidden="true">{index}</span>
      <div className="ch-meta">
        <span className="ch-kicker">
          Chapter {index} <span className="ch-line" />
        </span>
        <h2 className="ch-title">
          <Scramble text={title} />
        </h2>
        {kicker && <p className="ch-sub">{kicker}</p>}
      </div>
    </header>
  )
}
