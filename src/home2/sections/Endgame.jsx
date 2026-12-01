import { useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import * as Dialog from '@radix-ui/react-dialog'
import * as Tabs from '@radix-ui/react-tabs'
import { gsap, SplitText, reducedMotion, getLenis } from '../lib/story'
import { sfx } from '../lib/sfx'
import { gates, skills, titles, profile } from '../data'
import { SystemWindow, ChapterHead, Glyph } from '../ui/System'

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
)

/* ---------------- Gates ---------------- */

function GateCard({ g, index, onOpen }) {
  return (
    <article className={`gate-card rank-${g.rank}`} onMouseEnter={() => sfx('hover')}>
      <span className="gc-rank" aria-hidden="true">
        {g.rank}
      </span>
      <div className="gc-portal" aria-hidden="true">
        <svg viewBox="0 0 120 160">
          <ellipse cx="60" cy="80" rx="44" ry="66" className="p1" />
          <ellipse cx="60" cy="80" rx="32" ry="50" className="p2" />
          <ellipse cx="60" cy="80" rx="18" ry="30" className="p3" />
        </svg>
      </div>
      <div className="gc-top">
        <span className="gc-no">{String(index + 1).padStart(2, '0')}</span>
        <span className="gc-type">{g.type}</span>
        <span className={`gc-status ${g.status === 'In progress' ? 'live' : ''}`}>{g.status}</span>
      </div>
      <div className="gc-mid">
        <span className="gc-ranklabel">{g.rank}-Rank Gate</span>
        <h3 className="gc-title">{g.title}</h3>
        <p className="gc-short">{g.short}</p>
      </div>
      <dl className="gc-drops">
        {g.drops.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="gc-foot">
        <span className="gc-tags">{g.tags.join(' / ')}</span>
        <button className="gc-enter" onClick={() => onOpen(g)} aria-label={`Open gate report: ${g.title}`}>
          Enter <Arrow />
        </button>
      </div>
    </article>
  )
}

function GateReport({ gate, onClose }) {
  return (
    <Dialog.Root open={!!gate} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="dlg-overlay" />
        {gate && (
          <Dialog.Content className={`dlg sys-window is-open rank-${gate.rank}`} aria-describedby={undefined}>
            <span className="sw-c tl" />
            <span className="sw-c tr" />
            <span className="sw-c bl" />
            <span className="sw-c br" />
            <header className="sw-head">
              <Glyph name="gate" />
              <span className="sw-title">Gate report</span>
              <Dialog.Close className="dlg-x" aria-label="Close">
                <svg viewBox="0 0 24 24">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </Dialog.Close>
            </header>
            <div className="sw-body dlg-body" data-lenis-prevent>
              <div className="dlg-hero">
                <span className="dlg-rank">{gate.rank}</span>
                <div>
                  <p className="dlg-type">
                    {gate.type} <span>/ {gate.status}</span>
                  </p>
                  <Dialog.Title className="dlg-title">{gate.title}</Dialog.Title>
                  <p className="dlg-short">{gate.short}</p>
                </div>
              </div>

              {gate.specs && (
                <div className="dlg-specs">
                  <p className="dlg-label">Measured drops</p>
                  <dl>
                    {gate.specs.map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              <p className="dlg-label">Clear record</p>
              <ul className="dlg-detail">
                {gate.detail.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>

              <div className="dlg-foot">
                <span className="gc-tags">{gate.tags.join(' / ')}</span>
                {gate.repo ? (
                  <a className="sys-btn" href={gate.repo} target="_blank" rel="noreferrer">
                    View repository <Arrow />
                  </a>
                ) : (
                  <span className="dlg-norepo">Bench prototype, no public repository</span>
                )}
              </div>
            </div>
          </Dialog.Content>
        )}
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function Gates() {
  const ref = useRef(null)
  const track = useRef(null)
  const [open, setOpen] = useState(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
        const dist = () => track.current.scrollWidth - window.innerWidth
        const tween = gsap.to(track.current, {
          x: () => -dist(),
          ease: 'none',
          scrollTrigger: {
            trigger: ref.current,
            start: 'top top',
            end: () => '+=' + dist(),
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            anticipatePin: 1,
          },
        })
        gsap.utils.toArray('.gate-card', ref.current).forEach((card) => {
          gsap.fromTo(
            card.querySelector('.gc-rank'),
            { xPercent: 18 },
            { xPercent: -18, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } }
          )
          gsap.fromTo(
            card,
            { rotateY: -14, opacity: 0.35 },
            { rotateY: 0, opacity: 1, ease: 'power1.out', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 100%', end: 'left 55%', scrub: true } }
          )
        })
        gsap.to('.gates-progress i', {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { trigger: ref.current, start: 'top top', end: () => '+=' + dist(), scrub: true },
        })
      })
      mm.add('(max-width: 899px)', () => {
        gsap.utils.toArray('.gate-card', ref.current).forEach((card) => {
          gsap.from(card, { opacity: 0, y: 40, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: card, start: 'top 88%' } })
        })
      })
    },
    { scope: ref }
  )

  const openGate = (g) => {
    sfx('open')
    getLenis()?.stop()
    setOpen(g)
  }
  const close = () => {
    getLenis()?.start()
    setOpen(null)
  }

  return (
    <section ref={ref} className="chapter gates" data-chapter="5" id="gates">
      <div ref={track} className="gates-track">
        <div className="gates-intro">
          <ChapterHead index="05" title="Gates Cleared" />
          <p className="gates-lede">
            Every project is a gate. Rank reflects how hard it fought back, not how big it looks. Enter any gate for the full report.
          </p>
          <div className="gates-count">
            <b>{String(gates.length).padStart(2, '0')}</b>
            <span>
              gates on record
              <br />
              {gates.filter((g) => g.status === 'In progress').length} still open
            </span>
          </div>
          <div className="gates-legend" aria-label="Rank legend">
            {['S', 'A', 'B', 'C'].map((r) => (
              <span key={r} className={`rank-${r}`}>
                <i />
                {r}
              </span>
            ))}
          </div>
        </div>
        {gates.map((g, i) => (
          <GateCard key={g.id} g={g} index={i} onOpen={openGate} />
        ))}
        <div className="gates-end">
          <p>More gates on</p>
          <a href={profile.github} target="_blank" rel="noreferrer">
            github.com/piyush3i2 <Arrow />
          </a>
        </div>
      </div>
      <div className="gates-progress" aria-hidden="true">
        <i />
      </div>
      <GateReport gate={open} onClose={close} />
    </section>
  )
}

/* ---------------- Skills ---------------- */

export function Skills() {
  const ref = useRef(null)
  const keys = Object.keys(skills)
  const [tab, setTab] = useState(keys[0])

  const change = (v) => {
    setTab(v)
    sfx('tick')
    requestAnimationFrame(() => {
      if (reducedMotion) return
      gsap.from(ref.current.querySelectorAll(`[data-tab="${v}"] .sk-item`), {
        opacity: 0,
        x: -14,
        stagger: 0.04,
        duration: 0.45,
        ease: 'power2.out',
      })
    })
  }

  return (
    <section ref={ref} className="chapter skills" data-chapter="6" id="skills">
      <ChapterHead index="06" title="Skills" kicker="Every skill listed here has been used on a real build. The right column says where." />
      <SystemWindow title="Skills" glyph="info" className="skills-win">
        <Tabs.Root value={tab} onValueChange={change} className="sk-root">
          <Tabs.List className="sk-tabs" aria-label="Skill categories">
            {keys.map((k) => (
              <Tabs.Trigger key={k} value={k} className="sk-tab">
                <span>{skills[k].label}</span>
                <small>{String(skills[k].items.length).padStart(2, '0')}</small>
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {keys.map((k) => (
            <Tabs.Content key={k} value={k} className="sk-panel" data-tab={k}>
              <p className="sk-hint">{skills[k].hint}</p>
              <ul>
                {skills[k].items.map((s) => (
                  <li key={s.name} className="sk-item">
                    <span className="sk-kind">[{skills[k].label}]</span>
                    <span className="sk-name">
                      {s.name}
                      <small>{s.desc}</small>
                    </span>
                    <span className="sk-used">
                      <i>Used in</i> {s.used}
                    </span>
                  </li>
                ))}
              </ul>
            </Tabs.Content>
          ))}
        </Tabs.Root>
      </SystemWindow>
    </section>
  )
}

/* ---------------- Titles ---------------- */

export function Titles() {
  return (
    <section className="chapter titles" data-chapter="7" id="titles">
      <ChapterHead index="07" title="Titles" kicker="Earned, not equipped." />
      <div className="t-stack">
        {titles.map((t, i) => (
          <SystemWindow key={t.name} title="Title acquired" glyph="alert" className="t-win" delay={i * 0.18}>
            <div className="t-row">
              <span className="t-idx">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="t-name">[{t.name}]</h3>
                <p className="t-src">{t.source}</p>
              </div>
              <p className="t-effect">
                <span>Effect</span>
                {t.effect}
              </p>
            </div>
          </SystemWindow>
        ))}
      </div>
    </section>
  )
}

/* ---------------- Arise ---------------- */

export function Arise() {
  const ref = useRef(null)
  useGSAP(
    () => {
      const split = SplitText.create('.arise-word', { type: 'chars' })
      gsap.fromTo(
        split.chars,
        { yPercent: 120, opacity: 0, filter: 'blur(14px)' },
        {
          yPercent: 0,
          opacity: 1,
          filter: 'blur(0px)',
          stagger: 0.12,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.arise-stage',
            start: 'top 70%',
            end: 'top 5%',
            scrub: 0.6,
            onEnter: () => sfx('arise'),
          },
        }
      )
      gsap.fromTo('.arise-sub', { opacity: 0, y: 20 }, { opacity: 1, y: 0, scrollTrigger: { trigger: '.arise-stage', start: 'top 20%', end: 'top -10%', scrub: true } })
      gsap.from('.c-row', {
        opacity: 0,
        y: 30,
        stagger: 0.08,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.contact', start: 'top 80%' },
      })
      return () => split.revert()
    },
    { scope: ref }
  )

  const rows = [
    { k: 'Email', v: profile.email, href: `mailto:${profile.email}` },
    { k: 'Phone', v: profile.phone, href: profile.phoneHref },
    { k: 'LinkedIn', v: 'in/piyush-singh-95bba1321', href: profile.linkedin, ext: true },
    { k: 'GitHub', v: 'github.com/piyush3i2', href: profile.github, ext: true },
  ]

  return (
    <section ref={ref} className="chapter arise" data-chapter="8" id="arise">
      <div className="arise-stage">
        <p className="arise-kicker">Chapter 08</p>
        <h2 className="arise-word" aria-label="Arise">
          ARISE
        </h2>
        <p className="arise-sub">
          The record ends here. The next chapter is yours to write.
        </p>
      </div>

      <div className="contact">
        <div className="c-lede">
          <p className="c-label">[Open for internships and research]</p>
          <h3>
            Need someone who goes into the circuit and comes back with the cause? <em>Summon me.</em>
          </h3>
        </div>
        <ul className="c-list">
          {rows.map((r) => (
            <li key={r.k} className="c-row">
              <a href={r.href} {...(r.ext ? { target: '_blank', rel: 'noreferrer' } : {})} onMouseEnter={() => sfx('hover')}>
                <span className="c-k">{r.k}</span>
                <span className="c-v">{r.v}</span>
                <Arrow />
              </a>
            </li>
          ))}
          <li className="c-row c-cv">
            <div className="c-cv-inner">
              <span className="c-k">Resume</span>
              <span className="c-v">Hunter record (PDF)</span>
              <span className="c-cv-actions">
                <a href={profile.resume} target="_blank" rel="noreferrer" onMouseEnter={() => sfx('hover')}>
                  View
                </a>
                <a href={profile.resume} download="Piyush_Singh_Resume.pdf" onMouseEnter={() => sfx('hover')}>
                  Download
                </a>
              </span>
            </div>
          </li>
        </ul>
      </div>

      <footer className="foot">
        <span>&copy; {new Date().getFullYear()} {profile.name}</span>
        <span className="foot-quote">&ldquo;{profile.quote}&rdquo;</span>
        <span>Built with React Three Fiber, GSAP, Lenis and Radix</span>
        <a href="/">Classic site</a>
      </footer>
    </section>
  )
}
