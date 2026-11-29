import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { productBySlug } from '../data/products'
import { isLowPower } from '../lib/webgl'
import { useUI } from '../store/ui'
import { Package, useFontsReady } from './Packaging'
import { Studio, type StudioLook } from './Studio'
import { clamp01, lineIndex, LINES, smooth, stage } from './stage'

const TAU = Math.PI * 2

const lerpAngle = (a: number, b: number, t: number) => {
  const d = ((((b - a) % TAU) + TAU + Math.PI) % TAU) - Math.PI
  return a + d * t
}

/** Giro ligado à rolagem: pote de frente no meio de cada linha, de costas na troca. */
function scrollYaw(f: number) {
  if (f <= 0) return 0
  const n = Math.round(f)
  const t = f - n
  const at = Math.abs(t)
  if (at < 0.18) return TAU * n + t * 0.7
  const k = smooth(0.18, 0.5, at)
  return TAU * n + Math.sign(t) * (0.126 + (Math.PI - 0.126) * k)
}

interface Drag {
  active: boolean
  x: number
  y: number
  vel: number
  user: number
  pitch: number
  resumeAt: number
}

/* ---------- partículas de pó ---------- */

function dotTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.45, 'rgba(255,255,255,0.6)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function Dust({ count, colorRef, motionRef, introRef }: { count: number; colorRef: RefObject<string>; motionRef: RefObject<boolean>; introRef: RefObject<number> }) {
  const points = useRef<THREE.Points>(null)
  const mat = useRef<THREE.PointsMaterial>(null)
  const tmp = useMemo(() => new THREE.Color(), [])
  const map = useMemo(dotTexture, [])
  const { positions, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const seeds = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU
      const r = 1.5 + Math.random() * 3.2
      positions[i * 3] = Math.cos(a) * r
      positions[i * 3 + 1] = -2.4 + Math.random() * 5
      positions[i * 3 + 2] = Math.sin(a) * r * 0.7 - 0.6
      seeds[i * 2] = Math.random() * TAU
      seeds[i * 2 + 1] = 0.08 + Math.random() * 0.22
    }
    return { positions, seeds }
  }, [count])

  useFrame((state, dt) => {
    const p = points.current
    if (!p || !mat.current) return
    const k = 1 - Math.exp(-dt * 2)
    mat.current.color.lerp(tmp.set(colorRef.current ?? '#ffffff'), k)
    mat.current.opacity = (window.innerWidth < 720 ? 0.45 : 0.7) * (introRef.current ?? 1)
    if (!motionRef.current) return
    const arr = p.geometry.attributes.position.array as Float32Array
    const t = state.clock.elapsedTime
    for (let i = 0; i < count; i++) {
      const sp = seeds[i * 2 + 1]
      arr[i * 3 + 1] += sp * dt
      arr[i * 3] += Math.sin(t * 0.4 + seeds[i * 2]) * dt * 0.05
      if (arr[i * 3 + 1] > 2.7) arr[i * 3 + 1] = -2.4
    }
    p.geometry.attributes.position.needsUpdate = true
    p.rotation.y += dt * 0.03
  })

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={mat} map={map} size={0.055} sizeAttenuation transparent depthWrite={false} opacity={0.7} />
    </points>
  )
}

/* ---------- pote principal ---------- */

