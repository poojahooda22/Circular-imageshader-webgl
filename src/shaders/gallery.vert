precision highp float;

uniform float uTime;
uniform float uSpeed;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 p = position;

  /* gentle idle wave, amplified on drag */
  float t = uTime * 0.03;
  p.z = (sin(p.x * 4.0 + t) * 1.5 + cos(p.y * 2.0 + t) * 1.5)
      * (0.1 + clamp(abs(uSpeed) * 3.0, 0.0, 0.4));

  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
