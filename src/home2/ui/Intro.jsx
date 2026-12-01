import { useEffect, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, reducedMotion } from '../lib/story'
import { sfx, setSound } from '../lib/sfx'
import { Glyph } from './System'

const BOOT = [
  ['Establishing link', 'OK'],
  ['Reading player record', '24JE0832'],
  ['Mana signature', '8.97'],
  ['Gate resonance', 'DETECTED'],
]

export default function Intro({ onAccept, onDone }) {
  const root = useRef(null)
  const [phase, setPhase] = useState('boot') // boot -> prompt -> leaving
  const [pct, setPct] = useState(0)
  const [denied, setDenied] = useState(0)
  const [sound, setSoundPref] = useState(true)

  // boot sequence
  useGSAP(
    () => {
      const counter = { v: 0 }
      const tl = gsap.timeline({ onComplete: () => setPhase('prompt') })
      tl.to(counter, {
        v: 100,
        duration: reducedMotion ? 0.2 : 2.1,
        ease: 'power2.inOut',
        onUpdate: () => setPct(Math.round(counter.v)),
      })
      tl.from('.boot-line', { opacity: 0, x: -8, stagger: 0.38, duration: 0.25, ease: 'power2.out' }, 0.1)
    },
    { scope: root }
  )

  useEffect(() => {
    if (phase !== 'prompt') return
    const win = root.current.querySelector('.intro-window')
    gsap.fromTo(win, { clipPath: 'inset(50% 0 50% 0)', opacity: 1 }, { clipPath: 'inset(0% 0 0% 0)', duration: 0.7, ease: 'expo.out' })
    gsap.from(root.current.querySelectorAll('.intro-anim'), { opacity: 0, y: 10, stagger: 0.08, delay: 0.3, duration: 0.5 })
    root.current.querySelector('.btn-accept')?.focus({ preventScroll: true })
  }, [phase])

  const decline = () => {
    setSound(sound)
    sfx('deny')
    setDenied((d) => d + 1)
    gsap.to(root.current.querySelector('.intro-window'), {
      keyframes: { x: [0, -14, 12, -9, 7, -4, 0], easeEach: 'power1.inOut' },
      duration: 0.45,
    })
  }

  const accept = () => {
    setSound(sound)
    sfx('notify')
    setTimeout(() => sfx('gate'), 350)
    setPhase('leaving')
    const tl = gsap.timeline({ onComplete: () => onDone() })
    tl.to('.intro-window', { clipPath: 'inset(50% 0 50% 0)', duration: 0.45, ease: 'power3.in' }, 0)
      .to('.intro-boot', { opacity: 0, duration: 0.3 }, 0)
      .add(() => onAccept(), 0.4)
      .to(root.current, { opacity: 0, duration: 1.1, ease: 'power2.inOut' }, 0.4)
  }

  return (
    <div ref={root} className={`intro phase-${phase}`} role="dialog" aria-modal="true" aria-label="System notification">
      <div className="intro-grain" aria-hidden="true" />

      <div className="intro-boot" aria-hidden={phase !== 'boot'}>
        <div className="boot-head">
          <span>SYSTEM</span>
          <span className="boot-pct">{String(pct).padStart(3, '0')}%</span>
        </div>
        <div className="boot-bar">
          <span style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <ul className="boot-log">
          {BOOT.map(([k, v]) => (
            <li className="boot-line" key={k}>
              <span>[SYSTEM] {k}</span>
              <i />
              <b>{v}</b>
            </li>
          ))}
        </ul>
      </div>

      {phase !== 'boot' && (
        <div className="intro-window sys-window is-open">
          <span className="sw-c tl" />
          <span className="sw-c tr" />
          <span className="sw-c bl" />
          <span className="sw-c br" />
          <header className="sw-head intro-head">
            <Glyph name="alert" />
            <span className="sw-title">Notification</span>
          </header>
          <div className="sw-body intro-body">
            {denied === 0 ? (
              <>
                <p className="intro-anim intro-msg">
                  You have acquired the qualifications to view this <em>Player&apos;s</em> record.
                </p>
                <p className="intro-anim intro-q">Will you accept?</p>
              </>
            ) : (
              <>
                <p className="intro-msg denied">Refusal is not possible.</p>
                <p className="intro-q">
                  {denied > 2 ? 'The System is patient. You are not leaving.' : 'The Player has already been chosen.'}
                </p>
              </>
            )}
            <div className="intro-anim intro-actions">
              <button className="sys-btn btn-accept" onClick={accept}>
                Accept
              </button>
              <button className="sys-btn ghost" onClick={decline}>
                Decline
              </button>
            </div>
            <label className="intro-anim intro-sound">
              <input type="checkbox" checked={sound} onChange={(e) => setSoundPref(e.target.checked)} />
              <span className="tog" aria-hidden="true" />
              System sounds
            </label>
          </div>
        </div>
      )}
    </div>
  )
}
