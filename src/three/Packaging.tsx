import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import type { Product } from '../data/products'
import { packFor } from '../data/products'
import { drawCapTop, drawLabel, LABEL_GEOMETRY, toTexture } from './labelTexture'

/* ---------- fontes prontas antes de desenhar o rótulo ---------- */

let fontsPromise: Promise<void> | null = null
let fontsDone = false
export function loadFonts() {
  if (!fontsPromise) {
    const f = "'Archivo Variable'"
    fontsPromise = Promise.all(
      ['450', '650', '800', '900'].map((w) => document.fonts.load(`${w} 40px ${f}`, 'IMPETOáãç0123')),
    )
      .then(() => undefined)
      .catch(() => undefined)
      .finally(() => {
        fontsDone = true
      })
  }
  return fontsPromise
}

export function useFontsReady() {
  const [ready, setReady] = useState(fontsDone)
  useEffect(() => {
    if (!ready) loadFonts().then(() => setReady(true))
  }, [ready])
  return ready
}

/* ---------- geometrias (criadas uma vez e compartilhadas) ---------- */

const v2 = (x: number, y: number) => new THREE.Vector2(x, y)

function knurledCap(radius: number, height: number, teeth: number) {
  const shape = new THREE.Shape()
  const depth = radius * 0.018
  const steps = teeth * 4
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const r = radius - (Math.floor(i / 2) % 2 === 0 ? 0 : depth)
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  const bevel = radius * 0.03
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: height - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 1,
  })
  g.rotateX(-Math.PI / 2)
  g.translate(0, bevel, 0)
  g.computeVertexNormals()
  return { geometry: g, top: height }
}

function makeTub() {
  const pts = [
    v2(0, 0), v2(0.86, 0), v2(0.935, 0.012), v2(0.975, 0.045), v2(0.995, 0.1), v2(1.0, 0.16),
    v2(1.0, 1.6), v2(0.994, 1.66), v2(0.975, 1.705), v2(0.955, 1.73), v2(0.95, 1.8), v2(0, 1.8),
  ]
  const body = new THREE.LatheGeometry(pts, 112)
  const { radius, height } = LABEL_GEOMETRY.tub
  const label = new THREE.CylinderGeometry(radius + 0.004, radius + 0.004, height, 160, 1, true, Math.PI, Math.PI * 2)
  label.translate(0, 0.2 + height / 2, 0)
  const cap = knurledCap(1.03, 0.4, 72)
  return { body, label, cap: cap.geometry, capY: 1.72, capTopY: 1.72 + cap.top + 0.002, capTopR: 0.955, height: 2.12 }
}

function makeBottle() {
  const pts = [
    v2(0, 0), v2(0.55, 0), v2(0.595, 0.02), v2(0.615, 0.07), v2(0.62, 0.12), v2(0.62, 1.2),
    v2(0.605, 1.3), v2(0.55, 1.4), v2(0.45, 1.48), v2(0.37, 1.52), v2(0.36, 1.6), v2(0, 1.6),
  ]
  const body = new THREE.LatheGeometry(pts, 96)
  const { radius, height } = LABEL_GEOMETRY.bottle
  const label = new THREE.CylinderGeometry(radius + 0.004, radius + 0.004, height, 128, 1, true, Math.PI, Math.PI * 2)
  label.translate(0, 0.19 + height / 2, 0)
  const cap = knurledCap(0.41, 0.36, 48)
  return { body, label, cap: cap.geometry, capY: 1.5, capTopY: 1.5 + cap.top + 0.002, capTopR: 0.38, height: 1.86 }
}

function makeShaker() {
  const pts = [v2(0, 0), v2(0.68, 0), v2(0.73, 0.025), v2(0.75, 0.09), v2(0.85, 2.62), v2(0.85, 2.7), v2(0, 2.7)]
  const body = new THREE.LatheGeometry(pts, 96)
  const { height } = LABEL_GEOMETRY.shaker
  const y0 = 0.2
  const y1 = y0 + height
  const rAt = (y: number) => 0.75 + ((y - 0.09) / (2.62 - 0.09)) * (0.85 - 0.75) + 0.004
  const label = new THREE.CylinderGeometry(rAt(y1), rAt(y0), height, 128, 1, true, Math.PI, Math.PI * 2)
  label.translate(0, y0 + height / 2, 0)
  const cap = knurledCap(0.89, 0.34, 64)
  return { body, label, cap: cap.geometry, capY: 2.6, capTopY: 2.6 + cap.top + 0.002, capTopR: 0.83, height: 3.18 }
}

