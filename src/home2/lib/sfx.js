// Tiny synthesised sound kit for "System" notifications. No audio files.
// Off until the visitor opts in on the intro screen.

let ctx = null
let master = null
let enabled = false
const listeners = new Set()

function ensure() {
  if (ctx) return ctx
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = 0.22
  const comp = ctx.createDynamicsCompressor()
  master.connect(comp).connect(ctx.destination)
  return ctx
}

export function setSound(on) {
  enabled = on
  if (on) {
    ensure()
    ctx?.resume()
  }
  listeners.forEach((fn) => fn(enabled))
}

export const soundOn = () => enabled
export function onSound(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function tone({ freq, to, type = 'sine', dur = 0.25, gain = 0.5, delay = 0, q = 0 }) {
  const t0 = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  const f = ctx.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = 4200
  f.Q.value = q
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur * 0.6)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(f).connect(g).connect(master)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

function noise({ dur = 0.8, from = 300, to = 3000, gain = 0.25, delay = 0 }) {
  const t0 = ctx.currentTime + delay
  const len = Math.floor(ctx.sampleRate * dur)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource()
  src.buffer = buf
  const f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.Q.value = 1.2
  f.frequency.setValueAtTime(from, t0)
  f.frequency.exponentialRampToValueAtTime(to, t0 + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.4)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  src.connect(f).connect(g).connect(master)
  src.start(t0)
}

const kit = {
  // the classic System chime: two bright partials
  notify() {
    tone({ freq: 1318, dur: 0.5, gain: 0.32 })
    tone({ freq: 1975, dur: 0.6, gain: 0.18, delay: 0.07 })
  },
  open() {
    tone({ freq: 220, to: 660, type: 'triangle', dur: 0.35, gain: 0.25 })
    tone({ freq: 1760, dur: 0.4, gain: 0.12, delay: 0.12 })
  },
  tick() {
    tone({ freq: 2400, type: 'square', dur: 0.05, gain: 0.06 })
  },
  hover() {
    tone({ freq: 3200, dur: 0.04, gain: 0.03 })
  },
  deny() {
    tone({ freq: 180, type: 'sawtooth', dur: 0.22, gain: 0.18 })
    tone({ freq: 150, type: 'sawtooth', dur: 0.26, gain: 0.18, delay: 0.12 })
  },
  gate() {
    noise({ dur: 1.4, from: 180, to: 4200, gain: 0.3 })
    tone({ freq: 55, to: 110, type: 'sine', dur: 1.4, gain: 0.4 })
  },
  // falling through the gate: a downward rush and a low thump
  cross() {
    noise({ dur: 1.1, from: 5200, to: 160, gain: 0.32 })
    tone({ freq: 90, to: 32, type: 'sine', dur: 0.9, gain: 0.5, delay: 0.05 })
    tone({ freq: 660, to: 1980, type: 'triangle', dur: 0.5, gain: 0.08, delay: 0.1 })
  },
  arise() {
    tone({ freq: 55, to: 41, type: 'sawtooth', dur: 1.8, gain: 0.22, q: 6 })
    tone({ freq: 110, to: 82, type: 'triangle', dur: 1.8, gain: 0.2 })
    noise({ dur: 1.6, from: 120, to: 900, gain: 0.18 })
  },
}

export function sfx(name) {
  if (!enabled || !ensure()) return
  kit[name]?.()
}
