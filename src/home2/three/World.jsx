import { useMemo, useRef, useEffect, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, Noise, ChromaticAberration } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import * as THREE from 'three'
import gsap from 'gsap'
import { story, isTouch } from '../lib/story'
import { sfx } from '../lib/sfx'
import {
  gateVert, gateFrag, crystalVert, crystalFrag, emberVert, emberFrag, inflowVert, inflowFrag, warpVert, warpFrag,
} from './shaders'
import { backdropVert, backdropFrag, chipVert, chipFrag, blockVert, blockFrag } from './realms'
import HeroGround from './HeroGround'

/*
  Four realms along one camera path, keyed to story time t
  (chapter index + fraction; chapters: 0 prologue, 1 status, 2 log,
  3 quests, 4 gates, 5 skills, 6 arise):

    fog    t < 1     the gate in mist and light shafts
    chip   1 .. 5    flying over a silicon die
    scope  5 .. 6    an oscilloscope fills the sky
    ink    6 ..      shadow smoke, violet

  Crossing the gate: the camera is pulled in (tunnel speeds up, slight
  shake, FOV narrows), then rolls through a warp tunnel with a light burst
  and chromatic split, and comes out over the die.
*/

/* seeded PRNG: the world is laid out the same way on every visit */
let seed = 0x5eed1e
function rand() {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296
}

const smooth = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return k * k * (3 - 2 * k)
}

/* ---------- palette: System blue -> Shadow Monarch violet ---------- */
const BLUE = { deep: new THREE.Color('#06205c'), bright: new THREE.Color('#47b8ff'), hot: new THREE.Color('#bfe8ff') }
const VIOLET = { deep: new THREE.Color('#1d0846'), bright: new THREE.Color('#8f5bff'), hot: new THREE.Color('#e2d4ff') }
const tmp = { deep: new THREE.Color(), bright: new THREE.Color(), hot: new THREE.Color() }

/* Uniform sets live at module scope: one world exists, and identity must stay
   stable (GSAP tweens these, and R3F would copy them if passed as props). */
const U = {
  backdrop: {
    uTime: { value: 0 }, uAspect: { value: 1.6 }, uFog: { value: 1 }, uScope: { value: 0 }, uInk: { value: 0 },
    uScroll: { value: 0 }, uMode: { value: 0 },
    uCol: { value: BLUE.bright.clone() }, uDeep: { value: BLUE.deep.clone() }, uInkCol: { value: VIOLET.bright.clone() },
  },
  gate: { uTime: { value: 0 }, uOpen: { value: 0 }, uSpin: { value: 0 }, uBoost: { value: 0 }, uDive: { value: 0 }, uDeep: { value: BLUE.deep.clone() }, uBright: { value: BLUE.bright.clone() } },
  shard: { uTime: { value: 0 }, uCol: { value: BLUE.bright.clone() }, uHot: { value: BLUE.hot.clone() }, uDeep: { value: BLUE.deep.clone() } },
  chip: {
    uTime: { value: 0 }, uVis: { value: 0 },
    uCol: { value: BLUE.bright.clone() }, uHot: { value: BLUE.hot.clone() }, uDeep: { value: BLUE.deep.clone() },
    uGold: { value: new THREE.Color('#d9a548') },
  },
  block: { uTime: { value: 0 }, uVis: { value: 0 }, uCol: { value: BLUE.bright.clone() }, uHot: { value: BLUE.hot.clone() }, uDeep: { value: BLUE.deep.clone() } },
  ember: { uTime: { value: 0 }, uPhase: { value: 0 }, uSize: { value: 10 }, uBoost: { value: 0 }, uCol: { value: BLUE.bright.clone() } },
  inflow: { uPhase: { value: 0 }, uSize: { value: 7 }, uOpen: { value: 0 }, uCol: { value: BLUE.bright.clone() } },
  warp: { uTime: { value: 0 }, uPhase: { value: 0 }, uAmt: { value: 0 }, uCol: { value: BLUE.bright.clone() }, uDeep: { value: BLUE.deep.clone() } },
  shadow: { uTime: { value: 0 }, uPhase: { value: 0 }, uSize: { value: 0 }, uBoost: { value: 0.6 }, uCol: { value: VIOLET.bright.clone() } },
  look: new THREE.Vector3(),
  p1: new THREE.Vector3(),
  p2: new THREE.Vector3(),
  ca: new THREE.Vector2(0.0004, 0.0003),
}

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }
const MAT = {
  backdrop: new THREE.ShaderMaterial({
    vertexShader: backdropVert, fragmentShader: backdropFrag, uniforms: U.backdrop,
    depthTest: false, depthWrite: false, toneMapped: false,
  }),
  // premultiplied: the glow adds light, the interior and lensing band occlude
  gate: new THREE.ShaderMaterial({
    vertexShader: gateVert, fragmentShader: gateFrag, uniforms: U.gate, side: THREE.DoubleSide,
    transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }),
  inflow: new THREE.ShaderMaterial({ vertexShader: inflowVert, fragmentShader: inflowFrag, uniforms: U.inflow, ...additive }),
  warp: new THREE.ShaderMaterial({
    vertexShader: warpVert, fragmentShader: warpFrag, uniforms: U.warp, side: THREE.BackSide,
    ...additive, depthTest: false,
  }),
  shard: new THREE.ShaderMaterial({ vertexShader: crystalVert, fragmentShader: crystalFrag, uniforms: U.shard, toneMapped: false }),
  chip: new THREE.ShaderMaterial({
    vertexShader: chipVert, fragmentShader: chipFrag, uniforms: U.chip, transparent: true, depthWrite: false, toneMapped: false,
  }),
  block: new THREE.ShaderMaterial({
    vertexShader: blockVert, fragmentShader: blockFrag, uniforms: U.block, transparent: true, toneMapped: false,
  }),
  ember: new THREE.ShaderMaterial({ vertexShader: emberVert, fragmentShader: emberFrag, uniforms: U.ember, ...additive }),
  shadow: new THREE.ShaderMaterial({ vertexShader: emberVert, fragmentShader: emberFrag, uniforms: U.shadow, ...additive }),
}

