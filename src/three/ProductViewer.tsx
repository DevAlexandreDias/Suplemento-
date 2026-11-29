import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Product } from '../data/products'
import { isLowPower } from '../lib/webgl'
import { useUI } from '../store/ui'
import { ANGLES, Package, useFontsReady, type AngleName } from './Packaging'
import { Studio } from './Studio'

export interface ViewerHandle {
  zoom: (dir: 1 | -1) => void
  reset: () => void
  angle: (name: AngleName) => void
  rotate: (dYaw: number, dPitch?: number) => void
}

interface Ctl {
  yaw: number
  pitch: number
  dist: number
  tYaw: number
  tPitch: number
  tDist: number
  vel: number
  idleAt: number
}

const DIST = { min: 5.4, max: 11.5, base: 9.2 }
const PITCH = { min: -0.25, max: 1.1 }
const clampP = (p: number) => Math.max(PITCH.min, Math.min(PITCH.max, p))
const clampD = (d: number) => Math.max(DIST.min, Math.min(DIST.max, d))

function Rig({ product, flavorId, sizeId, ctl, onReady }: { product: Product; flavorId: string; sizeId: string; ctl: React.RefObject<Ctl>; onReady: () => void }) {
  const spin = useRef<THREE.Group>(null)
  const pop = useRef<THREE.Group>(null)
  const { camera } = useThree()
  const ready = useFontsReady()
  const reduced = useUI((s) => s.reducedMotion)
  const paused = useUI((s) => s.paused)
  const frames = useRef(0)
  const popT = useRef(1)
  const first = useRef(true)

  // troca de sabor/tamanho: pequeno giro para mostrar o rótulo novo
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    popT.current = 0
    if (!reduced) ctl.current!.tYaw += Math.PI * 2
  }, [flavorId, sizeId, reduced, ctl])

  useFrame((_, dt) => {
    const c = ctl.current!
    dt = Math.min(dt, 1 / 20)
    if (ready && frames.current < 3 && ++frames.current === 3) onReady()
    const now = performance.now()
    if (!reduced && !paused && now > c.idleAt) c.tYaw += dt * 0.28
    c.tYaw += c.vel
    c.vel *= 0.92
    const k = 1 - Math.exp(-dt * 8)
    c.yaw += (c.tYaw - c.yaw) * (1 - Math.exp(-dt * 5))
    c.pitch += (c.tPitch - c.pitch) * k
    c.dist += (c.tDist - c.dist) * k
    if (spin.current) spin.current.rotation.y = c.yaw
    camera.position.set(0, Math.sin(c.pitch) * c.dist, Math.cos(c.pitch) * c.dist)
    camera.lookAt(0, -0.05, 0)
    if (pop.current) {
      popT.current = Math.min(1, popT.current + dt * 2.2)
      const e = popT.current
      pop.current.scale.setScalar(1 - Math.sin(e * Math.PI) * 0.05)
    }
  })

  return (
    <>
      <Studio look={{ key: 'pdp', rimA: '#ffffff', rimB: '#dfe5ff' }} />
      <group ref={pop}>
        <group ref={spin}>
          <Package product={product} flavorId={flavorId} sizeId={sizeId} fitHeight={2.5} />
        </group>
      </group>
      <ContactShadows position={[0, -1.28, 0]} opacity={0.45} scale={6} blur={2.6} far={2.5} resolution={512} frames={Infinity} />
    </>
  )
}

interface Props {
  product: Product
  flavorId: string
  sizeId: string
  initialAngle?: AngleName
  onReady: () => void
  onInteract?: () => void
}

/**
 * Visualizador da página de produto.
 * Mouse: arrastar gira em todas as direções; Ctrl + rolagem aproxima.
 * Toque: arrastar na horizontal gira; pinça aproxima; a rolagem vertical da página continua livre.
 * Teclado (com foco no visualizador): setas giram, + e − aproximam, 0 volta ao início.
 */
const ProductViewer = forwardRef<ViewerHandle, Props>(function ProductViewer({ product, flavorId, sizeId, initialAngle = 'frente', onReady, onInteract }, ref) {
  const host = useRef<HTMLDivElement>(null)
  const a0 = ANGLES[initialAngle]
  const ctl = useRef<Ctl>({ yaw: a0.yaw - 1.2, pitch: a0.pitch, dist: DIST.base + 1.2, tYaw: a0.yaw, tPitch: a0.pitch, tDist: DIST.base, vel: 0, idleAt: performance.now() + 2500 })
  const low = useMemo(isLowPower, [])

  const touch = () => {
    ctl.current.idleAt = performance.now() + 4000
    onInteract?.()
  }

  useImperativeHandle(ref, () => ({
    zoom(dir) {
      touch()
      ctl.current.tDist = clampD(ctl.current.tDist - dir * 1.1)
    },
    reset() {
      touch()
      const c = ctl.current
      const a = ANGLES.frente
      c.tYaw = c.yaw - (((c.yaw - a.yaw) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
      if (c.yaw - c.tYaw > Math.PI) c.tYaw += Math.PI * 2
      c.tPitch = a.pitch
      c.tDist = DIST.base
    },
    angle(name) {
      touch()
      const c = ctl.current
      const a = ANGLES[name]
      const turn = Math.PI * 2
      const base = Math.round((c.yaw - a.yaw) / turn) * turn
      c.tYaw = a.yaw + base
      c.vel = 0
      c.tPitch = a.pitch
    },
    rotate(dYaw, dPitch = 0) {
      touch()
      ctl.current.tYaw += dYaw
      ctl.current.tPitch = clampP(ctl.current.tPitch + dPitch)
    },
  }))

  useEffect(() => {
    const el = host.current
    if (!el) return
    const pts = new Map<number, { x: number; y: number }>()
    let pinch = 0
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      el.setPointerCapture?.(e.pointerId)
      el.dataset.dragging = 'true'
      ctl.current.vel = 0
      touch()
    }
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId)
      if (!p) return
      const c = ctl.current
      if (pts.size === 2) {
        p.x = e.clientX
        p.y = e.clientY
        const [a, b] = [...pts.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch) c.tDist = clampD(c.tDist * (pinch / d))
        pinch = d
        return
      }
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      c.tYaw += dx * 0.011
      c.vel = dx * 0.004
      if (e.pointerType === 'mouse') c.tPitch = clampP(c.tPitch + dy * 0.006)
      touch()
    }
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId)
      pinch = 0
      if (!pts.size) delete el.dataset.dragging
    }
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      ctl.current.tDist = clampD(ctl.current.tDist + e.deltaY * 0.01)
      touch()
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={host} style={{ position: 'absolute', inset: 0, touchAction: 'pan-y', cursor: 'grab' }} data-viewer>
      <Canvas
        dpr={low ? [1, 1.4] : [1, 2]}
        gl={{ antialias: true, alpha: true }}
        camera={{ fov: 26, near: 0.1, far: 60, position: [0, 0.6, 9] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping
          gl.setClearColor(0x000000, 0)
        }}
        aria-hidden="true"
      >
        <Rig product={product} flavorId={flavorId} sizeId={sizeId} ctl={ctl} onReady={onReady} />
      </Canvas>
    </div>
  )
})

export default ProductViewer
