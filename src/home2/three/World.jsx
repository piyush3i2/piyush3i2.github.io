import { useMemo, useRef, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, Noise, ChromaticAberration } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import * as THREE from 'three'
import gsap from 'gsap'
import { story, isTouch } from '../lib/story'
import {
  gateVert, gateFrag, floorVert, floorFrag,
  crystalVert, crystalFrag, emberVert, emberFrag,
} from './shaders'

/* seeded PRNG: the world is laid out the same way on every visit */
let seed = 0x5eed1e
function rand() {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296
}

/* ---------- palette: System blue -> Shadow Monarch violet ---------- */
const BLUE = { deep: new THREE.Color('#06205c'), bright: new THREE.Color('#47b8ff'), hot: new THREE.Color('#bfe8ff') }
const VIOLET = { deep: new THREE.Color('#1d0846'), bright: new THREE.Color('#8f5bff'), hot: new THREE.Color('#e2d4ff') }
const tmp = { deep: new THREE.Color(), bright: new THREE.Color(), hot: new THREE.Color() }
const BG = new THREE.Color('#03050c')
const BG_SHADOW = new THREE.Color('#07020f')

/* Uniform sets live at module scope: exactly one world exists, and this keeps
   object identity stable across StrictMode double renders (GSAP tweens these). */
const U = {
  gate: { uTime: { value: 0 }, uOpen: { value: 0 }, uDeep: { value: BLUE.deep.clone() }, uBright: { value: BLUE.bright.clone() } },
  floor: { uTime: { value: 0 }, uGate: { value: 0 }, uCol: { value: BLUE.bright.clone() } },
  crystal: { uTime: { value: 0 }, uCol: { value: BLUE.bright.clone() }, uHot: { value: BLUE.hot.clone() }, uDeep: { value: BLUE.deep.clone() } },
  ember: { uTime: { value: 0 }, uPhase: { value: 0 }, uSize: { value: 11 }, uBoost: { value: 0 }, uCol: { value: BLUE.bright.clone() } },
  shadow: { uTime: { value: 0 }, uPhase: { value: 0 }, uSize: { value: 0 }, uBoost: { value: 0.6 }, uCol: { value: VIOLET.bright.clone() } },
  arch: new THREE.Color(BLUE.bright),
  fog: new THREE.Color('#03050c'),
  look: new THREE.Vector3(),
}

/* Materials are built here, not as JSX: R3F copies uniform entries when the
   `uniforms` prop is applied, which would detach the numbers we animate. */
const MAT = {
  gate: new THREE.ShaderMaterial({
    vertexShader: gateVert, fragmentShader: gateFrag, uniforms: U.gate,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  }),
  floor: new THREE.ShaderMaterial({ vertexShader: floorVert, fragmentShader: floorFrag, uniforms: U.floor, toneMapped: false }),
  crystal: new THREE.ShaderMaterial({ vertexShader: crystalVert, fragmentShader: crystalFrag, uniforms: U.crystal, toneMapped: false }),
  ember: new THREE.ShaderMaterial({
    vertexShader: emberVert, fragmentShader: emberFrag, uniforms: U.ember,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }),
  shadow: new THREE.ShaderMaterial({
    vertexShader: emberVert, fragmentShader: emberFrag, uniforms: U.shadow,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }),
}

const GATE_T = 0.78 // story time at which the camera crosses the gate to story time (chapter index + fraction) */
// The camera starts left of the gate so the portal sits beside the name,
// then swings onto the axis to pass through it.
const PATH = [
  // t,     x,     z,     y,  lookY
  [0.0, -2.7, 15.5, 1.6, 3.7],
  [0.45, -1.1, 7.6, 2.0, 3.9],
  [0.78, 0.0, 0.0, 2.7, 3.0],
  [1.15, 0.0, -9, 2.3, 2.6],
  [5.55, 0.0, -126, 2.1, 2.5],
  [6.35, 0.0, -139, 2.9, 5.6],
  [7.0, 0.0, -144, 3.3, 7.8],
]

function sample(t) {
  if (t <= PATH[0][0]) return PATH[0]
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i]
    const b = PATH[i + 1]
    if (t <= b[0]) {
      const k = (t - a[0]) / (b[0] - a[0])
      const e = k * k * (3 - 2 * k)
      return [t, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e, a[4] + (b[4] - a[4]) * e]
    }
  }
  return PATH[PATH.length - 1]
}

const smooth = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return k * k * (3 - 2 * k)
}

/* ------------------------------------------------------------------ */

function Gate() {
  return (
    <group position={[0, 4.4, 0]}>
      <mesh renderOrder={2} frustumCulled={false}>
        <planeGeometry args={[12, 12, 1, 1]} />
        <primitive object={MAT.gate} attach="material" />

      </mesh>
      {/* shattered crystal ring orbiting the gate */}
      <GateShards />
    </group>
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
      <instancedMesh ref={ref} args={[geo, null, SHARDS]} frustumCulled={false}>
        <primitive object={MAT.crystal} attach="material" />
      </instancedMesh>
    </group>
  )
}