/* ---------- camera path ---------- */
const GATE_T = 0.78 // story time at which the camera crosses the gate
const DIE_Y = -0.4 // height of the silicon surface
const HERO_FOG = new THREE.FogExp2('#0d2544', 0.022)

const PATH = [
  // t,     x,      z,     y,   lookY
  [0.0, -2.7, 15.5, 1.6, 3.7], // prologue: gate beside the name
  [0.45, -1.1, 7.6, 2.0, 3.9],
  [GATE_T, 0.0, 0.0, 2.7, 3.0], // through the gate
  [1.2, 0.0, -10, 5.2, 0.4], // rise over the die, looking down the routing
  [4.9, 0.0, -112, 6.4, 0.9],
  [5.4, 0.0, -124, 9.5, 9.0], // skills: lift off the chip, the scope fills the sky
  [6.0, 0.0, -128, 10.0, 11.0],
  [6.6, 0.0, -132, 11.0, 14.0], // arise: into the smoke
  [7.0, 0.0, -134, 11.5, 15.5], // looking up
]

function sample(t) {
  if (t <= PATH[0][0]) return PATH[0]
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i]
    const b = PATH[i + 1]
    if (t <= b[0]) {
      const k = (t - a[0]) / (b[0] - a[0])
      const e = k * k * (3 - 2 * k)
      return a.map((v, j) => (j === 0 ? t : v + (b[j] - v) * e))
    }
  }
  return PATH[PATH.length - 1]
}

/* ------------------------------------------------------------------ */

function Backdrop() {
  return (
    <mesh renderOrder={-100} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <primitive object={MAT.backdrop} attach="material" />
    </mesh>
  )
}

function Gate() {
  return (
    <group position={[0, 4.4, 0]}>
      <mesh renderOrder={2} frustumCulled={false}>
        <planeGeometry args={[12, 12, 1, 1]} />
        <primitive object={MAT.gate} attach="material" />
      </mesh>
      <GateShards />
      <GateInflow />
    </group>
  )
}

/* debris and light drawn into the rift */
function GateInflow() {
  const geo = useMemo(() => {
    const n = isTouch ? 260 : 520
    const g = new THREE.BufferGeometry()
    const seeds = new Float32Array(n)
    const angs = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      seeds[i] = rand()
      angs[i] = rand() * Math.PI * 2
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    g.setAttribute('aAng', new THREE.BufferAttribute(angs, 1))
    return g
  }, [])
  return (
    <points geometry={geo} frustumCulled={false} renderOrder={3}>
      <primitive object={MAT.inflow} attach="material" />
    </points>
  )
}

