import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, reducedMotion } from '../lib/story'
import { sfx } from '../lib/sfx'
import { profile, status, levelLog, quests } from '../data'
import { SystemWindow, ChapterHead } from '../ui/System'
import portrait from '../assets/portrait.jpg'

/* ---------------- Status ---------------- */

function Radar({ stats }) {
  const R = 92
  const n = stats.length
  const pt = (i, r) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2
    return [Math.cos(a) * r, Math.sin(a) * r]
  }
  const poly = stats.map((s, i) => pt(i, (s.value / 100) * R).join(',')).join(' ')
  return (
    <svg className="radar" viewBox="-130 -125 260 250" role="img" aria-label="Stat distribution">
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <polygon key={k} className="radar-ring" points={stats.map((_, i) => pt(i, R * k).join(',')).join(' ')} />
      ))}
      {stats.map((_, i) => {
        const [x, y] = pt(i, R)
        return <line key={i} className="radar-axis" x1="0" y1="0" x2={x} y2={y} />
      })}
      <polygon className="radar-shape" points={poly} pathLength="1" />
      {stats.map((s, i) => {
        const [x, y] = pt(i, (s.value / 100) * R)
        const [lx, ly] = pt(i, R + 20)
        return (
          <g key={s.key}>
            <circle className="radar-pt" cx={x} cy={y} r="2.6" />
            <text className="radar-label" x={lx} y={ly} textAnchor="middle" dominantBaseline="middle">
              {s.key}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function Status() {
  const ref = useRef(null)
  const onOpen = () => {
    const root = ref.current
    if (!root) return
    const nums = root.querySelectorAll('.stat-val')
    nums.forEach((el) => {
      const target = +el.dataset.v
      const o = { v: 0 }
      gsap.to(o, { v: target, duration: reducedMotion ? 0 : 1.6, ease: 'power3.out', onUpdate: () => (el.textContent = Math.round(o.v)) })
    })
    gsap.fromTo(root.querySelectorAll('.stat-bar i'), { scaleX: 0 }, { scaleX: (i, el) => el.dataset.v / 100, duration: 1.4, ease: 'expo.out', stagger: 0.08 })
    gsap.fromTo(root.querySelector('.hp i'), { scaleX: 0 }, { scaleX: profile.cgpa / 10, duration: 1.6, ease: 'expo.out' })
    gsap.fromTo(root.querySelector('.radar-shape'), { strokeDashoffset: 1, fillOpacity: 0 }, { strokeDashoffset: 0, fillOpacity: 1, duration: 1.8, ease: 'power2.inOut' })
    gsap.from(root.querySelectorAll('.st-field, .stat-row, .st-foot'), { opacity: 0, x: -10, stagger: 0.05, duration: 0.5, ease: 'power2.out' })
    gsap.fromTo(root.querySelector('.st-portrait img'), { scale: 1.25, filter: 'brightness(3) saturate(0)' }, { scale: 1, filter: 'brightness(1) saturate(1)', duration: 1.4, ease: 'expo.out' })
  }

  return (
    <section ref={ref} className="chapter status" data-chapter="2" id="status">
      <ChapterHead index="02" title="Status Window" kicker="What the System knows about this Player." />
      <SystemWindow title="Status" glyph="info" className="status-win" onOpen={onOpen}>
        <div className="st-grid">
          <figure className="st-portrait">
            <div className="st-frame">
              <img src={portrait} alt="Portrait of Piyush Singh" loading="lazy" />
              <span className="st-scan" aria-hidden="true" />
            </div>
            <figcaption>
              <span>Player</span>
              <b>{profile.name}</b>
            </figcaption>
          </figure>

          <div className="st-main">
            <dl className="st-fields">
              <div className="st-field">
                <dt>Name</dt>
                <dd>{profile.name}</dd>
              </div>
              <div className="st-field">
                <dt>Level</dt>
                <dd>
                  <span className="lv">{status.level}</span>
                  <small>{status.levelSub}</small>
                </dd>
              </div>
              <div className="st-field">
                <dt>Job</dt>
                <dd>
                  {status.job}
                  <small>{status.jobSub}</small>
                </dd>
              </div>
              <div className="st-field">
                <dt>Title</dt>
                <dd>{status.title}</dd>
              </div>
              <div className="st-field">
                <dt>Guild</dt>
                <dd>
                  {status.guild}
                  <small>{status.guildSub}</small>
                </dd>
              </div>
              <div className="st-field">
                <dt>Party</dt>
                <dd>
                  {status.party}
                  <small>{status.partySub}</small>
                </dd>
              </div>
            </dl>

            <div className="hp st-field">
              <div className="hp-label">
                <span>CGPA</span>
                <b>
                  {profile.cgpa.toFixed(2)} <small>/ 10.00</small>
                </b>
              </div>
              <div className="hp-bar">
                <i />
              </div>
            </div>

            <div className="st-stats">
              <ul>
                {status.stats.map((s) => (
                  <li key={s.key} className="stat-row" title={s.note}>
                    <span className="stat-key">{s.key}</span>
                    <span className="stat-name">
                      {s.name}
                      <small>{s.note}</small>
                    </span>
                    <span className="stat-bar">
                      <i data-v={s.value} />
                    </span>
                    <span className="stat-val" data-v={s.value}>
                      0
                    </span>
                  </li>
                ))}
              </ul>
              <Radar stats={status.stats} />
            </div>
            <p className="st-foot">
              <span>Available ability points</span>
              <b>0</b>
              <em>All invested.</em>
            </p>
          </div>
        </div>
      </SystemWindow>
    </section>
  )
}

/* ---------------- Level-up log ---------------- */

export function Log() {
  const ref = useRef(null)
  useGSAP(
    () => {
      gsap.fromTo('.lg-fill', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.lg-list', start: 'top 70%', end: 'bottom 60%', scrub: true } })
      gsap.utils.toArray('.lg-item').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 30,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 82%',
            onEnter: () => {
              el.classList.add('is-lit')
              sfx('tick')
            },
          },
        })
      })
    },
    { scope: ref }
  )
  return (
    <section ref={ref} className="chapter log" data-chapter="3" id="log">
      <ChapterHead index="03" title="Level-Up Log" kicker="Every level was earned. None were skipped." />
      <ol className="lg-list">
        <span className="lg-track" aria-hidden="true">
          <span className="lg-fill" />
        </span>
        {levelLog.map((e, i) => (
          <li key={i} className={`lg-item ${e.pending ? 'is-pending' : ''}`}>
            <span className="lg-year">{e.year}</span>
            <span className="lg-node" aria-hidden="true" />
            <div className="lg-body">
              <span className="lg-kind">[{e.kind}]</span>
              <h3>{e.title}</h3>
              <p>{e.place}</p>
            </div>
            <span className="lg-value">{e.value}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

/* ---------------- Quests ---------------- */

function Quest({ q, delay }) {
  const ref = useRef(null)
  const onOpen = () => {
    const items = ref.current.querySelectorAll('.obj')
    items.forEach((el, i) => {
      setTimeout(() => {
        el.classList.add('is-done')
        sfx('tick')
      }, 450 + i * 380)
    })
    setTimeout(() => {
      ref.current?.classList.add('is-complete')
      sfx('notify')
    }, 600 + items.length * 380)
  }
  return (
    <div ref={ref} className="quest">
      <SystemWindow title="Quest Info" glyph="quest" onOpen={onOpen} delay={delay}>
        <div className="q-top">
          <span className="q-type">{q.type}</span>
          <span className="q-short">{q.short}</span>
        </div>
        <h3 className="q-title">{q.title}</h3>
        <p className="q-issuer">
          {q.issuer}
          <span>
            {q.period} <i>/</i> {q.place}
          </span>
        </p>
        <p className="q-label">Objectives</p>
        <ul className="q-objs">
          {q.objectives.map((o) => (
            <li key={o} className="obj">
              <span className="box" aria-hidden="true">
                <svg viewBox="0 0 16 16">
                  <path d="M3.5 8.5l3 3 6-7" />
                </svg>
              </span>
              <span>{o}</span>
            </li>
          ))}
        </ul>
        <div className="q-reward">
          <span>Reward</span>
          <b>{q.reward}</b>
        </div>
        <span className="q-stamp" aria-hidden="true">
          Completed
        </span>
      </SystemWindow>
    </div>
  )
}

export function Quests() {
  return (
    <section className="chapter quests" data-chapter="4" id="quests">
      <ChapterHead index="04" title="Quest Log" kicker="Two quests accepted in 2026. Both cleared." />
      <div className="q-grid">
        {quests.map((q, i) => (
          <Quest key={q.id} q={q} delay={i * 0.15} />
        ))}
      </div>
    </section>
  )
}
