import { useEffect, useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, SplitText, reducedMotion, scrollToChapter, story, isTouch } from '../lib/story'
import { sfx } from '../lib/sfx'
import { profile } from '../data'
import { Scramble } from '../ui/System'

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
)

/* HUD lock-on reticle; the 3D world moves and sizes it to sit on the gate */
function Reticle() {
  const ticks = Array.from({ length: 72 }, (_, i) => i)
  return (
    <div className="reticle" ref={(el) => (story.el.reticle = el)} aria-hidden="true">
      <svg viewBox="-120 -120 240 240">
        <g className="rt-spin-slow">
          {ticks.map((i) => {
            const a = (i / 72) * Math.PI * 2
            const long = i % 6 === 0
            const r1 = long ? 101 : 104
            return (
              <line
                key={i}
                x1={Math.cos(a) * r1}
                y1={Math.sin(a) * r1}
                x2={Math.cos(a) * 108}
                y2={Math.sin(a) * 108}
                className={long ? 'rt-tick long' : 'rt-tick'}
              />
            )
          })}
        </g>
        <g className="rt-spin-rev">
          <circle r="114" className="rt-arc a1" pathLength="100" />
          <circle r="114" className="rt-arc a2" pathLength="100" />
          <circle r="114" className="rt-arc a3" pathLength="100" />
        </g>
        <circle r="96" className="rt-ring" />
        <g className="rt-brackets">
          <path d="M-118 -92 V-118 H-92" />
          <path d="M118 -92 V-118 H92" />
          <path d="M-118 92 V118 H-92" />
          <path d="M118 92 V118 H92" />
        </g>
        <g className="rt-cross">
          <line x1="0" y1="-120" x2="0" y2="-112" />
          <line x1="0" y1="112" x2="0" y2="120" />
          <line x1="-120" y1="0" x2="-112" y2="0" />
          <line x1="112" y1="0" x2="120" y2="0" />
        </g>
      </svg>
    </div>
  )
}

export function Prologue({ awake }) {
  const ref = useRef(null)
  const nameRef = useRef(null)

  useGSAP(
    () => {
      if (!awake) return
      const split = SplitText.create('.hero-name .line', { type: 'chars', mask: 'chars' })
      // masks are only needed while letters rise; drop them so the glow is not clipped,
      // then start the light sweep and the occasional System glitch
      const tl = gsap.timeline({
        delay: 0.5,
        onComplete: () => {
          split.revert()
          nameRef.current?.classList.add('is-lit')
        },
      })
      tl.from(split.chars, {
        yPercent: 115,
        rotate: 6,
        duration: reducedMotion ? 0.01 : 1.1,
        ease: 'expo.out',
        stagger: { each: 0.045, from: 'start' },
      })
        .from('.hero-fade', { opacity: 0, y: 14, stagger: 0.08, duration: 0.8, ease: 'power3.out' }, 0.5)
        .fromTo('.hero-frame', { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 1.2, ease: 'expo.out' }, 0.2)
        .fromTo('.rt-brackets', { scale: 1.6, opacity: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 0.9, ease: 'back.out(2)' }, 0.9)
        .fromTo('.rt-ring, .rt-tick, .rt-arc', { opacity: 0 }, { opacity: 1, duration: 0.8, stagger: 0.004 }, 1.0)
        .add(() => sfx('tick'), 1.2)

      // name drifts apart and the hero dissolves as you fall into the gate
      gsap.to('.hero-name .l1', { xPercent: -14, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.hero-name .l2', { xPercent: 10, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.hero-inner, .hero-frame', { opacity: 0, filter: 'blur(6px)', ease: 'none', scrollTrigger: { trigger: ref.current, start: '15% top', end: '75% top', scrub: true } })
      return () => split.revert()
    },
    { scope: ref, dependencies: [awake] }
  )

  // the name leans toward the cursor
  useEffect(() => {
    if (!awake || isTouch || reducedMotion || !nameRef.current) return
    const rx = gsap.quickTo(nameRef.current, 'rotationX', { duration: 0.9, ease: 'power3' })
    const ry = gsap.quickTo(nameRef.current, 'rotationY', { duration: 0.9, ease: 'power3' })
    gsap.set(nameRef.current, { transformPerspective: 900, transformOrigin: '30% 50%' })
    const move = (e) => {
      if (window.scrollY > window.innerHeight * 0.6) return
      rx((e.clientY / window.innerHeight - 0.5) * -10)
      ry((e.clientX / window.innerWidth - 0.5) * 14)
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [awake])

  // hovering "Enter the gate" charges the portal (read by the 3D world)
  const charge = (on) => {
    story.gateCharge = on ? 1 : 0
    if (on) sfx('hover')
  }

  return (
    <section ref={ref} className={`chapter prologue ${awake ? 'is-awake' : ''}`} data-chapter="0" id="prologue">
      <Reticle />
      <div className="hero-frame" aria-hidden="true">
        <span className="hf tl" />
        <span className="hf tr" />
        <span className="hf bl" />
        <span className="hf br" />
        <span className="hf-rule left" />
        <span className="hf-rule right" />
      </div>

      <div className="hero-inner">
        <p className="hero-fade hero-tag">
          <span className="dot" /> Player record <b>/</b> {profile.admNo}
        </p>

        <h1 ref={nameRef} className="hero-name" aria-label={profile.name}>
          <span className="line l1" data-text={profile.first} aria-hidden="true">
            {profile.first}
          </span>
          <span className="line l2" data-text={profile.last} aria-hidden="true">
            {profile.last}
          </span>
        </h1>

        <div className="hero-foot">
          <p className="hero-fade hero-role">
            <Scramble text={profile.role} play={awake} delay={0.9} duration={1.4} onView={false} />
          </p>
          <p className="hero-fade hero-intro">{profile.intro}</p>
          <div className="hero-fade hero-cta">
            <button
              className="sys-btn cta-gate"
              onClick={() => {
                sfx('gate')
                // a slow pull that accelerates into the rift, gate fully charged
                story.diving = true
                story.gateCharge = 1
                scrollToChapter(1, {
                  duration: reducedMotion ? 0.6 : 2.6,
                  easing: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
                  onComplete: () => {
                    story.diving = false
                    story.gateCharge = 0
                  },
                })
              }}
              onMouseEnter={() => charge(true)}
              onMouseLeave={() => !story.diving && charge(false)}
              onFocus={() => charge(true)}
              onBlur={() => !story.diving && charge(false)}
            >
              Enter the gate <Arrow />
            </button>
            <a className="sys-btn ghost" href={profile.resume} target="_blank" rel="noreferrer" onMouseEnter={() => sfx('hover')}>
              Resume
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
