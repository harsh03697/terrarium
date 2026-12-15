import * as T from 'three'
import { base,shared,quadVertex,smooth } from './common'
import { windowShader } from './Room'
import {form} from '../scene/Form'

// Reuse the window and landscape from the exterior. Looking out through
// curved glass also exposes the heel and the inside face of the stopper.
const wall=/* glsl */`
  varying vec2 st;
  uniform float within;
  uniform sampler2D profileMap;
  uniform vec3 origin,structure;
  uniform vec4 sizes;
  uniform float closure;
  // Mean water level and every point of the far wall use the same
  // room-to-miniature transform as the perspective camera.
  float field(vec3 p){
    vec3 q=p*sizes.w+origin;
    if(structure.z>1.5){
      vec3 box=abs(q-vec3(0.,structure.x+structure.y*.5,0.))-vec3(sizes.x,structure.y*.5,sizes.y);
      return max(box.x,max(box.y,box.z));
    }
    bool horizontal=structure.z<.5;
    float u=horizontal?(q.x+3.22*sizes.z)/(6.38*sizes.z):(q.y-structure.x)/structure.y;
    float r=texture2D(profileMap,vec2(u,.5)).r*3.;
    float f=horizontal?length(q.yz-vec2(structure.x,0.)):length(q.xz);
    return max(f-r,4.*max(-u,u-1.));
  }
  vec3 findGlass(vec3 ray){
    vec3 eye=cameraPosition;
    if(field(eye)>-.025){
      vec3 nearPoint=eye+ray*max(0.,-dot(ray,eye));
      // Rays still outside during the dolly can graze the silhouette.
      if(field(nearPoint)>-.04)nearPoint*=.54;
      if(field(nearPoint)>-.01)nearPoint=vec3(0.);
      eye=mix(eye,nearPoint,smoothstep(-.025,0.,field(eye)));
    }
    float lo=0.,hi=11./sizes.w;
    for(int i=0;i<15;i++){
      float t=.5*(lo+hi);
      if(field(eye+t*ray)>.0)hi=t;else lo=t;
    }
    return eye+lo*ray;
  }
  float stripe(float x,float mid,float w){return exp(-sq((x-mid)/w));}
  void main(){
    vec3 ray=normalize((world*vec4((inverseP*vec4(st*2.-1.,1.,1.)).xyz,0.)).xyz);
    vec3 p=findGlass(ray);
    vec2 k=vec2(.087,0.);
    vec3 normal=normalize(vec3(field(p+k.xyy)-field(p-k.xyy),field(p+k.yxy)-field(p-k.yxy),field(p+k.yyx)-field(p-k.yyx))+vec3(.000001));
    float rim=1.-sat(dot(ray,normal));
    float h=p.y;
    vec3 glass=p*sizes.w+origin;
    vec3 transmitted=normalize(ray+vec3(-.093*normal.x,.037*normal.y+.006*sin(3.*normal.y),0.));
    vec3 c=grade(roomRay(glass,transmitted));
    float width=smoothstep(.56,.98,abs(normal.x));
    c=mix(c,vec3(.766,.918,.958),.096+.15*width+.14*rim);
    c*=1.-.41*rim*rim;
    if(structure.z<.5){
      float q=length(glass.yz-vec2(structure.x,0.));
      if(glass.x<-2.94*sizes.z){
        c+=vec3(.374,.414,.45)*stripe(q,1.09,.023);
        c*=1.-.25*stripe(q,1.034,.046);
      }else if(glass.x>1.53*sizes.z){
        float hole=length(glass.yz-vec2(structure.x,0.)+ray.yz*.15);
        c+=vec3(.216,.267,.31)*stripe(hole,.416,.045);
        vec3 cork=mix(vec3(.341,.163,.065),vec3(1.1,.81,.55),fb(glass.yz*132.));
        c=mix(c,cork,closure*(1.-smoothstep(.28,.32,hole)));
      }
    }else if(structure.z<1.5&&glass.y>structure.x+structure.y*.975){
      c=mix(c,vec3(.41,.24,.13)+.29*fb(glass.xz*182.),closure);
    }
    // Thin, wavy reflected arcs over the contact point with the water.
    float r=fb(vec2(p.x+.26*p.z,h*.41));
    float y=h+.146*(r-.5);
    float flicker=.83+.17*sin(.96*uTime+3.68*p.x+p.z);
    c=mix(c,vec3(.108,.424,.446),.61*(1.-smoothstep(-.01,.57,y)));
    c+=vec3(.191,.446,.47)*stripe(y,.174,.054)*flicker;
    float glint=1.-smoothstep(.81,1.,abs(normal.x));
    c+=vec3(.114,.146,.145)*(stripe(y,.68,.147)+glint*stripe(y,6.08,.144));
    c+=vec3(.22,.272,.275)*stripe(y,5.83,.071)*(.41+.41*width)*glint;
    c+=vec3(.173,.176,.153)*stripe(y,6.44,.48)*glint;
    c+=vec3(.134,.132,.089)*stripe(p.x-1.74*normal.y,3.072,.17);
    c+=vec3(.102,.132,.16)*pow(rim,2.);
    // The outside plate is display-referred, while the camera in the
    // bottle runs through the HDR output and edge passes.
    vec3 linear=pow(clamp(c,vec3(.015),vec3(1.16)),vec3(2.2));
    linear*=.588+.97*linear*linear;
    gl_FragColor=vec4(linear,within);
  }`

export function insideGlass(scene:T.Scene,camera:T.PerspectiveCamera){
  const within={value:0}
  const samples=new Uint8Array(512)
  const tex=new T.DataTexture(samples,512,1,T.RedFormat)
  tex.magFilter=tex.minFilter=T.LinearFilter
  const sizes=new T.Vector4(),structure=new T.Vector3(),origin=new T.Vector3()
  const closure={value:0}
  function refit(){
    const f=form
    sizes.set(f.half-f.inset,f.depth-f.inset,f.length,f.scale)
    structure.set(f.horizontal?f.axis:f.base,f.height,f.horizontal?0:f.box?2:1)
    origin.copy(f.center)
    closure.value=Number(f.seal)
    for(let i=0;i<samples.length;i++){
      const u=(i+.5)/samples.length
      const r=f.radius(f.horizontal?(-3.22+6.38*u)*f.length:f.base+u*f.height)
      samples[i]=Math.max(1,Math.min(255,Math.round(85*(r-f.inset))))
    }
    tex.needsUpdate=true
  }
  refit()
  const mat=new T.ShaderMaterial({
    uniforms:{...shared,within,profileMap:{value:tex},sizes:{value:sizes},origin:{value:origin},structure:{value:structure},closure,world:{value:camera.matrixWorld},inverseP:{value:camera.projectionMatrixInverse}},
    depthWrite:false,depthTest:true,
    vertexShader:quadVertex.replace('vec4(position.xy,0.,1.)','vec4(position.xy,1.,1.)'),
    fragmentShader:base+windowShader+wall
  })
  const background=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  background.frustumCulled=false
  background.renderOrder=100
  background.name='Window through the inner bottle'
  scene.add(background)
  const show=(a:number)=>{
    within.value=smooth(.335,.593,a)
    background.visible=within.value>.0001
  }
  return {show,refit}
}
