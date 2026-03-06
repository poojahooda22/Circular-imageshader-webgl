import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import vertexShader from '../shaders/gallery.vert?raw'
import fragmentShader from '../shaders/gallery.frag?raw'

/* ── helpers ── */
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}
function mapRange(n: number, i1: number, i2: number, o1: number, o2: number) {
  return o1 + ((n - i1) / (i2 - i1)) * (o2 - o1)
}
function random(min: number, max: number) {
  return Math.random() * (max - min) + min
}

/* ── types ── */
interface Screen {
  width: number
  height: number
}
interface Viewport {
  width: number
  height: number
}
interface Scroll {
  ease: number
  current: number
  target: number
  last: number
}

/* ══════════════════════════════════════
   Media — one plane per image
══════════════════════════════════════ */
class Media {
  geometry: THREE.PlaneGeometry
  material!: THREE.ShaderMaterial
  plane!: THREE.Mesh
  image: string
  index: number
  length: number
  scene: THREE.Scene
  screen: Screen
  viewport: Viewport
  extra = 0
  padding = 0
  width = 0
  widthTotal = 0
  x = 0

  constructor(opts: {
    geometry: THREE.PlaneGeometry
    image: string
    index: number
    length: number
    scene: THREE.Scene
    screen: Screen
    viewport: Viewport
  }) {
    this.geometry = opts.geometry
    this.image = opts.image
    this.index = opts.index
    this.length = opts.length
    this.scene = opts.scene
    this.screen = opts.screen
    this.viewport = opts.viewport

    this._createMaterial()
    this._createMesh()
    this.onResize()
  }

  private _createMaterial() {
    const tex = new THREE.DataTexture(
      new Uint8Array([30, 30, 35, 255]),
      1,
      1,
      THREE.RGBAFormat,
    )
    tex.needsUpdate = true

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tMap: { value: tex },
        uImageSizes: { value: new THREE.Vector2(1, 1) },
        uPlaneSizes: { value: new THREE.Vector2(1, 1) },
        uSpeed: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader,
      fragmentShader,
      side: THREE.FrontSide,
    })

    const loader = new THREE.TextureLoader()
    loader.crossOrigin = 'anonymous'
    loader.load(this.image, (t) => {
      t.generateMipmaps = false
      t.minFilter = THREE.LinearFilter
      t.magFilter = THREE.LinearFilter
      this.material.uniforms.tMap.value = t
      this.material.uniforms.uImageSizes.value.set(
        (t.image as HTMLImageElement).naturalWidth || t.image.width,
        (t.image as HTMLImageElement).naturalHeight || t.image.height,
      )
    })
  }

  private _createMesh() {
    this.plane = new THREE.Mesh(this.geometry, this.material)
    this.plane.renderOrder = 1
    this.scene.add(this.plane)
  }

  onResize(sizes?: { screen: Screen; viewport: Viewport }) {
    if (sizes?.screen) this.screen = sizes.screen
    if (sizes?.viewport) this.viewport = sizes.viewport

    const pxH = this.screen.height * 0.65
    const pxW = pxH * (700 / 900)

    this.plane.scale.y = this.viewport.height * (pxH / this.screen.height)
    this.plane.scale.x = this.viewport.width * (pxW / this.screen.width)

    this.material.uniforms.uPlaneSizes.value.set(
      this.plane.scale.x,
      this.plane.scale.y,
    )

    this.padding = this.plane.scale.x * 0.14
    this.width = this.plane.scale.x + this.padding
    this.widthTotal = this.width * this.length
    this.x = this.width * this.index
  }

  update(scroll: Scroll, direction: string, time: number) {
    this.plane.position.x = this.x - scroll.current - this.extra

    /* circular arc — images curve into corners */
    this.plane.position.y =
      Math.cos((this.plane.position.x / this.widthTotal) * Math.PI) *
        (this.viewport.height * 2.6) -
      this.viewport.height * 2.6

    /* tilt along the arc */
    this.plane.rotation.z = mapRange(
      this.plane.position.x,
      -this.widthTotal,
      this.widthTotal,
      Math.PI,
      -Math.PI,
    )

    this.material.uniforms.uSpeed.value = scroll.current - scroll.last
    this.material.uniforms.uTime.value = time

    /* infinite wrap */
    const half = this.plane.scale.x / 2
    const edge = this.viewport.width * 1.1

    if (direction === 'right' && this.plane.position.x + half < -edge) {
      this.extra -= this.widthTotal
    }
    if (direction === 'left' && this.plane.position.x - half > edge) {
      this.extra += this.widthTotal
    }
  }

  destroy() {
    this.scene.remove(this.plane)
    this.material.dispose()
  }
}

