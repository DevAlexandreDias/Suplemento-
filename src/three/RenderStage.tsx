import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { productBySlug } from '../data/products'
import { ANGLES, Package, useFontsReady, type AngleName } from './Packaging'
import { Studio } from './Studio'

declare global {
  interface Window { __renderReady?: boolean }
}

function Signal() {
  const frames = useRef(0)
  const ready = useFontsReady()
  useFrame(() => {
    if (!ready) return
    if (++frames.current === 12) window.__renderReady = true
  })
  return null
}

function Rig({ pitch }: { pitch: number }) {
  const { camera } = useThree()
  useEffect(() => {
    const d = 8.4
    camera.position.set(0, Math.sin(pitch) * d, Math.cos(pitch) * d)
    camera.lookAt(0, pitch > 0.4 ? -0.15 : -0.12, 0)
    camera.updateProjectionMatrix()
  }, [camera, pitch])
  return null
}

/**
 * Palco usado pelo script scripts/render-products.mjs para gerar as imagens
 * WebP do catálogo a partir do mesmo modelo 3D (fundo transparente).
 */
export default function RenderStage() {
  // fundo transparente para a captura (o index.html pinta o html de giz)
  useEffect(() => {
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
  }, [])
  const q = new URLSearchParams(window.location.hash.split('?')[1] ?? '')
  const product = productBySlug(q.get('slug') ?? '') ?? productBySlug('whey-isolado')!
  const angle = (q.get('angle') as AngleName) ?? 'frente'
  const a = ANGLES[angle] ?? ANGLES.frente
  const px = Number(q.get('px') ?? 900)
  return (
    <div style={{ width: px, height: px, background: 'transparent' }}>
      <Canvas
        id="render"
        dpr={1}
        gl={{ preserveDrawingBuffer: true, alpha: true, antialias: true }}
        camera={{ fov: 26, near: 0.1, far: 50, position: [0, 0.7, 8.4] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping
          gl.setClearColor(0x000000, 0)
        }}
      >
        <Rig pitch={a.pitch} />
        <Studio look={{ key: 'r', rimA: '#ffffff', rimB: '#dfe5ff' }} />
        <group rotation={[0, a.yaw, 0]}>
          <Package product={product} flavorId={q.get('flavor') ?? undefined} sizeId={q.get('size') ?? undefined} fitHeight={2.5} />
        </group>
        <ContactShadows position={[0, -1.26, 0]} opacity={0.5} scale={6} blur={2.6} far={2.5} resolution={512} frames={1} />
        <Signal />
      </Canvas>
    </div>
  )
}
