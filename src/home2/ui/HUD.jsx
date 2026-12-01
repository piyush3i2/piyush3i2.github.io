import { useEffect, useRef, useState } from 'react'
import { story, onChapter, scrollToChapter, gsap, isTouch } from '../lib/story'
import { sfx, setSound, onSound, soundOn } from '../lib/sfx'
import { chapters, profile } from '../data'
import { Scramble } from './System'

function Toasts({ active }) {
  const [items, setItems] = useState([])
  const seen = useRef(new Set())
  useEffect(() => {
    if (!active) return
    return onChapter((i) => {
      const msg = chapters[i]?.toast
      if (!msg || seen.current.has(i)) return
      seen.current.add(i)
      const id = Math.random().toString(36).slice(2)
      setItems((list) => [...list.slice(-2), { id, msg }])
      sfx('notify')
      setTimeout(() => setItems((list) => list.filter((x) => x.id !== id)), 4200)
    })
  }, [active])
  return (
    <div className="toasts" aria-live="polite">
      {items.map((t) => (
        <div className="toast" key={t.id}>
          <span className="toast-tag">System</span>
          <span className="toast-msg">{t.msg}</span>
          <span className="toast-timer" />
        </div>
      ))}
    </div>
  )
}

function Cursor() {
  const dot = useRef(null)
  const ring = useRef(null)
  useEffect(() => {
    if (isTouch) return
    const xd = gsap.quickTo(dot.current, 'x', { duration: 0.08, ease: 'power3' })
    const yd = gsap.quickTo(dot.current, 'y', { duration: 0.08, ease: 'power3' })
    const xr = gsap.quickTo(ring.current, 'x', { duration: 0.45, ease: 'power3' })
    const yr = gsap.quickTo(ring.current, 'y', { duration: 0.45, ease: 'power3' })
    const move = (e) => {
      xd(e.clientX)
      yd(e.clientY)
      xr(e.clientX)
      yr(e.clientY)
    }
    const over = (e) => {
      const hit = e.target.closest('a, button, [role="tab"], .gate-card, label')
      ring.current.classList.toggle('is-hot', !!hit)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerover', over)
    document.documentElement.classList.add('has-cursor')
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
      document.documentElement.classList.remove('has-cursor')
    }
  }, [])
  if (isTouch) return null
  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div ref={dot} className="cursor-dot" aria-hidden="true" />
    </>
  )
}

export default function HUD({ active }) {
  const [chapter, setChapter] = useState(0)
  const [sound, setS] = useState(soundOn())
  const bar = useRef(null)
  const depth = useRef(null)

  useEffect(
    () =>
      onChapter((i) => {
        setChapter(i)
        document.documentElement.dataset.phase = i >= chapters.length - 1 ? 'shadow' : ''
      }),
    []
  )
  useEffect(() => onSound(setS), [])
  useEffect(() => {
    story.el.bar = bar.current
    story.el.depth = depth.current
  }, [])

  const ch = chapters[chapter]

  return (
    <>
      <div className={`hud ${active ? 'is-on' : ''}`}>
        <div className="hud-top">
          <button className="hud-mark" onClick={() => scrollToChapter(0)} aria-label="Back to the top">
            <span className="hud-logo">PS</span>
            <span className="hud-sys">
              System <i>/ Player record</i>
            </span>
          </button>

          <div className="hud-chapter" aria-live="off">
            <span className="hud-idx">{String(chapter).padStart(2, '0')}</span>
            <Scramble key={ch.id} text={ch.label} play={active} duration={0.7} onView={false} />
          </div>

          <div className="hud-actions">
            <button
              className={`hud-sound ${sound ? 'on' : ''}`}
              onClick={() => {
                setSound(!sound)
                if (!sound) setTimeout(() => sfx('tick'), 30)
              }}
              aria-pressed={sound}
              aria-label={sound ? 'Mute system sounds' : 'Enable system sounds'}
            >
              <span className="eq" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              <span>{sound ? 'Sound' : 'Muted'}</span>
            </button>
            <a className="hud-cv" href={profile.resume} target="_blank" rel="noreferrer">
              Resume
            </a>
          </div>
        </div>

        <nav className="hud-rail" aria-label="Chapters">
          <div className="rail-track">
            <span ref={bar} className="rail-fill" />
          </div>
          <ol>
            {chapters.map((c, i) => (
              <li key={c.id} className={i === chapter ? 'is-active' : i < chapter ? 'is-past' : ''}>
                <button onClick={() => scrollToChapter(i)} onMouseEnter={() => sfx('hover')}>
                  <span className="rail-dot" />
                  <span className="rail-label">
                    <b>{String(i).padStart(2, '0')}</b> {c.label}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="hud-depth" aria-hidden="true">
          <span>Depth</span>
          <b ref={depth}>000.0</b>
          <span>m</span>
        </div>
      </div>
      <div ref={(el) => (story.el.flash = el)} className="gate-flash" aria-hidden="true" />
      <Toasts active={active} />
      <Cursor />
    </>
  )
}
