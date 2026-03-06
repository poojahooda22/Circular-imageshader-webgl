# Infinite Circular WebGL Gallery — Implementation Reference

> Source: [bizarro/infinite-circular-webgl-gallery](https://github.com/bizarro/infinite-circular-webgl-gallery)
> Uses **OGL** (v0.0.61) for WebGL. Our project uses **Three.js** — see §10 for API mappings.

---

## 1. Architecture Overview

```
App (index.js)
 ├── Renderer, Camera, Scene          ← WebGL context
 ├── Media[] (24 instances)           ← image planes on circular arc
 │    ├── image-vertex.glsl           ← wave distortion
 │    ├── image-fragment.glsl         ← aspect-ratio cover + texture
 │    ├── Title  (SDF text)           ← location name overlay
 │    └── Number (SDF text)           ← zero-padded index overlay
 ├── Background (50 floating planes)  ← parallax drift
 └── scroll state + input handlers    ← lerp-eased interaction
```

**Rendering loop:** `rAF → lerp scroll → update Media positions → update Background → render`

---

## 2. Circular Positioning Math

### Y-position (vertical wave — creates the arc)

```js
plane.position.y = Math.cos((plane.position.x / widthTotal) * Math.PI) * 75 - 74.5
```

| Variable | Meaning |
|----------|---------|
| `plane.position.x` | Current horizontal position of this plane |
| `widthTotal` | `(planeWidth + padding) * totalPlanes` — full carousel length |
| `75` | Amplitude of the cosine wave (vertical displacement) |
| `-74.5` | Vertical offset to center the arc |

**How it works:** Normalizes x to `[0, π]`, applies cosine → produces a smooth arc.
- Center plane (x ≈ 0): `cos(0) = 1` → highest point (y ≈ 0.5)
- Edge planes (x ≈ ±widthTotal): `cos(π) = -1` → lowest point (y ≈ -149.5)

### Z-rotation (tilt along the arc)

```js
plane.rotation.z = map(plane.position.x, -widthTotal, widthTotal, Math.PI, -Math.PI)
```

Maps horizontal position linearly to rotation:
- Leftmost plane → rotated +π (180°)
- Center plane → rotation 0
- Rightmost plane → rotated -π (-180°)

Combined with the Y-wave, this creates the **circular carousel illusion** — planes appear to sit on a curved track.

### Our current project uses the same math

In `CircularGallery.tsx`:
```js
// Y-position uses viewport-relative amplitude instead of fixed 75
plane.position.y = Math.cos((plane.position.x / widthTotal) * Math.PI) * (viewport.height * 2.6) - viewport.height * 2.6

// Z-rotation identical
plane.rotation.z = mapRange(plane.position.x, -widthTotal, widthTotal, Math.PI, -Math.PI)
```

---

## 3. Infinite Wrapping Logic

**Concept:** 12 images duplicated to 24. When a plane scrolls offscreen, its offset jumps by `widthTotal` so it reappears on the opposite side.

```js
// Reference implementation (Media.js)
const planeOffset = this.plane.scale.x / 2
const viewportOffset = this.viewport.width

if (direction === 'right' && this.plane.position.x + planeOffset < -viewportOffset) {
  this.extra -= this.widthTotal    // teleport right
}
if (direction === 'left' && this.plane.position.x - planeOffset > viewportOffset) {
  this.extra += this.widthTotal    // teleport left
}
```

**Position formula:** `plane.position.x = initialX - scroll.current - extra`

The `extra` accumulator tracks how many times a plane has been repositioned.

---

## 4. Scroll System

### State

```js
scroll = {
  ease: 0.05,    // lerp factor — 5% per frame ≈ smooth deceleration
  current: 0,    // animated value (what renders)
  target: 0,     // user intent (where we're heading)
  last: 0        // previous frame's current (for direction + speed)
}
```

### Easing (every frame)

```js
scroll.current = lerp(scroll.current, scroll.target, scroll.ease)
// lerp(a, b, t) = a + (b - a) * t
```

### Direction detection

```js
direction = scroll.current > scroll.last ? 'right' : 'left'
```

### Scroll speed (passed to shader)

```js
speed = scroll.current - scroll.last   // positive = right, negative = left
```

### Input handling

| Input | Code | Scale |
|-------|------|-------|
| Mouse wheel | `scroll.target += normalized.pixelY * 0.005` | Tiny per tick |
| Click & drag | `scroll.target = startPos + (startX - clientX) * 0.01` | Relative to drag distance |
| Touch | Same as click/drag via `touches[0].clientX` | Same |

### Snap-to-image (debounced 200ms after scroll ends)

```js
const idx = Math.round(Math.abs(scroll.target) / singlePlaneWidth)
const snap = singlePlaneWidth * idx
scroll.target = scroll.target < 0 ? -snap : snap
```

---

## 5. Vertex Shader — Image Wave Distortion

### Reference code (image-vertex.glsl)

```glsl
precision highp float;

attribute vec3 position;
attribute vec2 uv;

uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uSpeed;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 p = position;

  // Wave deformation on Z-axis
  p.z = (sin(p.x * 4.0 + uTime) * 1.5 + cos(p.y * 2.0 + uTime) * 1.5)
      * (0.1 + uSpeed * 0.5);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
```

### Line-by-line breakdown

| Line | What it does |
|------|-------------|
| `vUv = uv` | Pass UV coordinates to fragment shader for texture sampling |
| `vec3 p = position` | Copy vertex position for modification |
| `sin(p.x * 4.0 + uTime)` | Horizontal wave — frequency 4.0, animated by time |
| `cos(p.y * 2.0 + uTime)` | Vertical wave — frequency 2.0, animated by time |
| `* 1.5` | Amplitude of each wave component |
| `0.1 + uSpeed * 0.5` | Base idle ripple (0.1) + speed-dependent intensity |
| Combined | Two overlapping sine waves create organic cloth/paper-like undulation |

### Our current vertex shader (gallery.vert)

```glsl
p.z = sin(p.x * 2.8 + uTime * 0.0008) * clamp(abs(uSpeed) * 0.4, 0.0, 0.6);
```

**Differences from reference:**
- Single sine wave instead of sin+cos combination
- Time factor is `* 0.0008` (much slower progression — reference uses raw `uTime`)
- Speed is `abs(uSpeed) * 0.4` clamped to 0.6 max (reference has `0.1 + uSpeed * 0.5`)
- No idle animation (clamp starts at 0 when speed = 0)

### Geometry subdivision matters

Both use `PlaneGeometry(1, 1, 100, 50)` — 100×50 segments gives enough vertices for smooth wave deformation.

---

## 6. Fragment Shader — Aspect Ratio Cover + Texture

### Reference code (image-fragment.glsl)

```glsl
precision highp float;

uniform vec2 uImageSizes;
uniform vec2 uPlaneSizes;
uniform sampler2D tMap;

varying vec2 vUv;

void main() {
  // object-fit: cover calculation
  vec2 ratio = vec2(
    min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
    min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
  );

  // Center and scale UVs
  vec2 uv = vec2(
    vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
    vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
  );

  gl_FragColor.rgb = texture2D(tMap, uv).rgb;
  gl_FragColor.a = 1.0;
}
```

### How the cover fit works

1. **Compute aspect ratios:** `planeAspect = uPlaneSizes.x / uPlaneSizes.y`, `imageAspect = uImageSizes.x / uImageSizes.y`
2. **ratio.x:** If plane is wider relative to image → `< 1.0` → UV scaled down horizontally (image cropped on sides)
3. **ratio.y:** If plane is taller relative to image → `< 1.0` → UV scaled down vertically (image cropped top/bottom)
4. **Centering:** `(1.0 - ratio) * 0.5` offsets UVs to center the visible portion

### Our current fragment shader adds vignette

```glsl
vec2 vc = vUv - 0.5;
float vig = 1.0 - dot(vc, vc) * 1.4;
gl_FragColor = vec4(col.rgb * clamp(vig, 0.0, 1.0), 1.0);
```

The reference repo does not apply vignette — this is our enhancement.

---

## 7. Text Rendering (SDF)

The reference repo renders text overlays (location names + image numbers) using **Signed Distance Field** technique with font atlas textures.

### Text vertex shader (text-vertex.glsl)

```glsl
attribute vec2 uv;
attribute vec3 position;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
```

Simple passthrough — no vertex animation on text.

### Text fragment shader (text-fragment.glsl)

```glsl
uniform vec3 uColor;
uniform sampler2D tMap;
varying vec2 vUv;

void main() {
  vec3 color = texture2D(tMap, vUv).rgb;

  // Median of RGB gives signed distance
  float signed = max(min(color.r, color.g), min(max(color.r, color.g), color.b)) - 0.5;
  float d = fwidth(signed);
  float alpha = smoothstep(-d, d, signed);

  if (alpha < 0.02) discard;

  gl_FragColor = vec4(uColor, alpha);
}
```

**Key concepts:**
- Font atlas stores distance-to-edge in RGB channels (MSDF format)
- `median(r,g,b) - 0.5` extracts signed distance value
- `fwidth()` computes screen-space derivative for anti-aliasing width
- `smoothstep(-d, d, signed)` creates crisp but smooth edges
- Result: resolution-independent text rendering

### Font assets

- `freight.json` + `freight.png` — for location titles (serif font)
- `forma.json` + `forma.png` — for numbers (geometric font)

### Text placement

- Title: positioned below plane with -0.085 Y offset
- Number: positioned below plane with -0.03 Y offset
- Both use `depthTest: false` and `transparent: true`

**Note:** Our current project does NOT have text overlays. If we want to add them, we'd need MSDF font generation (e.g., msdf-atlas-gen tool) and the SDF shader.

---

## 8. Background Parallax

### Setup

- 50 plane meshes with random position, scale (0.75–1.0), and speed (0.75–1.0)
- Single shared geometry and flat-color shader (beige #c4c3b6)

### Background vertex shader (background-vertex.glsl)

```glsl
attribute vec3 position;
attribute vec3 normal;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform mat3 normalMatrix;

void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
```

### Background fragment shader (background-fragment.glsl)

```glsl
precision highp float;
uniform float uAlpha;
uniform vec3 uColor;

void main() {
  gl_FragColor.rgb = uColor;
  gl_FragColor.a = 1.0;
}
```

### Parallax update logic

```js
// Horizontal: each mesh scrolls at its own speed
mesh.position.x = mesh.x - scroll.current * mesh.speed

// Vertical: continuous upward drift
mesh.position.y += 0.05 * mesh.speed
if (mesh.position.y > topBound) mesh.position.y -= totalHeight

// Horizontal wrap (same pattern as Media)
if (direction === 'right' && mesh exits left) mesh.extra -= widthTotal
if (direction === 'left' && mesh exits right) mesh.extra += widthTotal
```

**Note:** Our current project does NOT have this background effect. It's optional — the circular gallery works without it.

---

## 9. Responsive Viewport Calculation

Both the reference and our project use the same approach:

```js
// Convert camera FOV to world-space dimensions at the camera's Z distance
const fov = camera.fov * (Math.PI / 180)
const height = 2 * Math.tan(fov / 2) * camera.position.z
const width = height * camera.aspect
viewport = { width, height }
```

### Plane scaling (reference)

```js
// 900px tall, 700px wide target on screen
plane.scale.y = viewport.height * (900 * scale) / screen.height
plane.scale.x = viewport.width * (700 * scale) / screen.width
```

### Plane scaling (our project)

```js
const pxH = screen.height * 0.78
const pxW = pxH * (700 / 900)
plane.scale.y = viewport.height * (pxH / screen.height)
plane.scale.x = viewport.width * (pxW / screen.width)
```

Same formula, slightly different sizing approach (78% of screen height vs fixed 900px).

---

## 10. Key Differences: Reference (OGL) vs Our Project (Three.js)

| Concept | Reference (OGL) | Our Project (Three.js) |
|---------|-----------------|----------------------|
| Library | OGL v0.0.61 | Three.js r183 |
| Renderer | `new Renderer({ alpha: true })` | `new WebGLRenderer({ antialias: true, alpha: true })` |
| Camera | `new Camera({ fov: 45 })` | `new PerspectiveCamera(45, 1, 0.1, 200)` |
| Geometry | `new Plane(gl, { widthSegments: 100, heightSegments: 50 })` | `new PlaneGeometry(1, 1, 100, 50)` |
| Program/Material | `new Program(gl, { vertex, fragment, uniforms })` | `new ShaderMaterial({ vertexShader, fragmentShader, uniforms })` |
| Texture | `new Texture(gl); texture.image = img` | `new TextureLoader().load(url)` |
| Mesh | `new Mesh(gl, { geometry, program })` | `new Mesh(geometry, material)` |
| Scene | `new Transform()` (group node) | `new Scene()` |
| Render | `renderer.render({ scene, camera })` | `renderer.render(scene, camera)` |
| Shader attrs | Explicit: `attribute vec3 position; attribute vec2 uv;` | Three.js auto-injects `position`, `uv`, `modelViewMatrix`, `projectionMatrix` |
| Uniform access | `program.uniforms.uSpeed.value = x` | `material.uniforms.uSpeed.value = x` |

### Shader compatibility note

Three.js **auto-prepends** `attribute`/`uniform` declarations (`position`, `uv`, `modelViewMatrix`, `projectionMatrix`) to shaders. In OGL you must declare them manually. Our vertex shader already omits these declarations because Three.js injects them.

---

## Quick Reference: Utility Functions

```js
// Linear interpolation — used for scroll easing
function lerp(a, b, t) { return a + (b - a) * t }

// Range mapping — used for rotation from position
function map(num, min1, max1, min2, max2) {
  return ((num - min1) / (max1 - min1)) * (max2 - min2) + min2
}

// Random in range — used for background elements
function random(min, max) { return Math.random() * (max - min) + min }
```

---

## Summary: The Core Effect in 5 Steps

1. **Duplicate images** (12 → 24) for seamless infinite loop
2. **Position along cosine wave**: `y = cos(x / totalWidth * π) * amplitude - offset`
3. **Rotate along arc**: `z-rotation = map(x, -total, +total, π, -π)`
4. **Lerp scroll**: `current = lerp(current, target, 0.05)` every frame
5. **Wrap at edges**: when a plane exits one side, teleport it to the other via `extra` offset