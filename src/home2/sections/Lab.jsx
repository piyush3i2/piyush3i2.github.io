import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap, reducedMotion } from '../lib/story'
import { sfx } from '../lib/sfx'
import { SystemWindow, ChapterHead } from '../ui/System'

/*
  Stability Lab: the two-stage op-amp from Gate 02 shipped with ~27 deg of
  phase margin because its Miller capacitor had no nulling resistor.
  A simplified model maps Rz to phase margin, then to a second-order step
  response. Too much Rz drops the zero below crossover: margin falls again
  and a slow pole-zero doublet tail appears.
*/

const R_MAX = 3.0 // kOhm
const T_MAX = 22 // normalised time axis
const N = 240

function phaseMargin(r) {
  const g = (x) => Math.exp(-(((x - 1.55) / 0.95) ** 2))
  return 26 + 42 * (g(r) - g(0)) / (1 - g(0))
}

function simulate(r) {
  const pm = phaseMargin(r)
  const zeta = Math.min(0.9, Math.max(0.1, pm / 100))
  const wd = Math.sqrt(1 - zeta * zeta)
  const doublet = Math.max(0, r - 2.15) * 0.16
  const pts = []
  let peak = 0
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * T_MAX
    const y2 = 1 - Math.exp(-zeta * t) * (Math.cos(wd * t) + (zeta / wd) * Math.sin(wd * t))
    const y = y2 - doublet * Math.exp(-t / 7) * (1 - Math.exp(-t * 1.5))
    peak = Math.max(peak, y)
    pts.push([t, y])
  }
  let settle = 0
  for (let i = N; i >= 0; i--) {
    if (Math.abs(pts[i][1] - 1) > 0.02) {
      settle = pts[i][0]
      break
    }
  }
  return { pm, zeta, pts, overshoot: Math.max(0, peak - 1) * 100, settle }
}

function verdict(s) {
  if (s.pm >= 58 && s.overshoot <= 10 && s.settle < 12) return { key: 'ok', label: 'Stable', note: 'Clean settle. The RHP zero is neutralised.' }
  if (s.pm >= 45) return { key: 'warn', label: 'Marginal', note: s.settle >= 12 ? 'Doublet tail: the zero now sits below crossover.' : 'Better, but it still rings.' }
  return { key: 'bad', label: 'Ringing', note: 'The uncancelled RHP zero is eating the phase margin.' }
}

/* scope plot geometry (SVG units) */
const W = 560
const H = 300
const PAD = { l: 34, r: 14, t: 18, b: 26 }
const xs = (t) => PAD.l + (t / T_MAX) * (W - PAD.l - PAD.r)
const ys = (y) => PAD.t + (1 - (y + 0.05) / 1.6) * (H - PAD.t - PAD.b)