function Rig({ drag, onReady }: { drag: RefObject<Drag>; onReady: () => void }) {
  const group = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const shadow = useRef<THREE.Group>(null)
  const pkgs = useRef<(THREE.Group | null)[]>([])
  const { camera, size } = useThree()
  const fontsReady = useFontsReady()
  const reduced = useUI((s) => s.reducedMotion)
  const paused = useUI((s) => s.paused)
  const low = useMemo(isLowPower, [])

  const sm = useRef({ h: 0, f: -1, auto: 0, introStart: -1, readyFrames: 0 })
  const lookRef = useRef<StudioLook>({ key: 'proteina', rimA: LINES[0].rimA, rimB: LINES[0].rimB, intensity: 0 })
  const dustColor = useRef<string>(LINES[0].dust)
  const motionOK = useRef(true)
  const intro = useRef(0)

  const products = useMemo(() => LINES.map((l) => productBySlug(l.slug)!), [])

  useFrame((state, dt) => {
    const d = drag.current!
    const s = sm.current
    const t = state.clock.elapsedTime
    dt = Math.min(dt, 1 / 20)
    const auto = !reduced && !paused
    motionOK.current = auto

    if (!fontsReady) return
    if (s.introStart < 0) s.introStart = t
    const ie = reduced ? 1 : 1 - Math.pow(1 - clamp01((t - s.introStart - 0.15) / 1.9), 3)
    intro.current = ie
    if (!stage.ready && ++s.readyFrames > 2) {
      stage.ready = true
      onReady()
    }

    // rolagem suavizada
    const k = 1 - Math.exp(-dt * 7)
    s.h += (stage.h - s.h) * k
    s.f += (stage.f - s.f) * k
    const mobile = size.width < 720
    const li = lineIndex(s.f)
    pkgs.current.forEach((g, i) => g && (g.visible = i === li))

    // giro: automático no hero, ligado à rolagem nas linhas, sempre com o arraste por cima
    const now = performance.now()
    if (!d.active) {
      d.user += d.vel
      d.vel *= 0.93
      if (now > d.resumeAt) {
        if (s.h < 0.5) {
          s.auto += d.user
          d.user = 0
        } else d.user *= 0.94
        d.pitch *= 0.9
      }
    }
    if (stage.nudge) {
      d.vel += stage.nudge * 0.08
      stage.nudge = 0
      d.resumeAt = now + 2500
    }
    if (auto && !d.active && now > d.resumeAt && Math.abs(d.vel) < 0.002) s.auto += dt * 0.42
    const w = smooth(0.25, 0.95, s.h)
    const yaw = lerpAngle(s.auto, scrollYaw(s.f), w) + d.user - (1 - ie) * 2.6

    if (spin.current) {
      spin.current.rotation.y = yaw
      spin.current.rotation.x = 0.06 + d.pitch + s.h * 0.08
    }

    // enquadramento: distância da câmera garante o pote inteiro em qualquer proporção de tela
    const aspect = size.width / size.height
    const tanH = Math.tan(((30 / 2) * Math.PI) / 180)
    const dH = 2.45 / (mobile ? 0.32 : 0.42) / (2 * tanH)
    const dW = 2.4 / (mobile ? 0.62 : 0.4) / (2 * tanH * aspect)
    const camZ = Math.max(dH, dW) - 0.5 * w
    camera.position.z += (camZ - camera.position.z) * (s.introStart === t ? 1 : k)
    camera.position.y = 0
    camera.lookAt(0, 0, 0)
    const halfH = camera.position.z * tanH
    const halfW = halfH * aspect

    // posição: centro no hero; à direita (desktop) ou acima (celular) nas linhas; encolhe na saída
    const exit = smooth(2.0, 2.4, s.f)
    const heroY = (mobile ? 0.3 : 0.16) * halfH
    const lx = mobile ? 0 : 0.42 * halfW
    const ly = (mobile ? 0.5 : 0.0) * halfH
    const x = lx * w
    const float = auto ? Math.sin(t * 1.1) * 0.05 : 0
    const baseY = heroY + (ly - heroY) * w + exit * exit * 1.25 * halfH
    const y = baseY + float - (1 - ie) * 3.4
    const sc = (mobile ? 1 - 0.1 * w : 1 - 0.04 * w) * (1 - 0.4 * exit) * (0.86 + 0.14 * ie)
    if (group.current) {
      group.current.position.set(x, y, 0)
      group.current.scale.setScalar(sc)
    }
    if (shadow.current) {
      shadow.current.position.set(x, baseY - 1.3 * sc, 0)
      shadow.current.scale.setScalar(sc * (1 - float * 1.5))
      shadow.current.visible = exit < 0.3
    }

    // luz e pó acompanham a linha
    const L = LINES[li]
    lookRef.current = { key: L.key, rimA: L.rimA, rimB: L.rimB, intensity: 1.7 * ie }
    dustColor.current = L.dust
  })

  return (
    <>
      <Studio lookRef={lookRef} />
      <group ref={group}>
        <group ref={spin}>
          {products.map((p, i) => (
            <group key={p.slug} ref={(g) => { pkgs.current[i] = g }} visible={i === 0}>
              <Package product={p} fitHeight={2.45} />
            </group>
          ))}
        </group>
      </group>
      <group ref={shadow}>
        <ContactShadows opacity={0.42} scale={5} blur={2.8} far={2.2} resolution={low ? 256 : 512} color="#0b0c10" />
      </group>
      <Dust count={low ? 160 : 420} colorRef={dustColor} motionRef={motionOK} introRef={intro} />
    </>
  )
}

export default function HeroScene({ eventSource, active, onReady }: { eventSource: RefObject<HTMLElement | null>; active: boolean; onReady: () => void }) {
  const drag = useRef<Drag>({ active: false, x: 0, y: 0, vel: 0, user: 0, pitch: 0, resumeAt: 0 })
  const low = useMemo(isLowPower, [])

  // arrastar para girar: mouse em todas as direções; no toque só na horizontal (a vertical rola a página)
  useEffect(() => {
    const el = eventSource.current
    if (!el) return
    const d = drag.current
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('a,button')) return
      d.active = true
      d.x = e.clientX
      d.y = e.clientY
      d.vel = 0
      el.setPointerCapture?.(e.pointerId)
      el.dataset.dragging = 'true'
    }
    const move = (e: PointerEvent) => {
      if (!d.active) return
      const dx = e.clientX - d.x
      const dy = e.clientY - d.y
      d.x = e.clientX
      d.y = e.clientY
      const dyaw = dx * 0.0105
      d.user += dyaw
      d.vel = dyaw
      if (e.pointerType === 'mouse') d.pitch = Math.max(-0.35, Math.min(0.45, d.pitch + dy * 0.005))
    }
    const up = () => {
      if (!d.active) return
      d.active = false
      d.resumeAt = performance.now() + 2600
      delete el.dataset.dragging
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('lostpointercapture', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('lostpointercapture', up)
    }
  }, [eventSource])

  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={low ? [1, 1.3] : [1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 30, near: 0.1, far: 80, position: [0, 0, 10] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping
        gl.setClearColor(0x000000, 0)
      }}
      style={{ position: 'absolute', inset: 0 }}
      aria-hidden="true"
    >
      <Rig drag={drag} onReady={onReady} />
    </Canvas>
  )
}
