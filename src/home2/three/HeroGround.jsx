import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { noise } from './shaders'

/*
  The ground the gate stands on: wet stone that mirrors the portal, broken rock
  lit by the gate, monoliths in the mist behind it, and fog rolling at shin
  height. Everything here exists only on the near side of the gate.
*/

const GROUND_Y = -0.4

/* deterministic PRNG so the ruins are the same on every visit */
function makeRand(seed) {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let r = Math.imul(s ^ (s >>> 15), 1 | s)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/* small 3D value-noise fbm for displacing rock geometry */
function hash3(x, y, z) {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return h - Math.floor(h)
}
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const xf = x - xi, yf = y - yi, zf = z - zi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf)
  const l = (a, b, t) => a + (b - a) * t
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz)
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v),
    w
  )
}
function fbm3(x, y, z) {
  let f = 0, a = 0.5
  for (let i = 0; i < 4; i++) {
    f += a * vnoise(x, y, z)
    x *= 2.1; y *= 2.1; z *= 2.1
    a *= 0.5
  }
  return f
}

function rockGeometry(seed, squash = 0.7) {
  const g = new THREE.IcosahedronGeometry(1, 3)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = fbm3(v.x * 1.4 + seed, v.y * 1.4 + seed * 2, v.z * 1.4 - seed)
    // chunky facets: quantise the displacement a little
    const d = 0.62 + Math.round(n * 9) / 9 * 0.75
    v.multiplyScalar(d)
    v.y *= squash
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

/* roughness map: rough stone with smooth wet puddles */
function puddleTexture() {
  const size = 512
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  ctx.fillStyle = 'rgb(205,205,205)'
  ctx.fillRect(0, 0, size, size)
  const rand = makeRand(91)
  for (let i = 0; i < 70; i++) {
    const x = rand() * size, y = rand() * size, r = 20 + rand() * 90
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(20,20,20,0.95)')
    g.addColorStop(0.6, 'rgba(40,40,40,0.6)')
    g.addColorStop(1, 'rgba(205,205,205,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  // fine grit
  const img = ctx.getImageData(0, 0, size, size)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - 0.5) * 40
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, img.data[i] + n))
  }
  ctx.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(6, 6)
  return t
}

function Ground({ low }) {
  const rough = useMemo(() => puddleTexture(), [])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, -6]}>
      <planeGeometry args={[140, 110]} />
      {low ? (
        <meshStandardMaterial color="#070b14" roughness={0.55} metalness={0.4} roughnessMap={rough} />
      ) : (
        <MeshReflectorMaterial
          blur={[420, 120]}
          resolution={768}
          mixBlur={1}
          mixStrength={55}
          mixContrast={1.1}
          roughness={1}
          roughnessMap={rough}
          depthScale={1.1}
          minDepthThreshold={0.35}
          maxDepthThreshold={1.3}
          color="#0e1626"
          metalness={0.4}
        />
      )}
    </mesh>
  )
}

const ROCK_MAT = new THREE.MeshStandardMaterial({ color: '#2b3549', roughness: 0.88, metalness: 0.05, flatShading: true })
const STONE_MAT = new THREE.MeshStandardMaterial({ color: '#1b2333', roughness: 0.8, metalness: 0.1, flatShading: true })

function Rubble({ count }) {
  const shapes = useMemo(() => [rockGeometry(1.3, 0.6), rockGeometry(7.1, 0.75), rockGeometry(3.7, 0.5)], [])
  const r0 = useRef()
  const r1 = useRef()
  const r2 = useRef()

  // lay the rubble out once, deterministically
  useEffect(() => {
    const meshes = [r0.current, r1.current, r2.current]
    if (!meshes[0]) return
    const rand = makeRand(1207)
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const s = new THREE.Vector3()
    const p = new THREE.Vector3()
    const per = Math.ceil(count / 3)
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < per; i++) {
        // clustered around the gate's foot, scattered wider outward
        const a = rand() * Math.PI * 2
        const ring = rand() < 0.55
        const rad = ring ? 3.6 + rand() * 2.6 : 6 + Math.pow(rand(), 0.7) * 16
        let x = Math.cos(a) * rad * 1.15
        let z = Math.sin(a) * rad * 0.7 + 0.6
        if (z > 9) z = 9 - rand() * 3
        const big = !ring && rand() < 0.18
        const sc = big ? 0.9 + rand() * 1.6 : 0.12 + rand() * 0.55
        // keep the threshold (the camera's path through the gate) clear
        if (Math.abs(x) < 2.6 && z > -1.5 && z < 16) x = (x < 0 ? -1 : 1) * (2.8 + rand() * 2)
        p.set(x, GROUND_Y + sc * 0.18, z)
        e.set(rand() * 0.6, rand() * Math.PI * 2, rand() * 0.6)
        q.setFromEuler(e)
        s.set(sc * (0.8 + rand() * 0.6), sc, sc * (0.8 + rand() * 0.6))
        m.compose(p, q, s)
        meshes[k].setMatrixAt(i, m)
      }
      meshes[k].instanceMatrix.needsUpdate = true
    }
  }, [count])

  const per = Math.ceil(count / 3)
  return (
    <>
      <instancedMesh ref={r0} args={[shapes[0], ROCK_MAT, per]} />
      <instancedMesh ref={r1} args={[shapes[1], ROCK_MAT, per]} />
      <instancedMesh ref={r2} args={[shapes[2], ROCK_MAT, per]} />
    </>
  )
}