/* a tube of rushing light wrapped around the camera during the crossing */
const WARP_GEO = (() => {
  const g = new THREE.CylinderGeometry(2.4, 2.4, 40, 96, 1, true)
  g.rotateX(Math.PI / 2) // axis along z: uv.y 0 far, 1 near
  g.translate(0, 0, -18)
  return g
})()
function Warp() {
  const ref = useRef()
  useFrame(({ camera }) => {
    const m = ref.current
    if (!m) return
    m.visible = U.warp.uAmt.value > 0.002
    m.position.copy(camera.position)
    m.quaternion.copy(camera.quaternion)
  })
  return (
    <mesh ref={ref} geometry={WARP_GEO} renderOrder={50} frustumCulled={false} visible={false}>
      <primitive object={MAT.warp} attach="material" />
    </mesh>
  )
}

const SHARDS = 34
function GateShards() {
  const ref = useRef()
  const group = useRef()
  const shards = useMemo(
    () =>
      Array.from({ length: SHARDS }, (_, i) => {
        const a = (i / SHARDS) * Math.PI * 2 + rand() * 0.15
        const rx = 4.0 + rand() * 0.8
        const ry = 5.15 + rand() * 0.8
        return {
          p: new THREE.Vector3(Math.cos(a) * rx, Math.sin(a) * ry, (rand() - 0.5) * 1.4),
          r: new THREE.Euler(rand() * 3, rand() * 3, a),
          s: 0.07 + rand() * 0.2,
          sp: 0.2 + rand() * 0.7,
        }
      }),
    []
  )
  const geo = useMemo(() => {
    const g = new THREE.OctahedronGeometry(1, 0)
    g.scale(0.6, 1.8, 0.6)
    const seeds = new Float32Array(SHARDS).map(() => rand())
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1))
    return g
  }, [])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    if (!ref.current) return
    shards.forEach((s, i) => {
      s.r.x += dt * s.sp
      s.r.y += dt * s.sp * 0.7
      q.setFromEuler(s.r)
      sc.setScalar(s.s)
      m.compose(s.p, q, sc)
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
    group.current.rotation.z += dt * 0.025
  })
  return (
    <group ref={group}>
      <instancedMesh ref={ref} args={[geo, MAT.shard, SHARDS]} frustumCulled={false} />
    </group>
  )
}

function Die() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, DIE_Y, -95]}>
      <planeGeometry args={[220, 220, 1, 1]} />
      <primitive object={MAT.chip} attach="material" />
    </mesh>
  )
}

/* raised macros and packages; kept off the camera's flight line */
function Blocks({ count }) {
  const ref = useRef()
  useEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3()
    const p = new THREE.Vector3()
    for (let i = 0; i < count; i++) {
      const side = rand() < 0.5 ? -1 : 1
      const x = side * (3.5 + rand() * rand() * 38)
      const z = -6 - rand() * 150
      const w = 1.2 + rand() * 5.5
      const d = 1.2 + rand() * 5.5
      const h = 0.08 + rand() * rand() * 0.9
      p.set(Math.round(x / 0.9) * 0.9, DIE_Y + h / 2, Math.round(z / 0.9) * 0.9)
      q.identity()
      s.set(w, h, d)
      m.compose(p, q, s)
      ref.current.setMatrixAt(i, m)
    }
    ref.current.instanceMatrix.needsUpdate = true
  }, [count])
  return <instancedMesh ref={ref} args={[undefined, MAT.block, count]} frustumCulled={false}>
    <boxGeometry args={[1, 1, 1]} />
  </instancedMesh>
}

function Embers({ count, spread, zFrom, zTo, yTop = 16, material }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const sd = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rand() - 0.5) * spread
      pos[i * 3 + 1] = rand() * yTop
      pos[i * 3 + 2] = zFrom + rand() * (zTo - zFrom)
      sd[i] = rand()
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1))
    return g
  }, [count, spread, zFrom, zTo, yTop])
  return (
    <points geometry={geo} frustumCulled={false}>
      <primitive object={material} attach="material" />
    </points>
  )
}

/* ------------------------------------------------------------------ */