const GEOMS: Record<Product['shape'], ReturnType<typeof makeTub>> = {} as never
function geomFor(shape: Product['shape']) {
  if (!GEOMS[shape]) GEOMS[shape] = shape === 'tub' ? makeTub() : shape === 'bottle' ? makeBottle() : makeShaker()
  return GEOMS[shape]
}

/* ---------- texturas com cache ---------- */

const texCache = new Map<string, THREE.CanvasTexture>()
function cachedTexture(key: string, draw: () => HTMLCanvasElement) {
  let t = texCache.get(key)
  if (!t) {
    t = toTexture(draw())
    texCache.set(key, t)
  }
  return t
}

export interface PackageProps {
  product: Product
  flavorId?: string
  sizeId?: string
  /** normaliza a altura para caber no enquadramento */
  fitHeight?: number
  castShadow?: boolean
}

export function Package({ product, flavorId, sizeId, fitHeight = 2.4 }: PackageProps) {
  const fontsReady = useFontsReady()
  const flavor = product.flavors.find((f) => f.id === flavorId) ?? product.flavors[0]
  const size = product.sizes.find((s) => s.id === sizeId) ?? product.sizes[0]
  const pack = packFor(product, flavor.id)
  const g = geomFor(product.shape)

  const labelKey = `${product.slug}|${flavor.id}|${size.id}|${fontsReady}`
  const label = useMemo(
    () => (fontsReady ? cachedTexture(labelKey, () => drawLabel({ product, flavor, size, pack })) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [labelKey],
  )
  const capKey = `cap|${pack.cap}|${pack.ink}|${fontsReady}`
  const capTop = useMemo(() => (fontsReady ? cachedTexture(capKey, () => drawCapTop(pack)) : null), [capKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const scale = (fitHeight / g.height) * (product.shape === 'tub' ? Math.min(1.08, Math.max(0.86, size.scale ** 0.5)) : 1)
  const isShaker = product.shape === 'shaker'

  return (
    <group scale={scale} position={[0, (-g.height * scale) / 2, 0]}>
      <mesh geometry={g.body} castShadow>
        <meshPhysicalMaterial
          color={pack.body}
          roughness={isShaker ? 0.55 : 0.36}
          clearcoat={isShaker ? 0.2 : 0.7}
          clearcoatRoughness={0.22}
        />
      </mesh>
      {label && (
        <mesh geometry={g.label}>
          <meshPhysicalMaterial
            map={label}
            roughness={0.3}
            clearcoat={1}
            clearcoatRoughness={0.1}
            transparent={isShaker}
          />
        </mesh>
      )}
      <mesh geometry={g.cap} position={[0, g.capY, 0]} castShadow>
        <meshPhysicalMaterial color={pack.cap} roughness={0.42} clearcoat={0.35} clearcoatRoughness={0.3} />
      </mesh>
      {capTop && (
        <mesh position={[0, g.capTopY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[g.capTopR, 64]} />
          <meshPhysicalMaterial map={capTop} roughness={0.4} clearcoat={0.4} />
        </mesh>
      )}
      {isShaker && (
        <mesh position={[0.32, g.capTopY + 0.08, 0]}>
          <cylinderGeometry args={[0.16, 0.2, 0.18, 32]} />
          <meshPhysicalMaterial color={pack.accent} roughness={0.4} clearcoat={0.4} />
        </mesh>
      )}
    </group>
  )
}

/** Ângulos usados na galeria e nas imagens pré-renderizadas */
export const ANGLES = {
  frente: { yaw: 0.2, pitch: 0.08 },
  lado: { yaw: 1.25, pitch: 0.05 },
  tabela: { yaw: -1.9, pitch: 0.05 },
  tampa: { yaw: 0.2, pitch: 0.85 },
} as const
export type AngleName = keyof typeof ANGLES
