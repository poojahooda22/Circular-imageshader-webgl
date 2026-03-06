import { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'

export function Scene() {
  const meshRef = useRef<THREE.Mesh>(null)
  const groupRef = useRef<THREE.Group>(null)

  useEffect(() => {
    if (!meshRef.current || !groupRef.current) return

    gsap.set(meshRef.current.scale, { x: 0, y: 0, z: 0 })
    gsap.set(groupRef.current.position, { y: -3 })

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

    tl.to(meshRef.current.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 1.2,
    })
    tl.to(
      groupRef.current.position,
      {
        y: 0,
        duration: 1.0,
      },
      '-=0.8'
    )

    return () => {
      tl.kill()
    }
  }, [])

  useFrame((_state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.5
      meshRef.current.rotation.x += delta * 0.2
    }
  })

  return (
    <group ref={groupRef}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 5, 5]} intensity={1.2} />

      <mesh ref={meshRef}>
        <torusKnotGeometry args={[1, 0.35, 128, 32]} />
        <meshStandardMaterial
          color="#6366f1"
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>
    </group>
  )
}