function Director({ awake, low }) {
  const get = useThree((s) => s.get)
  const [inHero, setInHero] = useState(true)
  const inside = useRef()

  useEffect(() => {
    U.ember.uSize.value = low ? 8 : 10
  }, [low])

  useEffect(() => {
    if (import.meta.env.DEV) window.__gate = { u: U.gate, scene: get().scene, gl: get().gl, camera: get().camera }
    if (!awake) return
    const a = gsap.to(U.gate.uOpen, { value: 1, duration: 3.2, ease: 'power3.inOut', delay: 0.15 }) // tears open from a slit
    return () => {
      a.kill()
    }
  }, [awake, get])

  useFrame((state, dt) => {
    const { camera, size } = state
    const time = state.clock.elapsedTime
    const t = story.t
    const [, x, z, y, lookY] = sample(t)

    // realm weights
    const fog = 1 - 0.8 * smooth(GATE_T - 0.05, GATE_T + 0.4, t)
    const chip = smooth(GATE_T - 0.02, GATE_T + 0.3, t) * (1 - smooth(5.0, 5.45, t))
    const scope = smooth(4.95, 5.35, t) * (1 - smooth(5.8, 6.2, t))
    const ink = smooth(5.8, 6.4, t) // shadow smoke at Arise
    const sh = smooth(5.7, 6.3, t)

    // the crossing: pulled toward the gate, then through it
    const dive = smooth(0.2, GATE_T, t) * (1 - smooth(GATE_T, GATE_T + 0.2, t))
    const bell = Math.exp(-(((t - GATE_T) / 0.13) ** 2))
    const warp = smooth(GATE_T - 0.16, GATE_T - 0.02, t) * (1 - smooth(GATE_T + 0.08, GATE_T + 0.34, t))

    tmp.deep.copy(BLUE.deep).lerp(VIOLET.deep, sh)
    tmp.bright.copy(BLUE.bright).lerp(VIOLET.bright, sh)
    tmp.hot.copy(BLUE.hot).lerp(VIOLET.hot, sh)

    const B = U.backdrop
    B.uTime.value = time
    B.uAspect.value = size.width / Math.max(1, size.height)
    B.uFog.value = fog
    B.uScope.value = scope
    B.uInk.value = ink
    B.uScroll.value = story.progress * 14
    B.uMode.value = 1.5 - 1.5 * Math.cos(time * 0.35) // sine -> square -> PPG and back
    B.uCol.value.copy(tmp.bright)
    B.uDeep.value.copy(tmp.deep)
    B.uInkCol.value.copy(tmp.bright)

    U.gate.uTime.value = time
    U.gate.uBoost.value += (story.gateCharge - U.gate.uBoost.value) * (1 - Math.exp(-dt * 4))
    U.gate.uDive.value = dive
    U.gate.uSpin.value += dt * (0.35 + U.gate.uBoost.value * 1.6 + dive * 2.2)
    U.inflow.uOpen.value = U.gate.uOpen.value
    U.inflow.uPhase.value += dt * (1 + U.gate.uBoost.value * 1.8 + dive * 3)
    U.inflow.uCol.value.copy(tmp.bright)
    U.warp.uTime.value = time
    U.warp.uAmt.value = warp
    U.warp.uCol.value.copy(tmp.bright)
    U.warp.uDeep.value.copy(tmp.deep)
    U.shard.uTime.value = time
    U.chip.uTime.value = time
    U.chip.uVis.value = chip
    U.block.uTime.value = time
    U.block.uVis.value = chip
    U.ember.uTime.value = time
    U.shadow.uTime.value = time

    U.gate.uDeep.value.copy(tmp.deep)
    U.gate.uBright.value.copy(tmp.bright)
    U.chip.uCol.value.copy(tmp.bright)
    U.chip.uHot.value.copy(tmp.hot)
    U.chip.uDeep.value.copy(tmp.deep)
    U.block.uCol.value.copy(tmp.bright)
    U.block.uHot.value.copy(tmp.hot)
    U.block.uDeep.value.copy(tmp.deep)
    U.ember.uCol.value.copy(tmp.bright)

    const v = Math.min(Math.abs(story.velocity), 60)
    U.warp.uPhase.value += dt * (1.2 + v * 0.06)
    U.ember.uPhase.value += dt * (0.4 + v * 0.03 + sh * 3.5)
    U.ember.uBoost.value = sh * 0.4
    U.shadow.uPhase.value += dt * (1.2 + sh * 6)
    U.shadow.uSize.value = sh * (low ? 14 : 18)

    // outside world only before the gate, the die only after it
    const crossed = camera.position.z < 0.6
    if (crossed === inHero) {
      setInHero(!crossed)
      if (crossed && awake) sfx('cross')
    }
    state.scene.fog = crossed ? null : HERO_FOG
    if (inside.current) inside.current.visible = crossed && chip > 0.001

    // camera: damped follow + gentle banking over the die + pointer parallax
    const k = 1 - Math.exp(-dt * 3.2)
    const px = story.pointer.x * (isTouch ? 0 : 0.9)
    const py = story.pointer.y * (isTouch ? 0 : 0.45)
    const sway = Math.sin(t * 1.6) * 2.4 * chip
    camera.position.x += (x + sway + px - camera.position.x) * k
    camera.position.y += (y - py - camera.position.y) * k
    camera.position.z += (z - camera.position.z) * k
    U.look.set(camera.position.x * 0.85 + px * 0.35, lookY - py * 0.3, camera.position.z - 12)
    camera.lookAt(U.look)

    // turbulence near the rift: a fine shake, then a roll with the vortex
    const quake = dive * dive * 0.05 + bell * 0.07
    if (quake > 0.001) {
      camera.position.x += (Math.sin(time * 37.1) + Math.sin(time * 23.7)) * quake * 0.5
      camera.position.y += (Math.sin(time * 41.3) + Math.cos(time * 29.9)) * quake * 0.5
    }
    camera.rotateZ(bell * 0.55 + dive * 0.06 * Math.sin(time * 1.3))

    // dolly-zoom feel: narrow while being pulled in, blow wide at the crossing
    const fov = 52 + Math.min(v * 0.18, 9) - dive * 7 + bell * 30
    camera.fov += (fov - camera.fov) * k
    camera.updateProjectionMatrix()

    // keep the hero's HUD reticle locked onto the gate
    const R = story.el.reticle
    if (R) {
      const vis = (1 - smooth(0.1, 0.45, t)) * Math.min(1, U.gate.uOpen.value * 1.4)
      if (vis < 0.01) {
        R.style.opacity = '0'
      } else {
        U.p1.set(0, 4.4, 0).project(camera)
        U.p2.set(0, 4.4 + 4.8, 0).project(camera)
        const sx = (U.p1.x * 0.5 + 0.5) * size.width
        const sy = (-U.p1.y * 0.5 + 0.5) * size.height
        const r = Math.abs(U.p2.y - U.p1.y) * 0.5 * size.height
        const scale = (r * 2.4) / 240
        R.style.opacity = vis.toFixed(3)
        R.style.transform = `translate3d(${(sx - 120).toFixed(1)}px, ${(sy - 120).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`
      }
    }

    if (story.el.flash) {
      const f = Math.exp(-(((t - GATE_T) / 0.06) ** 2)) * 0.85
      story.el.flash.style.opacity = f.toFixed(3)
    }
    // colour split peaks while inside the rift
    U.ca.set(0.0004 + bell * 0.006 + dive * 0.0015, 0.0003 + bell * 0.004)
  })

  return (
    <>
      <Backdrop />
      <Gate />
      <Warp />
      {inHero && (
        <HeroGround open={U.gate.uOpen} charge={U.gate.uBoost} color={U.gate.uBright.value} low={low} />
      )}
      <group ref={inside} visible={false}>
        <Die />
        <Blocks count={low ? 60 : 110} />
      </group>
      <Embers count={low ? 700 : 1500} spread={46} zFrom={18} zTo={-160} material={MAT.ember} />
      <Embers count={low ? 700 : 1600} spread={30} zFrom={-130} zTo={-168} yTop={26} material={MAT.shadow} />
    </>
  )
}

export default function World({ awake }) {
  const low = isTouch || (typeof window !== 'undefined' && window.innerWidth < 820)
  return (
    <Canvas
      className="world"
      dpr={low ? [1, 1.25] : [1, 1.5]}
      camera={{ position: [0, 1.6, 15.5], fov: 52, near: 0.1, far: 260 }}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => gl.setClearColor('#03050c')}
    >
      <Director awake={awake} low={low} />
      <EffectComposer multisampling={0} disableNormalPass>
        <Bloom mipmapBlur intensity={1.05} luminanceThreshold={0.2} luminanceSmoothing={0.35} radius={0.75} />
        <ChromaticAberration offset={U.ca} radialModulation modulationOffset={0.25} />
        <Noise opacity={0.04} premultiply blendFunction={BlendFunction.SCREEN} />
        <Vignette eskil={false} offset={0.18} darkness={0.8} />
      </EffectComposer>
    </Canvas>
  )
}