function Floor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, -80]}>
      <planeGeometry args={[120, 260, 1, 1]} />
      <primitive object={MAT.floor} attach="material" />
    </mesh>
  )
}

function Crystals({ count, zFrom = -6, zLen = 168, xMin = 4.5, xSpread = 16, airborne: airChance = 0.35 }) {
  const ref = useRef()
  const geo = useMemo(() => {
    const g = new THREE.OctahedronGeometry(1, 0)
    g.scale(0.55, 1.9, 0.55)
    g.translate(0, 0.6, 0)
    const seeds = new Float32Array(count)
    for (let i = 0; i < count; i++) seeds[i] = rand()
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1))
    return g
  }, [count])

  useEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const s = new THREE.Vector3()
    const p = new THREE.Vector3()
    for (let i = 0; i < count; i++) {
      const side = rand() < 0.5 ? -1 : 1
      const far = rand()
      const x = side * (xMin + far * far * xSpread)
      const z = zFrom - rand() * zLen
      const big = rand() < 0.12
      const sc = big ? 1.6 + rand() * 2.4 : 0.25 + rand() * 0.9
      const airborne = rand() < airChance
      p.set(x, airborne ? 1.5 + rand() * 8 : -0.6, z)
      e.set((rand() - 0.5) * (airborne ? 1.6 : 0.5), rand() * Math.PI, (rand() - 0.5) * (airborne ? 1.6 : 0.45))
      q.setFromEuler(e)
      s.set(sc, sc * (0.8 + rand() * 0.8), sc)
      m.compose(p, q, s)
      ref.current.setMatrixAt(i, m)
    }
    ref.current.instanceMatrix.needsUpdate = true
  }, [count, zFrom, zLen, xMin, xSpread, airChance])

  return (
    <instancedMesh ref={ref} args={[geo, null, count]} frustumCulled={false}>
      <primitive object={MAT.crystal} attach="material" />
    </instancedMesh>
  )
}

