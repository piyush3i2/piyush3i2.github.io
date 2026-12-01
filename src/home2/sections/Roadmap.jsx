import { useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, reducedMotion } from '../lib/story'
import { sfx } from '../lib/sfx'
import { roadmap } from '../data'
import { ChapterHead } from '../ui/System'

/* layout in SVG units; the HTML nodes are positioned with the same numbers */
const VW = 1000
const VH = 560
const px = (n) => 70 + n.col * 215
const py = (n) => 46 + (n.row / 4.4) * 468

const STATE_LABEL = {
  cleared: 'Cleared',
  active: 'In progress',
  locked: 'Locked',
  boss: 'Boss gate',
  final: 'Class change',
}

const byId = Object.fromEntries(roadmap.nodes.map((n) => [n.id, n]))
const done = (s) => s === 'cleared' || s === 'active'

function edgeKind(a, b) {
  if (done(a.state) && done(b.state)) return 'lit'
  if (done(a.state)) return 'frontier'
  return 'dim'
}

/* orthogonal routing with soft corners */
function route(a, b) {
  const x1 = px(a) + 34
  const y1 = py(a)
  const x2 = px(b) - 34
  const y2 = py(b)
  const mx = (x1 + x2) / 2
  if (Math.abs(y2 - y1) < 2) return `M${x1},${y1} H${x2}`
  const r = Math.min(14, Math.abs(y2 - y1) / 2, (x2 - x1) / 4)
  const s = y2 > y1 ? 1 : -1
  return `M${x1},${y1} H${mx - r} Q${mx},${y1} ${mx},${y1 + s * r} V${y2 - s * r} Q${mx},${y2} ${mx + r},${y2} H${x2}`
}

function Glyph({ state }) {
  if (state === 'cleared')
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    )
  if (state === 'locked')
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="7" y="11" width="10" height="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M9 11V8.5a3 3 0 016 0V11" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    )
  if (state === 'boss')
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <ellipse cx="12" cy="12" rx="5" ry="7.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <ellipse cx="12" cy="12" rx="2" ry="3.4" fill="currentColor" opacity="0.6" />
      </svg>
    )
  if (state === 'final')
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 4l2.3 5.2 5.7.6-4.3 3.8 1.3 5.6L12 16.3 7 19.2l1.3-5.6L4 9.8l5.7-.6z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    )
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3.2" fill="currentColor" />
    </svg>
  )
}

function Node({ n, onOpen, open }) {
  const left = (px(n) / VW) * 100
  const top = (py(n) / VH) * 100
  const flipLeft = n.col >= 3
  return (
    <div className={`rm-node st-${n.state} ${open ? 'is-open' : ''} ${flipLeft ? 'flip' : ''}`} style={{ left: `${left}%`, top: `${top}%` }}>
      <button
        className="rm-pin"
        onMouseEnter={() => onOpen(n.id, true)}
        onMouseLeave={() => onOpen(n.id, false)}
        onFocus={() => onOpen(n.id, true)}
        onBlur={() => onOpen(n.id, false)}
        aria-describedby={`rm-${n.id}`}
      >
        <span className="rm-diamond">
          {n.state === 'active' && (
            <svg className="rm-progress" viewBox="0 0 60 60" aria-hidden="true">
              <circle cx="30" cy="30" r="27" pathLength="1" style={{ strokeDasharray: `${n.progress} 1` }} />
            </svg>
          )}
          <span className="rm-glyph">
            <Glyph state={n.state} />
          </span>
        </span>
        <span className="rm-text">
          <b>{n.title}</b>
          <small>{n.tag}</small>
        </span>
      </button>
      <div className="rm-card" id={`rm-${n.id}`} role="tooltip">
        <span className="rm-card-state">
          {STATE_LABEL[n.state]}
          {n.state === 'active' && ` / ${Math.round(n.progress * 100)}%`}
        </span>
        <p>{n.desc}</p>
      </div>
    </div>
  )
}

export function Roadmap() {
  const ref = useRef(null)
  const [open, setOpen] = useState(null)

  const onOpen = (id, on) => {
    setOpen((cur) => (on ? id : cur === id ? null : cur))
    if (on) sfx('hover')
  }

  useGSAP(
    () => {
      if (reducedMotion) return
      const tl = gsap.timeline({
        scrollTrigger: { trigger: '.rm-canvas', start: 'top 78%', end: 'bottom 70%', scrub: 0.8 },
      })
      for (let col = 0; col <= 4; col++) {
        // animate the inner pin: .rm-node carries the centring transform
        const nodes = ref.current.querySelectorAll(`.rm-slot[data-col="${col}"] .rm-pin`)
        const edges = ref.current.querySelectorAll(`.rm-edge[data-col="${col}"] .draw`)
        tl.fromTo(nodes, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, stagger: 0.05, duration: 0.5, ease: 'back.out(2)' }, col)
        if (edges.length) tl.fromTo(edges, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: 'none' }, col + 0.35)
      }
      gsap.from('.rm-list li', {
        opacity: 0,
        x: -16,
        stagger: 0.05,
        duration: 0.6,
        scrollTrigger: { trigger: '.rm-list', start: 'top 80%' },
      })
    },
    { scope: ref }
  )

  const tiers = [
    { name: 'Cleared', pick: (n) => n.state === 'cleared' },
    { name: 'In progress', pick: (n) => n.state === 'active' },
    { name: 'Next', pick: (n) => n.state === 'locked' },
    { name: 'Endgame', pick: (n) => n.state === 'boss' || n.state === 'final' },
  ]

  return (
    <section ref={ref} className="chapter roadmap" data-chapter="7" id="next">
      <ChapterHead index="07" title="Next Quests" kicker="Where this record is heading. Lit paths are cleared; dashed ones are the next gates." />

      <div className="rm-canvas">
        <svg className="rm-edges" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" aria-hidden="true">
          {roadmap.edges.map(([a, b]) => {
            const A = byId[a]
            const B = byId[b]
            const d = route(A, B)
            const kind = edgeKind(A, B)
            return (
              <g key={`${a}-${b}`} className={`rm-edge ${kind} ${open === a || open === b ? 'hot' : ''}`} data-col={A.col}>
                <path className="draw" d={d} pathLength="1" />
                {kind !== 'dim' && <path className="flow" d={d} />}
              </g>
            )
          })}
        </svg>
        {roadmap.nodes.map((n) => (
          <div key={n.id} className="rm-slot" data-col={n.col}>
            <Node n={n} onOpen={onOpen} open={open === n.id} />
          </div>
        ))}
        <div className="rm-legend" aria-hidden="true">
          <span className="lg-cleared">Cleared</span>
          <span className="lg-active">In progress</span>
          <span className="lg-locked">Locked</span>
          <span className="lg-boss">Boss gate</span>
        </div>
      </div>

      {/* compact version for narrow screens */}
      <ol className="rm-list">
        {tiers.map((t) => (
          <li key={t.name}>
            <p className="rm-tier">{t.name}</p>
            <ul>
              {roadmap.nodes.filter(t.pick).map((n) => (
                <li key={n.id} className={`st-${n.state}`}>
                  <span className="rm-diamond small">
                    <span className="rm-glyph">
                      <Glyph state={n.state} />
                    </span>
                  </span>
                  <div>
                    <b>{n.title}</b>
                    <small>
                      {n.tag}
                      {n.state === 'active' && ` / ${Math.round(n.progress * 100)}%`}
                    </small>
                    <p>{n.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  )
}
