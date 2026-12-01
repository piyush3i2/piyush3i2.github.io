import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin)

export const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const isTouch =
  typeof window !== 'undefined' && window.matchMedia('(hover: none), (pointer: coarse)').matches

/**
 * Shared, non-reactive story state. Written by the scroll engine, read every
 * frame by the 3D world and HUD (no React re-renders on scroll).
 *  t        story time: chapter index + progress through that chapter
 *  velocity smoothed scroll velocity
 */
export const story = {
  t: 0,
  velocity: 0,
  progress: 0,
  anchors: [0],
  chapter: 0,
  gateCharge: 0,
  diving: false,
  pointer: { x: 0, y: 0 },
  el: { flash: null, depth: null, bar: null },
}

let lenis = null
const chapterListeners = new Set()

export function onChapter(fn) {
  chapterListeners.add(fn)
  return () => chapterListeners.delete(fn)
}

export function getLenis() {
  return lenis
}

function measure() {
  const nodes = document.querySelectorAll('[data-chapter]')
  const anchors = []
  nodes.forEach((n) => {
    const host = n.parentElement?.classList.contains('pin-spacer') ? n.parentElement : n
    anchors.push(host.getBoundingClientRect().top + window.scrollY)
  })
  anchors[0] = 0
  anchors.push(Math.max(document.documentElement.scrollHeight - window.innerHeight, anchors.at(-1) + 1))
  story.anchors = anchors
  update(window.scrollY)
}

function update(scroll) {
  const a = story.anchors
  // a chapter starts once its top is 65% up the viewport; chapter 0 starts at 0
  const lead = window.innerHeight * 0.35
  const s = scroll + lead * Math.min(1, scroll / Math.max(1, a[1] - lead))
  let i = 0
  while (i < a.length - 2 && s >= a[i + 1]) i++
  const span = Math.max(1, a[i + 1] - a[i])
  story.t = Math.min(a.length - 1, i + Math.min(1, Math.max(0, (s - a[i]) / span)))
  const max = document.documentElement.scrollHeight - window.innerHeight
  story.progress = max > 0 ? scroll / max : 0
  if (story.el.bar) story.el.bar.style.transform = `scaleY(${story.progress})`

  if (i !== story.chapter) {
    story.chapter = i
    chapterListeners.forEach((fn) => fn(i))
  }
}

export function startStory() {
  if (lenis) return lenis
  lenis = new Lenis({
    lerp: reducedMotion ? 1 : 0.085,
    smoothWheel: !reducedMotion,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.4,
  })
  lenis.on('scroll', (e) => {
    story.velocity += (e.velocity - story.velocity) * 0.2
    update(e.scroll)
    ScrollTrigger.update()
  })
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)

  ScrollTrigger.addEventListener('refresh', measure)
  window.addEventListener('pointermove', (e) => {
    story.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    story.pointer.y = (e.clientY / window.innerHeight) * 2 - 1
  })
  lenis.stop()
  if (import.meta.env.DEV) window.__story = { lenis, story, ScrollTrigger }
  requestAnimationFrame(() => ScrollTrigger.refresh())
  return lenis
}

const easeOut = (x) => 1 - Math.pow(1 - x, 4)

export function scrollToChapter(index, { duration = 1.6, easing = easeOut, onComplete } = {}) {
  const target = story.anchors[index]
  if (target == null || !lenis) return
  lenis.scrollTo(index === 0 ? 0 : target + 2, { duration, easing, onComplete })
}

export { gsap, ScrollTrigger, SplitText }
