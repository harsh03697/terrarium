import * as THREE from 'three'
import { waterGeometry,sideGeometry } from '../scene/Basin'
import { summits } from '../scene/Seabed'
import { makePattern } from './Pattern'
import { waveGLSL } from './Waves'

const vertexShader = /* glsl */ `
  uniform float uTime;
  attribute float shore;
  varying float margin;
  varying vec3 vWorld;
  varying vec2 vSlope;
  varying float vSurface;
  ${waveGLSL}
  void main() {
    vec3 p = (modelMatrix * vec4(position, 1.)).xyz;
    vec3 waves = waveField(p.xz, uTime);
    margin=shore;
    p.y += waves.x+.046*exp(-shore*9.);
    vWorld = p;
    vSlope = waves.yz;
    vec4 view = viewMatrix * vec4(p, 1.);
    vSurface = -view.z;
    gl_Position = projectionMatrix * view;
  }
`

const fragmentShader = /* glsl */ `
  varying float margin;
  uniform sampler2D tSceneColor, tSceneDepth, tField;
  uniform vec2 uResolution, uClip, uBobber;
  uniform float uTime, uClarity, uThreshold, uWake;
  uniform vec3 uShallow, uDeep, uSun, uBoat;
  uniform vec4 uRocks[${summits.length}];
  varying vec3 vWorld;
  varying vec2 vSlope;
  varying float vSurface;

  float eyeDepth(vec2 uv) {
    float depth = texture2D(tSceneDepth, uv).x;
    return uClip.x * uClip.y / (uClip.y - depth * (uClip.y - uClip.x));
  }

  // A narrow, anti-aliased crest. Negative distance is inside the emitter.
  float rings(float dist, float freq, float speed, float extent, float phase) {
    float a = dist * freq - speed * uTime + phase;
    float crest = sin(a);
    float width = min(.14, .45 * fwidth(a));
    return smoothstep(.921 - width, .985 + width, crest)
      * (1. - smoothstep(.16 * extent, extent, dist))
      * smoothstep(-.13, .02, dist);
  }

  void main() {
    vec2 screenUV = gl_FragCoord.xy / uResolution;
    vec2 p = vWorld.xz;
    vec3 V = normalize(cameraPosition - vWorld);
    float t = uTime;
    vec4 drift = texture2D(tField, p * vec2(.049,.091) + t * vec2(.009,-.006));
    vec4 a = texture2D(tField, p * vec2(.113,.273) + drift.rg * .077 + t * vec2(-.012,.018));
    vec4 b = texture2D(tField, p * vec2(.208,.53) + a.gr * .053 + t * vec2(.025,-.02));
    vec2 slopes = (a.rg - .5) * .7 + (b.gr - .5) * .51 + (drift.rg - .5) * .36;
    slopes += (a.b - .24) * vec2(.07, -.09) - vSlope;
    vec3 normal = normalize(vec3(slopes.x, 1., slopes.y));
    float surfaceDepth = vSurface;
    float sceneDepth = eyeDepth(screenUV);
    float waterDepth = max(0., sceneDepth - surfaceDepth);
    // Compare in the same linear, positive eye-space units before accepting the offset.
    vec2 offset = slopes * vec2(uResolution.y / uResolution.x, 1.) * .010
        * smoothstep(.12, 1.8, waterDepth);
    vec2 warped = screenUV + offset;
    float refractedDepth = eyeDepth(warped);
    bool valid = refractedDepth >= surfaceDepth + .015 &&
      all(greaterThanEqual(warped, vec2(0.))) && all(lessThanEqual(warped, vec2(1.)));
    vec2 uv = valid ? warped : screenUV;
    float path = valid ? refractedDepth - surfaceDepth : waterDepth;
    vec3 floorColor = texture2D(tSceneColor, uv).rgb;
    vec3 ray = (vWorld - cameraPosition) / surfaceDepth;
    float d = max(0., path * -ray.y);
    vec2 bed = p + ray.xz * path;

    // Sunlit cells follow the floor, so the pattern has parallax when orbiting.
    vec2 causticUV = bed * .097 + (drift.rg - .5) * .092 + .016 * a.rg;
    float cell = texture2D(tField, causticUV + vec2(.007, .004) * t).b;
    float other = texture2D(tField, causticUV.yx * 1.28 + .11 * a.rg - .006 * t).b;
    float lace = pow(1. - smoothstep(.009, .16, cell), 2.) * (.16 + .84 * other);
    lace += .26 * (1. - smoothstep(.004,.083,other));
    lace *= (1. - smoothstep(.7, 4.7, d)) * smoothstep(.07,.59,d);
    floorColor *= 1. + lace * vec3(.63,.97,1.14);

    // Beer-Lambert transmittance and in-scattering. Keep the water column over
    // the offshore channel blue even when a near object interrupts the ray.
    float optical = (.71 * d + .29 * path) / uClarity;
    vec3 transmission = exp(-vec3(1.49,.71,.49) * optical * (.34 + .66 * smoothstep(.63,1.84,d)));
    float basin = smoothstep(-3., 9.1, .52 * p.x - p.y + 1.15 * (drift.a - .5));
    float absorption = 1. - exp(-.032 * optical * optical);
    float fade = mix(basin, absorption, .46) + .25 * basin * (1. - absorption);
    vec3 water = mix(uShallow, uDeep, fade);
    water *= (.72 + .36 * drift.a) * (1. + .34 * fade);
    water.b += .049 * sin(3.14159 * fade);
    vec3 col = floorColor * transmission + water * (1. - transmission);
    float shade = smoothstep(.04, .27, dot(floorColor, vec3(.25,.63,.12)));
    float closeObject = 1. - smoothstep(3.35,7.8, d);
    col *= 1. - (1. - shade) * closeObject * .512;
    col *= 1. - .12 * smoothstep(1.4, 1.85, d) * (1. - smoothstep(1.92, 2.83, d));
    col += vec3(.025,.124,.132) * lace * (1. - fade);

    // Reflected sky at grazing angles and the bright edge of the shallows.
    float shoal=1.-smoothstep(.03,2.45,margin+.23*(drift.r-.5));
    col=mix(col,vec3(.071,.565,.487)*(.75+.44*b.a),shoal*.44);
    col+=vec3(.132,.247,.236)*pow(1.-clamp(V.y,0.,1.),4.)*(.38+.62*drift.a);
    // Soft hull occlusion, independent of the sun's shadow on the bottom.
    vec2 delta = p - uBoat.xy;
    float c = cos(uBoat.z), s = sin(uBoat.z);
    vec2 q = vec2(c * delta.x - s * delta.y, s * delta.x + c * delta.y);
    float along = clamp(q.y / 2.56, -1., 1.);
    float radius = length(q * vec2(1.038 - .15 * along,.395));
    float hull = (radius - 1.) * (1. + .52 * along * along);
    col *= mix(.55, 1., smoothstep(-.16, .61, hull));

    // Graphic sky reflections over the blue channel, broken up into short brush marks.
    float fresnel = pow(1. - clamp(dot(V, normal), 0., 1.), 3.);
    float sheen = smoothstep(.58, .8, .67 * a.a + .33 * drift.a);
    float brush = smoothstep(.68, .715, .58 * b.a + .42 * a.a);
    col += vec3(.054,.15,.21) * (.62 * fresnel + .078 * sheen + .049 * brush);
    col += vec3(.075,.192,.191) * smoothstep(.806, .84, a.a) * smoothstep(.4,.67,b.g) * .21;

    // Intersecting hull, rock and fishing float each have their own ripples.
    float split = smoothstep(.34, .52, .52 * drift.a + .48 * a.a);
    float wobble = .039 * (a.r - .5) + .084 * (drift.a - .5);
    float boatFoam = rings(hull + wobble, 21., 2.85, .95, .4) * (.055 + .945 * split);
    boatFoam += .84 * (1. - smoothstep(.006,.044,abs(hull + wobble))) * (.36 + .64 * a.a);
    float rockDist = 10.;
    for (int i = 0; i < ${summits.length}; ++i) {
      vec4 r = uRocks[i];
      vec2 z = (p - r.xy) / r.zw;
      rockDist = min(rockDist, (length(z) - 1.) * min(r.z,r.w));
    }
    float rockFoam = rings(rockDist + 1.8 * wobble, 25., 2.19, .62, 1.2) * (.13 + .8 * split);
    float contact = (1. - smoothstep(.01, .054, waterDepth)) * (.57 + .43 * a.a);
    float cork = rings(length(p - uBobber) + .28 * wobble, 29., 3.74, .56, .8);
    float foam = max(contact, max(cork, max(boatFoam,rockFoam))) * uWake;
    float meniscus=1.-smoothstep(.025,.11+fwidth(margin),margin);
    float wash=rings(margin+.125*(drift.r-.5),17.,-1.66,1.1,0.)*(.18+.65*a.a);
    foam=max(foam,max(meniscus,.81*wash*uWake));
    col = mix(col, vec3(1.23,1.46,1.42), clamp(foam, 0., 1.));

    // Reserve the top of the HDR range for the sun. Only crests cross the bloom cutoff.
    vec3 H = normalize(V + uSun);
    float spec = pow(max(0., dot(normal, H)), 385.);
    float spark = smoothstep(uThreshold, min(1.,uThreshold + .065), spec);
    col += vec3(.19,.255,.24) * smoothstep(.24,.81,spec) * .29;
    col = mix(min(col, vec3(2.2)), vec3(2.98,2.99,2.95), spark);
    gl_FragColor = vec4(col, 1.);
  }
`

