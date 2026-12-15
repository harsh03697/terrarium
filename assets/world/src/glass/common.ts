import * as T from 'three'

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const tau = 2 * Math.PI
// The last sample of the glass blend is also the first free camera frame.
export const throughGlass = .615
export const portraitOffset = (a:number,aspect:number)=>
  (1-smooth(.55,1.23,aspect))*Math.sin(Math.PI*a)
export const sat = (x: number) => Math.min(1, Math.max(0, x))
export const smooth = (a: number, b: number, x: number) => {
  const t = sat((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, x: number) => a + (b - a) * x
let seed = 48712
export function rand() {
  seed = Math.imul(1664525, seed) + 1013904223 | 0
  return (seed >>> 0) / 4294967296
}

const pixels = new Uint8Array(512 * 512 * 4)
for (let i = 0; i < pixels.length; i++) pixels[i] = Math.floor(rand() * 256)
export const randomMap = new T.DataTexture(pixels, 512, 512)
randomMap.wrapS = randomMap.wrapT = T.RepeatWrapping
randomMap.magFilter = T.LinearFilter
randomMap.minFilter = T.LinearMipmapLinearFilter
randomMap.generateMipmaps = true
randomMap.needsUpdate = true

function at(x: number, z: number) { return pixels[((x & 511) + 512 * (z & 511)) * 4] / 255 }
export function noise(x: number, z: number) {
  const i = Math.floor(x), j = Math.floor(z)
  const u = smooth(0, 1, x - i), w = smooth(0, 1, z - j)
  return mix(mix(at(i, j), at(i+1, j), u), mix(at(i, j+1), at(i+1, j+1), u), w)
}
export function fractal(x: number, y: number, octaves = 5) {
  let n = 0, a = .52
  for (let i = 0; i < octaves; i++) {
    n += a * noise(x, y)
    const xp = 1.75 * x + 1.07 * y + 19.34
    y = -1.07 * x + 1.75 * y + 47.21
    x = xp
    a *= .504
  }
  return n
}
export const uTime = { value: 0 }
export const uReveal = { value: 0 }
export const shared = {
  mood:{value:0}, footprint:{value:new T.Vector4()},
  tRand: {value: randomMap}, uTime, uReveal,
  sun: {value: v(-.45,.285,-.87).normalize()}
}

// All custom materials output display-referred radiance. The final optical pass
// compresses highlights above paper white and applies a small lens vignette.
export const base = /* glsl */ `
  uniform sampler2D tRand;
  uniform float uTime,uReveal;
  uniform vec3 sun;
  uniform vec4 footprint;
  uniform float mood;
  vec3 grade(vec3 c){
    if(mood<.5)return c;
    if(mood<1.5)return c*vec3(1.15,.816,.637)+vec3(.08,.02,.003);
    if(mood<2.5)return c*vec3(.374,.518,.76)+vec3(.027,.043,.101);
    float y=dot(c,vec3(.24,.67,.09));
    return mix(vec3(.081,.175,.193),vec3(1.,.945,.813),floor(y*11.+.5)/11.);
  }
  float sat(float x){return clamp(x,0.,1.);}
  float sq(float x){return x*x;}
  vec4 rn(vec2 p){return texture2D(tRand,(p+.5)/512.);}
  float n(vec2 p){
    vec2 f=fract(p);
    return rn(floor(p)+f*f*(3.-2.*f)).r;
  }
  mat2 rot=mat2(1.73,-1.08,1.08,1.73);
  float fb(vec2 p){
    float a=.49*n(p);
    p=rot*p+18.5;a+=.26*n(p);
    p=rot*p+47.5;a+=.137*n(p);
    p=rot*p+64.2;a+=.073*n(p);
    p=rot*p+25.6;a+=.04*n(p);
    return a;
  }
  float hash(vec2 p) {
    vec3 b=fract(p.xyx*vec3(.1031,.103,.0973));
    b+=dot(b,b.yzx+33.33);
    return fract((b.x+b.y)*b.z);
  }
`

export const quadVertex = /* glsl */ `
  varying vec2 st;
  void main(){
    st=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }
`
export const worldVertex = /* glsl */ `
  varying vec3 W,N;
  varying vec2 st;
  void main(){
    W=(modelMatrix*vec4(position,1.)).xyz;
    N=mat3(modelMatrix)*normal;
    st=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
  }
`
export function quad(fragmentShader:string, uniforms:Record<string,T.IUniform>) {
  const mesh = new T.Mesh(new T.PlaneGeometry(2,2), new T.ShaderMaterial({
    uniforms:{...shared,...uniforms}, vertexShader:quadVertex,
    fragmentShader: base+'\nvarying vec2 st;\n'+fragmentShader,
    depthTest:false, depthWrite:false
  }))
  mesh.frustumCulled = false
  return mesh
}

export function target(w=1,h=1,depth=true) {
  return new T.WebGLRenderTarget(w,h, {type:T.HalfFloatType, depthBuffer:depth})
}
