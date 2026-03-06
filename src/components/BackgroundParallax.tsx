import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/* ── constants ── */
const PLANE_COUNT = 50
const PLANE_WIDTH = 1.6
const PLANE_HEIGHT = 0.5
const PLANE_COLOR = 0xc4c3b6
const PLANE_OPACITY = 0.05
const DRIFT_SPEED = 0.02
const SCALE_MIN = 0.75
const SCALE_MAX = 1.0
const SPEED_MIN = 0.75
const SPEED_MAX = 1.0
const SPREAD_X = 1.4
const SPAN_Y = 1.6
const FOV = 45
const CAMERA_Z = 20

/* ══════════════════════════════════════
   ParallaxApp — floating background planes
══════════════════════════════════════ */
class ParallaxApp {
  container: HTMLDivElement
  renderer!: THREE.WebGLRenderer
  camera!: THREE.PerspectiveCamera
  scene!: THREE.Scene
  geometry!: THREE.PlaneGeometry
  material!: THREE.MeshBasicMaterial
  planes: THREE.Mesh[] = []
  viewport = { width: 1, height: 1 }
  spreadX = 1
  spanY = 1
  topBound = 1
  bottomBound = -1
  rafId = 0

  constructor(container: HTMLDivElement) {
    this.container = container
    this._createRenderer()
    this._createCamera()
    this._createScene()
    this._computeViewport()
    this._createPlanes()
    this._addEvents()
    this._update()
  }

  private _createRenderer() {
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.container.appendChild(this.renderer.domElement)
  }

  private _createCamera() {
    this.camera = new THREE.PerspectiveCamera(
      FOV,
      window.innerWidth / window.innerHeight,
      0.1,
      100,
    )
    this.camera.position.z = CAMERA_Z
  }

  private _createScene() {
    this.scene = new THREE.Scene()
  }

  private _computeViewport() {
    const fov = this.camera.fov * (Math.PI / 180)
    const h = 2 * Math.tan(fov / 2) * this.camera.position.z
    this.viewport = { height: h, width: h * this.camera.aspect }
    this.spreadX = this.viewport.width * SPREAD_X
    this.spanY = this.viewport.height * SPAN_Y
    this.topBound = this.spanY / 2
    this.bottomBound = -this.spanY / 2
  }

  private _createPlanes() {
    this.geometry = new THREE.PlaneGeometry(PLANE_WIDTH, PLANE_HEIGHT, 1, 1)
    this.material = new THREE.MeshBasicMaterial({
      color: PLANE_COLOR,
      transparent: true,
      opacity: PLANE_OPACITY,
      depthWrite: false,
    })

    for (let i = 0; i < PLANE_COUNT; i++) {
      const mesh = new THREE.Mesh(this.geometry, this.material)

      mesh.position.x = (Math.random() - 0.5) * this.spreadX
      mesh.position.y = (Math.random() - 0.5) * this.spanY
      mesh.rotation.z = (Math.random() - 0.5) * (Math.PI / 6)

      const scale = SCALE_MIN + Math.random() * (SCALE_MAX - SCALE_MIN)
      mesh.scale.set(scale, scale, 1)

      mesh.userData.speed = SPEED_MIN + Math.random() * (SPEED_MAX - SPEED_MIN)

      this.scene.add(mesh)
      this.planes.push(mesh)
    }
  }

  onResize = () => {
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.camera.aspect = window.innerWidth / window.innerHeight
    this.camera.updateProjectionMatrix()
    this._computeViewport()
  }

  private _update = () => {
    for (const plane of this.planes) {
      plane.position.y += DRIFT_SPEED * plane.userData.speed

      if (plane.position.y > this.topBound) {
        plane.position.y = this.bottomBound
        plane.position.x = (Math.random() - 0.5) * this.spreadX
      }
    }

    this.renderer.render(this.scene, this.camera)
    this.rafId = requestAnimationFrame(this._update)
  }

  private _addEvents() {
    window.addEventListener('resize', this.onResize)
  }

  destroy() {
    cancelAnimationFrame(this.rafId)
    window.removeEventListener('resize', this.onResize)
    this.planes.forEach((p) => this.scene.remove(p))
    this.geometry.dispose()
    this.material.dispose()
    this.renderer.dispose()
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement)
    }
  }
}

/* ══════════════════════════════════════
   React component
══════════════════════════════════════ */
export default function BackgroundParallax() {
  const containerRef = useRef<HTMLDivElement>(null)
  const appRef = useRef<ParallaxApp | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    appRef.current = new ParallaxApp(containerRef.current)

    return () => {
      appRef.current?.destroy()
      appRef.current = null
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 pointer-events-none"
    />
  )
}