export function makeWater(
  opaque: THREE.WebGLRenderTarget, camera: THREE.PerspectiveCamera, sun: THREE.Vector3,
  time: THREE.IUniform<number>, boat: THREE.Vector3, bobber: THREE.Vector2
) {
  const uniforms = {
    tSceneColor: { value: opaque.texture }, tSceneDepth: { value: opaque.depthTexture },
    tField: { value: makePattern() }, uTime: time,
    uResolution: { value: new THREE.Vector2(1, 1) },
    uClip: { value: new THREE.Vector2(camera.near, camera.far) },
    uSun: { value: sun.clone().normalize() }, uBoat: { value: boat }, uBobber: { value: bobber },
    uRocks: { value: summits.map(([x,z,w,h]) => new THREE.Vector4(x,z,w,h)) },
    uShallow: { value: new THREE.Color('#1fa883') }, uDeep: { value: new THREE.Color('#06425c') },
    uClarity: { value: 1 }, uThreshold: { value: .795 }, uWake: { value: 1 }
  }
  const geometry = waterGeometry()
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'Lagoon • depth composite'
  mesh.renderOrder = 5
  mesh.frustumCulled = false
  // Outward-facing water cross-section. Once past the near bank the
  // camera sees only the upper face, leaving the far side clear.
  const side = new THREE.Mesh(sideGeometry(), new THREE.ShaderMaterial({
    uniforms,side:THREE.BackSide,
    vertexShader: `
      varying vec3 pt;
      varying float surfaceDepth;
      uniform float uTime;
      ${waveGLSL}
      void main(){
        vec3 p=position;
        p.y+=(waveField(p.xz,uTime).x+.046)*smoothstep(-.72,0.,p.y);
        pt=p;
        vec4 view=modelViewMatrix*vec4(p,1.);
        surfaceDepth=-view.z;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader: `
      uniform sampler2D tSceneColor,tSceneDepth,tField;
      uniform vec2 uResolution,uClip;
      uniform vec3 uShallow,uDeep;
      uniform float uTime,uClarity;
      varying vec3 pt;
      varying float surfaceDepth;
      void main(){
        vec2 st=gl_FragCoord.xy/uResolution;
        float z=texture2D(tSceneDepth,st).x;
        float d=uClip.x*uClip.y/(uClip.y-z*(uClip.y-uClip.x))-surfaceDepth;
        float h=max(0.,-pt.y);
        float trans=exp(-.114*max(0.,d)/uClarity-.28*h)*smoothstep(-.05,.38,d);
        vec3 bed=texture2D(tSceneColor,st).rgb;
        float ripple=texture2D(tField,pt.xz*.045+vec2(.012*uTime,.014*h)).a;
        vec3 tint=mix(uShallow,uDeep,.41+.46*smoothstep(.0,4.9,h));
        vec3 color=tint*(.81+.51*ripple)*exp(-.129*h)+bed*trans;
        color+=vec3(.054,.169,.195)*exp(-h*3.18);
        gl_FragColor=vec4(color,1.);
      }`
  }))
  side.name='Curved waterline'
  side.renderOrder=6
  mesh.add(side)
  function refit(){
    mesh.geometry.dispose();side.geometry.dispose()
    mesh.geometry=waterGeometry();side.geometry=sideGeometry()
  }
  return { mesh, uniforms,refit }
}
