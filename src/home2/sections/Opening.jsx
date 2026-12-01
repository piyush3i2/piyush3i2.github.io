import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, SplitText, reducedMotion } from '../lib/story'
import { profile, awakeningText } from '../data'
import { Scramble } from '../ui/System'

export function Prologue({ awake }) {
  const ref = useRef(null)

  useGSAP(
    () => {
      if (!awake) return
      const split = SplitText.create('.hero-name .line', { type: 'chars', mask: 'chars' })
      // masks are only needed while letters rise; drop them so the glow is not clipped
      const tl = gsap.timeline({ delay: 0.5, onComplete: () => split.revert() })
      tl.from(split.chars, {
        yPercent: 115,
        rotate: 6,
        duration: reducedMotion ? 0.01 : 1.1,
        ease: 'expo.out',
        stagger: { each: 0.045, from: 'start' },
      })
        .from('.hero-fade', { opacity: 0, y: 14, stagger: 0.09, duration: 0.8, ease: 'power3.out' }, 0.55)
        .from('.readout li', { opacity: 0, x: 12, stagger: 0.07, duration: 0.5 }, 0.9)
        .from('.scroll-cue', { opacity: 0, duration: 0.8 }, 1.3)

      // name drifts apart as you scroll into the gate
      gsap.to('.hero-name .l1', { xPercent: -14, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.hero-name .l2', { xPercent: 10, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.hero-inner', { opacity: 0, filter: 'blur(6px)', ease: 'none', scrollTrigger: { trigger: ref.current, start: '35% top', end: 'bottom top', scrub: true } })
      return () => split.revert()
    },
    { scope: ref, dependencies: [awake] }
  )

  return (
    <section ref={ref} className={`chapter prologue ${awake ? 'is-awake' : ''}`} data-chapter="0" id="prologue">
      <div className="hero-inner">
        <p className="hero-fade hero-tag">
          <span className="dot" /> Player record <b>/</b> {profile.admNo}
        </p>
        <h1 className="hero-name" aria-label={profile.name}>
          <span className="line l1" aria-hidden="true">{profile.first}</span>
          <span className="line l2" aria-hidden="true">{profile.last}</span>
        </h1>
        <div className="hero-foot">
          <p className="hero-fade hero-role">
            <Scramble text={profile.role} play={awake} delay={0.9} duration={1.4} onView={false} />
          </p>
          <p className="hero-fade hero-intro">{profile.intro}</p>
        </div>

        <aside className="readout" aria-label="Gate readout">
          <ul>
            <li>
              <span>Gate</span>
              <b>Detected</b>
            </li>
            <li>
              <span>Location</span>
              <b>Dhanbad, JH</b>
            </li>
            <li>
              <span>Class</span>
              <b>ECE / 2028</b>
            </li>
            <li>
              <span>Mana</span>
              <b>
                8.97<small>/10 CGPA</small>
              </b>
            </li>
          </ul>
        </aside>
      </div>
      <div className="scroll-cue" aria-hidden="true">
        <span>Scroll to enter the gate</span>
        <i />
      </div>
    </section>
  )
}

export function Awakening() {
  const ref = useRef(null)
  useGSAP(
    () => {
      const split = SplitText.create('.awk-text', { type: 'words' })
      gsap.set(split.words, { opacity: 0.1 })
      gsap.to(split.words, {
        opacity: 1,
        stagger: 0.12,
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top 15%', end: 'bottom 85%', scrub: true },
      })
      // highlight the causes
      split.words.forEach((w) => {
        if (/^(resistor|impedance|timing|causes\.?)$/i.test(w.textContent.replace(/[.,]/g, ''))) w.classList.add('hl')
      })
      gsap.fromTo(
        '.awk-meta',
        { opacity: 0 },
        { opacity: 1, scrollTrigger: { trigger: ref.current, start: 'top 40%', end: 'top 10%', scrub: true } }
      )
      return () => split.revert()
    },
    { scope: ref }
  )
  return (
    <section ref={ref} className="chapter awakening" data-chapter="1" id="awakening">
      <div className="awk-sticky">
        <p className="awk-meta">
          <span>Chapter 01</span> <span>The Awakening</span>
        </p>
        <p className="awk-text">{awakeningText}</p>
        <p className="awk-meta awk-sign">Piyush Singh</p>
      </div>
    </section>
  )
}
