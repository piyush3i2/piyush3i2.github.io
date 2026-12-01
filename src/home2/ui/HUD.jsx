import { useEffect, useRef, useState } from 'react'
import { story, onChapter, scrollToChapter } from '../lib/story'
import { sfx, setSound, onSound, soundOn } from '../lib/sfx'
import { chapters, profile } from '../data'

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

export default function HUD({ active }) {
  const [sound, setS] = useState(soundOn())

  useEffect(
    () =>
      onChapter((i) => {
        document.documentElement.dataset.phase = i >= chapters.length - 1 ? 'shadow' : ''
      }),
    []
  )
  useEffect(() => onSound(setS), [])

  return (
    <>
      <div className={`hud ${active ? 'is-on' : ''}`}>
        <div className="hud-top">
          <button className="hud-mark" onClick={() => scrollToChapter(0)} aria-label="Back to the top">
            <span className="hud-logo">PS</span>
            <span className="hud-sys">Piyush Singh</span>
          </button>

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
      </div>
      <div ref={(el) => (story.el.flash = el)} className="gate-flash" aria-hidden="true" />
      <Toasts active={active} />
    </>
  )
}
