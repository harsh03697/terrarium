// Each row is [kx, kz, angular velocity, amplitude, phase] in world units.
const spectrum = [
  [1.18, .79, 1.26, .035, .1],
  [-.79, 2.02, 1.53, .021, 1.6],
  [2.56, -1.61, 1.84, .011, .65],
  [.44, -3.35, 2.17, .007, 2.11]
]

export function wave(x: number, z: number, t: number) {
  let y = 0
  for (const [kx, kz, w, a, phase] of spectrum)
    y += a * Math.sin(x * kx + z * kz + w * t + phase)
  return y
}

// Generate both displacement functions from the same coefficients to avoid drift.
export const waveGLSL = `
  vec3 waveField(vec2 p, float t) {
    vec3 result = vec3(0.);
    float angle;
    ${spectrum.map(([kx, kz, w, a, phase]) => `
    angle = dot(p, vec2(${kx}, ${kz})) + ${w} * t + ${phase};
    result += ${a} * vec3(sin(angle), cos(angle) * vec2(${kx}, ${kz}));`).join('\n')}
    return result; // height, dx, dz
  }`