/* magic-circle arches the camera flies through */
function Arches() {
  const group = useRef()
  const arches = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        z: -20 - i * 13,
        rot: rand() * Math.PI,
        dir: i % 2 ? 1 : -1,
      })),
    []
  )
  useFrame((_, dt) => {
    group.current?.children.forEach((g, i) => {
      g.children[0].rotation.z += dt * 0.12 * arches[i].dir
      g.children[1].rotation.z -= dt * 0.2 * arches[i].dir
      g.children[2].rotation.z += dt * 0.05 * arches[i].dir
    })
  })
  return (
    <group ref={group}>
      {arches.map((a, i) => (
        <group key={i} position={[0, 3.0, a.z]}>
          <mesh rotation={[0, 0, a.rot]}>
            <torusGeometry args={[6.4, 0.025, 6, 160, Math.PI * 1.35]} />
            <meshBasicMaterial color={U.arch} toneMapped={false} transparent opacity={0.9} />
          </mesh>
          <mesh rotation={[0, 0, a.rot + 2]}>
            <torusGeometry args={[6.9, 0.012, 6, 160, Math.PI * 0.55]} />
            <meshBasicMaterial color={U.arch} toneMapped={false} transparent opacity={0.6} />
          </mesh>
          <mesh rotation={[0, 0, a.rot + 4]}>
            <torusGeometry args={[5.9, 0.05, 6, 6, Math.PI * 2]} />
            <meshBasicMaterial color={U.arch} toneMapped={false} transparent opacity={0.18} wireframe />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Embers({ count, spread, zFrom, zTo, material }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rand() - 0.5) * spread
      pos[i * 3 + 1] = rand() * 16
      pos[i * 3 + 2] = zFrom + rand() * (zTo - zFrom)
      seed[i] = rand()
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    return g
  }, [count, spread, zFrom, zTo])
  return (
    <points geometry={geo} frustumCulled={false}>
      <primitive object={material} attach="material" />

    </points>
  )
}

/* ------------------------------------------------------------------ */

function Director({ awake, low }) {
  const get = useThree((s) => s.get)
  const dungeon = useRef()
  const outside = useRef()

  useEffect(() => {
    U.ember.uSize.value = low ? 9 : 11
  }, [low])

  useEffect(() => {
    if (import.meta.env.DEV) window.__gate = { u: U.gate, scene: get().scene, gl: get().gl, camera: get().camera }
    if (!awake) return
    const a = gsap.to(U.gate.uOpen, { value: 1, duration: 2.6, ease: 'expo.out', delay: 0.15 })
    const b = gsap.to(U.floor.uGate, { value: 1, duration: 3, ease: 'power2.out', delay: 0.2 })
    return () => {
      a.kill()
      b.kill()
    }
  }, [awake, get])

  useFrame((state, dt) => {
    const { camera } = state
    const time = state.clock.elapsedTime
    const t = story.t
    const [, x, z, y, lookY] = sample(t)

    // shadow phase
    const sh = smooth(5.5, 6.3, t)
    tmp.deep.copy(BLUE.deep).lerp(VIOLET.deep, sh)
    tmp.bright.copy(BLUE.bright).lerp(VIOLET.bright, sh)
    tmp.hot.copy(BLUE.hot).lerp(VIOLET.hot, sh)
    U.gate.uDeep.value.copy(tmp.deep)
    U.gate.uBright.value.copy(tmp.bright)
    U.floor.uCol.value.copy(tmp.bright)
    U.crystal.uCol.value.copy(tmp.bright)
    U.crystal.uHot.value.copy(tmp.hot)
    U.crystal.uDeep.value.copy(tmp.deep)
    U.ember.uCol.value.copy(tmp.bright)
    U.arch.copy(tmp.bright)
    U.fog.copy(BG).lerp(BG_SHADOW, sh)
    state.scene.background = U.fog

    // the dungeon only exists on the far side of the gate
    const inside = camera.position.z < 0.6
    if (dungeon.current) dungeon.current.visible = inside
    if (outside.current) outside.current.visible = !inside

    U.gate.uTime.value = time
    U.floor.uTime.value = time
    U.crystal.uTime.value = time
    U.ember.uTime.value = time
    U.shadow.uTime.value = time
    const v = Math.min(Math.abs(story.velocity), 60)
    U.ember.uPhase.value += dt * (0.5 + v * 0.04 + sh * 3.5)
    U.shadow.uPhase.value += dt * (1.2 + sh * 6)
    U.shadow.uSize.value = sh * (low ? 14 : 18)
    U.ember.uBoost.value = sh * 0.4

    // camera: damped follow + pointer parallax + velocity FOV warp
    const k = 1 - Math.exp(-dt * 3.2)
    const px = story.pointer.x * (isTouch ? 0 : 0.9)
    const py = story.pointer.y * (isTouch ? 0 : 0.45)
    camera.position.x += (x + px - camera.position.x) * k
    camera.position.y += (y - py - camera.position.y) * k
    camera.position.z += (z - camera.position.z) * k
    U.look.set(camera.position.x * 0.92 + px * 0.35, lookY - py * 0.3, camera.position.z - 12)
    camera.lookAt(U.look)
    const fov = 52 + Math.min(v * 0.18, 9) + Math.exp(-(((t - GATE_T) / 0.12) ** 2)) * 22
    camera.fov += (fov - camera.fov) * k
    camera.updateProjectionMatrix()

    // DOM hooks (no React renders)
    if (story.el.flash) {
      const f = Math.exp(-(((t - GATE_T) / 0.075) ** 2))
      story.el.flash.style.opacity = f.toFixed(3)
    }
    if (story.el.depth) story.el.depth.textContent = Math.max(0, 15.5 - camera.position.z).toFixed(1).padStart(5, '0')
  })

  return (
    <>
      <Gate />
      <Floor />
      {/* sparse ruin field around the gate, outside world */}
      <group ref={outside}>
        <Crystals count={low ? 14 : 22} zFrom={4} zLen={10} xMin={8} xSpread={14} airborne={0.15} />
      </group>
      <group ref={dungeon} visible={false}>
        <Crystals count={low ? 150 : 280} />
        <Arches />
        <Embers count={low ? 700 : 1600} spread={26} zFrom={-138} zTo={-172} material={MAT.shadow} />
      </group>
      <Embers count={low ? 900 : 2200} spread={42} zFrom={18} zTo={-170} material={MAT.ember} />
    </>
  )
}

export default function World({ awake }) {
  const low = isTouch || (typeof window !== 'undefined' && window.innerWidth < 820)
  return (
    <Canvas
      className="world"
      dpr={low ? [1, 1.25] : [1, 1.6]}
      camera={{ position: [0, 1.6, 15.5], fov: 52, near: 0.1, far: 220 }}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => gl.setClearColor('#03050c')}
    >
      <Director awake={awake} low={low} />
      <EffectComposer multisampling={0} disableNormalPass>
        <Bloom mipmapBlur intensity={1.15} luminanceThreshold={0.16} luminanceSmoothing={0.35} radius={0.78} />
        <ChromaticAberration offset={[0.0006, 0.0008]} radialModulation modulationOffset={0.4} blendFunction={BlendFunction.NORMAL} />
        <Noise opacity={0.045} premultiply blendFunction={BlendFunction.SCREEN} />
        <Vignette eskil={false} offset={0.18} darkness={0.82} />
      </EffectComposer>
    </Canvas>
  )
}
