import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'

export interface StudioLook {
  key: string
  rimA: string
  rimB: string
  intensity?: number
}

/**
 * Estúdio de produto: um mapa de ambiente com softboxes (gera os reflexos
 * longos no plástico e na tampa) e luzes de recorte cujas cores podem
 * mudar durante as transições.
 */
export function Studio({ look, lookRef }: { look?: StudioLook; lookRef?: React.MutableRefObject<StudioLook> }) {
  const a = useRef<THREE.SpotLight>(null)
  const b = useRef<THREE.SpotLight>(null)
  const key = useRef<THREE.DirectionalLight>(null)
  const tmp = useRef(new THREE.Color())

  useFrame((_, dt) => {
    const target = lookRef?.current ?? look
    if (!target) return
    const k = 1 - Math.exp(-dt * 3)
    if (a.current) a.current.color.lerp(tmp.current.set(target.rimA), k)
    if (b.current) b.current.color.lerp(tmp.current.set(target.rimB), k)
    if (key.current) key.current.intensity += ((target.intensity ?? 1.6) - key.current.intensity) * k
  })

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight ref={key} position={[2.5, 5, 4]} intensity={1.6} />
      <spotLight ref={a} position={[-5, 2.5, -2]} angle={0.6} penumbra={1} intensity={80} distance={20} color={look?.rimA ?? '#ffffff'} />
      <spotLight ref={b} position={[5, 1.5, -1.5]} angle={0.6} penumbra={1} intensity={60} distance={20} color={look?.rimB ?? '#ffffff'} />
      <Environment resolution={256} frames={1}>
        {/* softbox superior */}
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[8, 4, 1]} />
        {/* tiras verticais: reflexos longos nas laterais do pote */}
        <Lightformer form="rect" intensity={3} position={[-4, 1, 3]} rotation-y={Math.PI / 3} scale={[1.2, 9, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[4.5, 1, 2]} rotation-y={-Math.PI / 2.5} scale={[0.8, 9, 1]} />
        <Lightformer form="rect" intensity={0.8} position={[0, 0, -6]} scale={[10, 4, 1]} color="#c9d2ff" />
        <Lightformer form="ring" intensity={1.2} position={[0, 2, 8]} scale={4} />
      </Environment>
    </>
  )
}
