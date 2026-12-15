import { Vector2 } from 'three'

/** Thin, directional edge filter in display space. Keeps isolated highlights
 * intact and uses a fixed tap count even on very small leaf or reed edges. */
export const edgeFilter = {
  uniforms: { tDiffuse: { value: null }, texel: { value: new Vector2() } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0., 1.);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 texel;
    varying vec2 vUv;
    vec3 tap(vec2 o) { return textureLod(tDiffuse, vUv + o * texel, 0.).rgb; }
    float luma(vec3 c) { return dot(c, vec3(.27,.61,.12)); }
    void main() {
      vec3 color = tap(vec2(0.));
      float nw = luma(tap(vec2(-.68, .68)));
      float ne = luma(tap(vec2( .68, .68)));
      float sw = luma(tap(vec2(-.68,-.68)));
      float se = luma(tap(vec2( .68,-.68)));
      float lo = min(min(nw, ne), min(sw, se));
      float hi = max(max(nw, ne), max(sw, se));
      float range = hi - lo;
      if (range > max(.036, hi * .094)) {
        vec2 tangent = vec2(nw + ne - sw - se, nw + sw - ne - se);
        tangent /= max(abs(tangent.x), abs(tangent.y)) + .032;
        vec3 nearColor = .5 * (tap(tangent * .52) + tap(-tangent * .52));
        vec3 farColor = .5 * (tap(tangent * 1.55) + tap(-tangent * 1.55));
        float valid = 1. - smoothstep(.15, .49, abs(luma(farColor) - luma(nearColor)) / range);
        vec3 filtered = mix(nearColor, farColor, .39 * valid);
        color = mix(color, filtered, .89 * smoothstep(.03, .135, range));
      }
      gl_FragColor = vec4(color, texture2D(tDiffuse,vUv).a);
    }
  `
}