/* ══════════════════════════════════════
   Background — floating parallax rects
══════════════════════════════════════ */
interface BgRect {
  mesh: THREE.Mesh
  x: number
  speed: number
  extra: number
}

class Background {
  scene: THREE.Scene
  viewport: Viewport
  geometry: THREE.PlaneGeometry
  material: THREE.MeshBasicMaterial
  rects: BgRect[] = []
  widthTotal = 0

  constructor(opts: { scene: THREE.Scene; viewport: Viewport }) {
    this.scene = opts.scene
    this.viewport = opts.viewport
    this.geometry = new THREE.PlaneGeometry(1, 1)
    this.material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.035,
      depthWrite: false,
    })
    this._create()
  }

  private _create() {
    const vw = this.viewport.width
    const vh = this.viewport.height
    this.widthTotal = vw * 4

    for (let i = 0; i < 50; i++) {
      const mesh = new THREE.Mesh(this.geometry, this.material)
      const s = random(0.75, 1)
      mesh.scale.set(s * 1.6, s * 0.4, 1)
      mesh.position.z = -5 // well behind images + wave distortion

      const x = random(-this.widthTotal / 2, this.widthTotal / 2)
      mesh.position.x = x
      mesh.position.y = random(-vh, vh)

      this.scene.add(mesh)
      this.rects.push({ mesh, x, speed: random(0.75, 1), extra: 0 })
    }
  }

  update(scroll: Scroll, direction: string) {
    const vw = this.viewport.width
    const vh = this.viewport.height

    for (const r of this.rects) {
      // horizontal parallax at individual speed
      r.mesh.position.x = r.x - scroll.current * r.speed - r.extra

      // continuous upward drift
      r.mesh.position.y += 0.05 * r.speed
      if (r.mesh.position.y > vh * 1.5) {
        r.mesh.position.y -= vh * 3
      }

      // horizontal wrap
      const half = r.mesh.scale.x / 2
      const edge = vw * 2
      if (direction === 'right' && r.mesh.position.x + half < -edge) {
        r.extra -= this.widthTotal
      }
      if (direction === 'left' && r.mesh.position.x - half > edge) {
        r.extra += this.widthTotal
      }
    }
  }

  destroy() {
    for (const r of this.rects) this.scene.remove(r.mesh)
    this.geometry.dispose()
    this.material.dispose()
  }
}

/* ══════════════════════════════════════
   GalleryApp — manages renderer & loop
══════════════════════════════════════ */
class GalleryApp {
  container: HTMLDivElement
  renderer!: THREE.WebGLRenderer
  camera!: THREE.PerspectiveCamera
  scene!: THREE.Scene
  planeGeo!: THREE.PlaneGeometry
  medias: Media[] = []
  background!: Background
  screen: Screen = { width: 1, height: 1 }
  viewport: Viewport = { width: 1, height: 1 }
  scroll: Scroll = { ease: 0.05, current: 0, target: 0, last: 0 }
  direction = 'right'
  isDown = false
  startX = 0
  scrollPos = 0
  time = 0
  rafId = 0

  constructor(container: HTMLDivElement) {
    this.container = container
    this._createRenderer()
    this._createCamera()
    this._createScene()
    this._createGeometry()
    this._createBackground()
    this._createMedias()
    this.onResize()
    this._addEvents()
    this._update()
  }

