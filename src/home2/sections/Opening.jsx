import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, SplitText, reducedMotion, scrollToChapter, story } from '../lib/story'
import { sfx } from '../lib/sfx'
import { profile, gates } from '../data'
import { Scramble } from '../ui/System'

const PROOF = [
  { value: 8.97, decimals: 2, label: 'CGPA', note: 'IIT (ISM) Dhanbad' },
  { value: 1, prefix: 'Top ', suffix: '%', label: 'JEE', note: 'of all candidates' },
  { value: 2, label: 'Internships', note: 'DRDO SAG, WIN-CoE' },
  { value: gates.length, label: 'Projects', note: 'Analog IC, RTL, PCB' },
]

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
)

export function Prologue({ awake }) {
  const ref = useRef(null)

  useGSAP(
    () => {
      if (!awake) return
      const split = SplitText.create('.hero-name .line', { type: 'chars', mask: 'chars' })
      // masks are only needed while letters rise; drop them so the glow is not clipped,
      // then start the light sweep across the name
      const tl = gsap.timeline({
        delay: 0.5,
        onComplete: () => {
          split.revert()
          ref.current?.querySelector('.hero-name')?.classList.add('is-lit')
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
        .from('.proof li', { opacity: 0, y: 18, stagger: 0.08, duration: 0.7, ease: 'power3.out' }, 0.9)
        .add(() => {
          ref.current?.querySelectorAll('.proof-v').forEach((el) => {
            const target = +el.dataset.v
            const dec = +el.dataset.d
            const o = { v: 0 }
            gsap.to(o, {
              v: target,
              duration: reducedMotion ? 0 : 1.6,
              ease: 'power3.out',
              onUpdate: () => (el.textContent = o.v.toFixed(dec)),
            })
          })
        }, 1.0)

      // name drifts apart and the hero dissolves as you fall into the gate
      gsap.to('.hero-name .l1', { xPercent: -14, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.hero-name .l2', { xPercent: 10, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.hero-inner', { opacity: 0, filter: 'blur(6px)', ease: 'none', scrollTrigger: { trigger: ref.current, start: '15% top', end: '75% top', scrub: true } })
      return () => split.revert()
    },
    { scope: ref, dependencies: [awake] }
  )

  // hovering "Enter the gate" charges the portal (read by the 3D world)
  const charge = (on) => {
    story.gateCharge = on ? 1 : 0
    if (on) sfx('hover')
  }

  return (
    <section ref={ref} className={`chapter prologue ${awake ? 'is-awake' : ''}`} data-chapter="0" id="prologue">
      <div className="hero-inner">
        <div className="hero-fade hero-top">
          <span className="avail">
            <span className="avail-dot" aria-hidden="true" />
            Open to internships and research
          </span>
          <span className="hero-tag">
            Player record <b>/</b> {profile.admNo}
          </span>
        </div>

        <h1 className="hero-name" aria-label={profile.name}>
          <span className="line l1" aria-hidden="true">{profile.first}</span>
          <span className="line l2" aria-hidden="true">{profile.last}</span>
        </h1>

        <div className="hero-foot">
          <div>
            <p className="hero-fade hero-role">
              <Scramble text={profile.role} play={awake} delay={0.9} duration={1.4} onView={false} />
            </p>
            <p className="hero-fade hero-intro">{profile.intro}</p>
            <div className="hero-fade hero-cta">
              <button
                className="sys-btn cta-gate"
                onClick={() => {
                  sfx('gate')
                  scrollToChapter(1)
                }}
                onMouseEnter={() => charge(true)}
                onMouseLeave={() => charge(false)}
                onFocus={() => charge(true)}
                onBlur={() => charge(false)}
              >
                Enter the gate <Arrow />
              </button>
              <a className="sys-btn ghost" href={profile.resume} target="_blank" rel="noreferrer" onMouseEnter={() => sfx('hover')}>
                Resume
              </a>
            </div>
          </div>
        </div>

        <ul className="proof" aria-label="At a glance">
          {PROOF.map((p) => (
            <li key={p.label}>
              <span className="sr-only">
                {p.prefix}
                {p.value}
                {p.suffix} {p.label}, {p.note}
              </span>
              <span className="proof-num" aria-hidden="true">
                {p.prefix}
                <span className="proof-v" data-v={p.value} data-d={p.decimals || 0}>
                  {(0).toFixed(p.decimals || 0)}
                </span>
                {p.suffix}
              </span>
              <span className="proof-label" aria-hidden="true">{p.label}</span>
              <span className="proof-note" aria-hidden="true">{p.note}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
