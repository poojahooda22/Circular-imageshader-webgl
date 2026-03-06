precision highp float;

uniform sampler2D tMap;
uniform vec2 uImageSizes;
uniform vec2 uPlaneSizes;

varying vec2 vUv;

void main() {
  /* object-fit: cover */
  vec2 ratio = vec2(
    min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
    min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
  );
  vec2 uv = vec2(
    vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
    vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
  );

  vec4 col = texture2D(tMap, uv);
  /* slight vignette per card */
  vec2 vc = vUv - 0.5;
  float vig = 1.0 - dot(vc, vc) * 1.4;
  gl_FragColor = vec4(col.rgb * clamp(vig, 0.0, 1.0), 1.0);
}