  private _createRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setClearColor(0x000000, 0)
    this.container.appendChild(this.renderer.domElement)
  }

  private _createCamera() {
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200)
    this.camera.position.z = 20
    this.camera.position.y = -0.5
  }

  private _createScene() {
    this.scene = new THREE.Scene()
  }

  private _createGeometry() {
    this.planeGeo = new THREE.PlaneGeometry(1, 1, 100, 50)
  }

  private _createBackground() {
    this.background = new Background({
      scene: this.scene,
      viewport: this.viewport,
    })
  }

  private _createMedias() {
    const seeds = [
      'arch01', 'arch02', 'arch03', 'arch04', 'arch05', 'arch06',
      'arch07', 'arch08', 'arch09', 'arch10', 'arch11', 'arch12',
    ]
    const images = [...seeds, ...seeds].map(
      (s) => `https://picsum.photos/seed/${s}/700/900`,
    )

    this.medias = images.map(
      (img, i) =>
        new Media({
          geometry: this.planeGeo,
          image: img,
          index: i,
          length: images.length,
          scene: this.scene,
          screen: this.screen,
          viewport: this.viewport,
        }),
    )
  }

  onResize = () => {
    this.screen = {
      width: this.container.clientWidth,
      height: this.container.clientHeight,
    }

    this.renderer.setSize(this.screen.width, this.screen.height)
    this.camera.aspect = this.screen.width / this.screen.height
    this.camera.updateProjectionMatrix()

    const fov = this.camera.fov * (Math.PI / 180)
    const h = 2 * Math.tan(fov / 2) * this.camera.position.z
    this.viewport = { height: h, width: h * this.camera.aspect }

    this.medias.forEach((m) =>
      m.onResize({ screen: this.screen, viewport: this.viewport }),
    )
  }

  private _onCheck() {
    if (!this.medias[0]) return
    const { width } = this.medias[0]
    const idx = Math.round(Math.abs(this.scroll.target) / width)
    const snap = width * idx
    this.scroll.target = this.scroll.target < 0 ? -snap : snap
  }

  private _update = () => {
    this.time++
    this.scroll.current = lerp(
      this.scroll.current,
      this.scroll.target,
      this.scroll.ease,
    )
    this.direction = this.scroll.current > this.scroll.last ? 'right' : 'left'

    this.medias.forEach((m) => m.update(this.scroll, this.direction, this.time))
    this.background.update(this.scroll, this.direction)

    this.scroll.last = this.scroll.current
    this.renderer.render(this.scene, this.camera)
    this.rafId = requestAnimationFrame(this._update)
  }

  private _addEvents() {
    const el = this.container

    el.addEventListener('pointerdown', (e) => {
      this.isDown = true
      this.scrollPos = this.scroll.current
      this.startX = e.clientX
      el.setPointerCapture(e.pointerId)
    })

    el.addEventListener('pointermove', (e) => {
      if (!this.isDown) return
      this.scroll.target = this.scrollPos + (this.startX - e.clientX) * 0.04
    })

    const up = () => {
      this.isDown = false
      this._onCheck()
    }
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)

    window.addEventListener('resize', this.onResize)
  }

  destroy() {
    cancelAnimationFrame(this.rafId)
    window.removeEventListener('resize', this.onResize)
    this.medias.forEach((m) => m.destroy())
    this.background.destroy()
    this.planeGeo.dispose()
    this.renderer.dispose()
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement)
    }
  }
}

/* ══════════════════════════════════════
   React component
══════════════════════════════════════ */
export default function CircularGallery() {
  const containerRef = useRef<HTMLDivElement>(null)
  const appRef = useRef<GalleryApp | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    appRef.current = new GalleryApp(containerRef.current)

    return () => {
      appRef.current?.destroy()
      appRef.current = null
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="w-screen h-[700px] max-md:h-[460px] my-[5vh] relative cursor-grab active:cursor-grabbing select-none"
    />
  )
}