function Scope({ sim, state }) {
  const path = useMemo(() => sim.pts.map(([t, y], i) => `${i ? 'L' : 'M'}${xs(t).toFixed(1)},${ys(y).toFixed(1)}`).join(''), [sim])
  const ghost = useRef(null)
  const dot = useRef(null)
  const line = useRef(null)

  // a phosphor dot sweeps the trace like a real scope refresh
  useEffect(() => {
    if (reducedMotion || !line.current) return
    let raf
    const start = performance.now()
    const len = line.current.getTotalLength()
    const tick = (now) => {
      const k = ((now - start) / 2200) % 1
      const p = line.current.getPointAtLength(k * len)
      dot.current?.setAttribute('cx', p.x)
      dot.current?.setAttribute('cy', p.y)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [path])

  // the previous trace lingers like phosphor persistence
  const prev = useRef(path)
  useEffect(() => {
    ghost.current?.setAttribute('d', prev.current)
    if (ghost.current) gsap.fromTo(ghost.current, { opacity: 0.55 }, { opacity: 0, duration: 0.9, ease: 'power2.out' })
    prev.current = path
  }, [path])

  const peakY = ys(1 + sim.overshoot / 100)
  return (
    <svg className={`scope s-${state}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Step response, ${sim.overshoot.toFixed(0)} percent overshoot`}>
      <defs>
        <linearGradient id="trace-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* graticule */}
      {Array.from({ length: 11 }, (_, i) => (
        <line key={`v${i}`} className="g" x1={xs((i / 10) * T_MAX)} x2={xs((i / 10) * T_MAX)} y1={PAD.t} y2={H - PAD.b} />
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <line key={`h${i}`} className="g" x1={PAD.l} x2={W - PAD.r} y1={ys(-0.05 + (i / 8) * 1.6)} y2={ys(-0.05 + (i / 8) * 1.6)} />
      ))}
      {/* 2 % settling band and final value */}
      <rect className="band" x={PAD.l} width={W - PAD.l - PAD.r} y={ys(1.02)} height={ys(0.98) - ys(1.02)} />
      <line className="target" x1={PAD.l} x2={W - PAD.r} y1={ys(1)} y2={ys(1)} />
      {/* input step */}
      <path className="input" d={`M${xs(0)},${ys(0)} L${xs(0.4)},${ys(0)} L${xs(0.4)},${ys(1)} L${xs(T_MAX)},${ys(1)}`} />
      {/* overshoot marker */}
      {sim.overshoot > 1 && (
        <g className="os">
          <line x1={PAD.l} x2={W - PAD.r} y1={peakY} y2={peakY} />
          <text x={W - PAD.r - 4} y={peakY - 6} textAnchor="end">
            +{sim.overshoot.toFixed(0)}%
          </text>
        </g>
      )}
      <path ref={ghost} className="ghost" d={path} />
      <path className="fill" d={`${path}L${xs(T_MAX)},${ys(-0.05)}L${xs(0)},${ys(-0.05)}Z`} />
      <path ref={line} className="trace" d={path} />
      <circle ref={dot} className="beam" r="3.5" cx={xs(0)} cy={ys(0)} />
      <text className="axis" x={PAD.l} y={H - 6}>0</text>
      <text className="axis" x={W - PAD.r} y={H - 6} textAnchor="end">t (normalised)</text>
      <text className="axis" x={6} y={ys(1) + 4}>1.0</text>
    </svg>
  )
}

function Gauge({ pm, state }) {
  // 0..90 deg mapped onto a 180 deg arc
  const a = Math.PI * (1 - Math.min(90, Math.max(0, pm)) / 90)
  const R = 62
  const arc = (from, to) => {
    const p = (deg) => {
      const t = Math.PI * (1 - deg / 90)
      return [70 + Math.cos(t) * R, 74 - Math.sin(t) * R]
    }
    const [x1, y1] = p(from)
    const [x2, y2] = p(to)
    return `M${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2}`
  }
  return (
    <svg className={`gauge s-${state}`} viewBox="0 0 140 86" aria-hidden="true">
      <path className="z bad" d={arc(0, 45)} />
      <path className="z warn" d={arc(45, 58)} />
      <path className="z ok" d={arc(58, 90)} />
      {Array.from({ length: 10 }, (_, i) => {
        const t = Math.PI * (1 - i / 9)
        return <line key={i} className="tk" x1={70 + Math.cos(t) * 52} y1={74 - Math.sin(t) * 52} x2={70 + Math.cos(t) * 46} y2={74 - Math.sin(t) * 46} />
      })}
      <line className="needle" x1="70" y1="74" x2={70 + Math.cos(a) * 56} y2={74 - Math.sin(a) * 56} />
      <circle className="hub" cx="70" cy="74" r="4" />
    </svg>
  )
}

/* two-stage op-amp with Miller compensation: Rz is the part you tune */
function Schematic({ r, state }) {
  const shorted = r < 0.05
  return (
    <svg className={`schem s-${state} ${shorted ? 'shorted' : ''}`} viewBox="0 0 520 300" role="img" aria-label="Two-stage op-amp with Miller capacitor Cc and nulling resistor Rz">
      {/* signal flow */}
      <g className="wire flow">
        <path d="M20,170 H70" />
        <path d="M150,170 H250" />
        <path d="M330,170 H440" />
      </g>
      {/* unity feedback */}
      <path className="wire fb" d="M440,170 V262 H40 V196 H70" />
      {/* stage 1 */}
      <g className="blk">
        <path d="M70,130 L150,170 L70,210 Z" />
        <text x="84" y="166">gm1</text>
        <text className="sm" x="84" y="182">cascode</text>
        <text className="pin" x="56" y="166">+</text>
        <text className="pin" x="56" y="200">-</text>
      </g>
      {/* stage 2 */}
      <g className="blk">
        <path d="M250,135 L330,170 L250,205 Z" />
        <text x="262" y="166">gm2</text>
        <text className="sm" x="262" y="182">push-pull</text>
      </g>
      {/* Miller branch: node A -> Rz -> Cc -> Vout */}
      <g className="wire miller">
        <path d="M200,170 V70 H236" />
        <path d="M304,70 H360" />
        <path d="M372,70 H400 V170" />
      </g>
      {/* Rz: zigzag, or a red short when it is zero */}
      <g className="rz">
        {shorted ? (
          <path className="short" d="M236,70 H304" />
        ) : (
          <path className="res" d="M236,70 l6,-10 l11,20 l11,-20 l11,20 l11,-20 l11,20 l7,-10" />
        )}
        <text x="270" y="44" textAnchor="middle">
          Rz {r.toFixed(2)} k
        </text>
      </g>
      {/* Cc */}
      <g className="cap">
        <line x1="360" y1="54" x2="360" y2="86" />
        <line x1="372" y1="54" x2="372" y2="86" />
        <text x="366" y="44" textAnchor="middle">Cc 500f</text>
      </g>
      {/* load */}
      <g className="wire">
        <path d="M440,170 V196" />
        <line x1="428" y1="196" x2="452" y2="196" />
        <line x1="428" y1="204" x2="452" y2="204" />
        <path d="M440,204 V222" />
        <path className="gnd" d="M430,222 H450 M434,227 H446 M438,232 H442" />
      </g>
      <circle className="node" cx="200" cy="170" r="3.5" />
      <circle className="node" cx="440" cy="170" r="3.5" />
      <text className="lbl" x="192" y="192">A</text>
      <text className="lbl" x="452" y="164">Vout</text>
      <text className="lbl" x="8" y="164">Vin</text>
      <text className="lbl sm" x="458" y="214">CL</text>
    </svg>
  )
}

export function Lab() {
  const [r, setR] = useState(0)
  const sim = useMemo(() => simulate(r), [r])
  const v = verdict(sim)
  const [cleared, setCleared] = useState(false)
  const last = useRef(0)

  const onInput = (e) => {
    const next = +e.target.value
    setR(next)
    if (!cleared && verdict(simulate(next)).key === 'ok') {
      setCleared(true)
      sfx('notify')
    }
    const now = performance.now()
    if (now - last.current > 70) {
      sfx('tick')
      last.current = now
    }
  }

  return (
    <section className="chapter lab" data-chapter="5" id="lab">
      <ChapterHead
        index="05"
        title="Stability Lab"
        kicker="The op-amp from Gate 02 shipped with about 27 degrees of phase margin: its Miller capacitor had no nulling resistor. Find the value that fixes it."
      />
      <SystemWindow title="Stability Lab" glyph="alert" className={`lab-win ${cleared ? 'is-cleared' : ''}`}>
        <div className="lab-grid">
          <div className="lab-left">
            <p className="lab-label">Circuit / two-stage, Miller compensated</p>
            <Schematic r={r} state={v.key} />
            <div className="lab-control">
              <label htmlFor="rz" className="lab-label">
                Nulling resistor <b>Rz</b>
              </label>
              <div className="slider-wrap">
                <input
                  id="rz"
                  type="range"
                  min="0"
                  max={R_MAX}
                  step="0.01"
                  value={r}
                  onChange={onInput}
                  style={{ '--k': r / R_MAX }}
                  aria-valuetext={`${r.toFixed(2)} kilo-ohm, phase margin ${sim.pm.toFixed(0)} degrees`}
                />
                <div className="slider-scale" aria-hidden="true">
                  <span>0</span>
                  <span>1 k</span>
                  <span>2 k</span>
                  <span>3 k</span>
                </div>
              </div>
              <p className="lab-hint">Drag the resistor. Watch the zero move.</p>
            </div>
          </div>

          <div className="lab-right">
            <div className="lab-scope-head">
              <p className="lab-label">Unity-gain step response</p>
              <span className={`lab-state s-${v.key}`}>{v.label}</span>
            </div>
            <div className="scope-frame">
              <Scope sim={sim} state={v.key} />
            </div>
            <div className="lab-read">
              <div className="read gauge-read">
                <Gauge pm={sim.pm} state={v.key} />
                <div>
                  <span>Phase margin</span>
                  <b>{sim.pm.toFixed(0)}&deg;</b>
                </div>
              </div>
              <div className="read">
                <span>Overshoot</span>
                <b>{sim.overshoot.toFixed(1)}%</b>
              </div>
              <div className="read">
                <span>Settling, 2%</span>
                <b>{sim.settle.toFixed(1)}</b>
              </div>
              <div className="read">
                <span>Damping</span>
                <b>{sim.zeta.toFixed(2)}</b>
              </div>
            </div>
            <p className={`lab-note s-${v.key}`}>{v.note}</p>
          </div>
        </div>
        <div className="lab-clear" aria-live="polite">
          {cleared && (
            <>
              <span className="lab-clear-tag">Gate cleared</span>
              <span>Same fix as the real design: a series resistor with Cc moves the zero out of the right half-plane.</span>
            </>
          )}
        </div>
        <p className="lab-foot">Simplified second-order model for illustration. Real values: GPDK180, Cc = 500 fF.</p>
      </SystemWindow>
    </section>
  )
}