/* leaning stone slabs in the mist behind the gate */
function Monoliths() {
  const items = useMemo(() => {
    const rand = makeRand(77)
    return Array.from({ length: 9 }, (_, i) => {
      const side = i % 2 ? 1 : -1
      const geo = new THREE.BoxGeometry(1, 1, 1, 3, 6, 2)
      const pa = geo.attributes.position
      const v = new THREE.Vector3()
      for (let j = 0; j < pa.count; j++) {
        v.fromBufferAttribute(pa, j)
        const n = fbm3(v.x * 2 + i, v.y * 2.5, v.z * 2 - i) - 0.5
        v.x += n * 0.22
        v.z += n * 0.18
        if (v.y > 0.3) v.x += (rand() - 0.5) * 0.08 // broken tops
        pa.setXYZ(j, v.x, v.y, v.z)
      }
      geo.computeVertexNormals()
      const h = 4 + rand() * 7
      return {
        geo,
        pos: [side * (5 + rand() * 13), GROUND_Y + h / 2 - 0.3, -6 - rand() * 26],
        rot: [(rand() - 0.5) * 0.12, rand() * Math.PI, side * (0.03 + rand() * 0.12)],
        scale: [0.9 + rand() * 1.6, h, 0.7 + rand() * 1.0],
      }
    })
  }, [])
  return items.map((m, i) => <mesh key={i} geometry={m.geo} material={STONE_MAT} position={m.pos} rotation={m.rot} scale={m.scale} />)
}

const mistVert = /* glsl */ `
  varying vec3 vWorld;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const mistFrag = /* glsl */ `
  uniform float uTime;
  uniform float uGate;
  uniform vec3 uCol;
  uniform float uAmt;
  varying vec3 vWorld;
  ${noise}
  void main(){
    vec2 p = vWorld.xz * 0.12;
    float n = fbm(p + vec2(uTime*0.025, -uTime*0.012));
    float m = fbm(p*2.3 - vec2(uTime*0.04, 0.0) + n);
    float mist = smoothstep(0.35, 0.85, n*0.6 + m*0.55);
    float dist = length(vWorld.xz - vec2(0.0, 0.5));
    float lit = exp(-dist*0.16) * uGate;
    float edge = 1.0 - smoothstep(14.0, 30.0, dist);
    vec3 col = mix(vec3(0.42, 0.52, 0.66), uCol*1.4, lit);
    gl_FragColor = vec4(col, mist * edge * uAmt * (0.35 + lit*0.9));
  }
`

const MIST_U = [0, 1].map((i) => ({
  uTime: { value: 0 },
  uGate: { value: 0 },
  uAmt: { value: i ? 0.14 : 0.22 },
  uCol: { value: new THREE.Color('#47b8ff') },
}))
const MIST_MAT = MIST_U.map(
  (u) => new THREE.ShaderMaterial({ vertexShader: mistVert, fragmentShader: mistFrag, uniforms: u, transparent: true, depthWrite: false })
)

function Mist() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y + 0.15, -4]} material={MIST_MAT[0]} renderOrder={3}>
        <planeGeometry args={[80, 60]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y + 0.75, -4]} material={MIST_MAT[1]} renderOrder={3}>
        <planeGeometry args={[80, 60]} />
      </mesh>
    </>
  )
}

/**
 * @param {{ open: { value: number }, charge: { value: number }, color: THREE.Color, low: boolean }} props
 */
export default function HeroGround({ open, charge, color, low }) {
  const light = useRef()
  const fill = useRef()
  useFrame((state) => {
    const t = state.clock.elapsedTime
    const o = open.value
    const flicker = 1 + Math.sin(t * 7.3) * 0.03 + Math.sin(t * 2.1) * 0.05
    if (light.current) {
      light.current.intensity = o * (150 + charge.value * 120) * flicker
      light.current.color.copy(color)
    }
    if (fill.current) fill.current.intensity = 0.25 + o * 0.25
    MIST_U.forEach((u) => {
      u.uTime.value = t
      u.uGate.value = o
      u.uCol.value.copy(color)
    })
  })
  return (
    <group>
      <Ground low={low} />
      <Rubble count={low ? 60 : 120} />
      <Monoliths />
      <Mist />
      {/* the portal is the key light */}
      <pointLight ref={light} position={[0, 2.6, 1.2]} distance={60} decay={1.7} intensity={0} />
      {/* rim light from behind the gate so the ruins read as silhouettes */}
      <pointLight position={[0, 6, -14]} color="#2f7dff" intensity={40} distance={50} decay={1.4} />
      {/* cold moonlight from the light shafts */}
      <directionalLight ref={fill} position={[-8, 14, 6]} color="#8fb4ff" intensity={0.3} />
      <hemisphereLight args={['#1b2a4a', '#020306', 0.35]} />
    </group>
  )
}
