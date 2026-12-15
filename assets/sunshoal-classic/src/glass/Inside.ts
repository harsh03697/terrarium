import * as T from 'three'
import { base,shared,quadVertex,smooth } from './common'
import { windowShader } from './Room'
import { breadth,span,heelPower,shoulderPower,axisHeight,miniatureScale } from '../scene/Basin'

// Reuse the window and landscape from the exterior. Looking out through
// curved glass also exposes the heel and the inside face of the stopper.
const wall=/* glsl */`
  varying vec2 st;
  uniform float within;
  const float radius=${breadth.toFixed(3)};
  const float halfWidth=${span.toFixed(3)};
  const float axis=${axisHeight.toFixed(3)};
  float endPower(float x){
    return x<0.?${heelPower.toFixed(2)}:${shoulderPower.toFixed(2)};
  }
  float wallSDF(vec3 pt){
    return pow(min(2.,abs(pt.x)/halfWidth),endPower(pt.x))+(dot(pt.yz,pt.yz)-axis*axis)/(radius*radius)-1.;
  }
  vec3 findGlass(vec3 ray){
    // March only across the eroded glass volume. Its section at y=0 is
    // exactly the contour traced by the wave mesh and its vertical skirt.
    vec3 o=cameraPosition-vec3(0.,axis,0.);
    // While approaching from outside, start at the closest point of
    // this sight line to the axis. This keeps the glint on the far bank.
    // At the screen corners a ray can still miss the vessel during entry.
    // Bring its nearest point smoothly inside before tracing the far wall.
    vec3 nearest=o+ray*max(0.,-dot(ray,o));
    float excess=max(0.,length(nearest/vec3(halfWidth,radius,radius))-.70);
    nearest/=1.+excess*excess/(.30+excess);
    o=mix(o,nearest,smoothstep(-.37,0.,wallSDF(o)));
    float lo=0.,hi=57.;
    for(int j=0;j<13;j++){
      float t=(lo+hi)*.5;
      if(wallSDF(o+t*ray)>0.)hi=t; else lo=t;
    }
    return o+ray*((hi+lo)*.5);
  }
  float stripe(float x,float mid,float w){return gauss(x-mid,w);}
  void main(){
    vec3 ray=normalize((world*vec4((inverseP*vec4(st*2.-1.,1.,1.)).xyz,0.)).xyz);
    vec3 p=findGlass(ray);
    float side=abs(p.x)/halfWidth;
    float taper=endPower(p.x);
    vec3 normal=normalize(vec3(sign(p.x)*taper*pow(side,taper-1.)/halfWidth,2.*p.yz/(radius*radius)));
    float rim=1.-sat(dot(ray,normal));
    float h=p.y+axis;
    float q=length(p.yz);
    vec3 glass=p*${miniatureScale.toFixed(4)}+vec3(-.76,1.54,0.);
    vec3 transmitted=normalize(ray+vec3(-.093*normal.x,.037*normal.y+.006*sin(3.*normal.y),0.));
    vec3 c=roomRay(glass,transmitted);
    float width=smoothstep(.63,1.02,side);
    vec3 castLight=vec3(.766,.918,.958);
    c=mix(c,castLight,.096+.21*width+.14*rim);
    c*=1.-.41*rim*rim;
    // The two ends are optically different. A broad ring of glass is
    // visible to the left and a recess leading to the cork to the right.
    if(p.x<0.){
      c=mix(c,vec3(.39,.593,.581),.27*width);
      c*=1.-.331*stripe(q,10.75,.43)-.13*stripe(q,9.95,.19);
      c+=vec3(.414,.455,.47)*(stripe(q,10.36,.173)+.41*stripe(q,9.82,.158));
    }else{
      c*=1.-.321*stripe(q,4.48,.55)-.232*stripe(q,3.386,.183);
      c+=vec3(.314,.329,.32)*(stripe(q,4.91,.194)+.572*stripe(q,3.25,.103));
      vec2 grain=p.yz+ray.yz*1.03;
      float pits=fb(grain*vec2(17.,9.25));
      float light=.915+.18*normal.y+.078*p.y;
      vec3 wood=mix(vec3(.393,.231,.109),vec3(1.06,.761,.491),pits);
      wood*=1.-.395*smoothstep(.6,.81,fb(grain*vec2(5.1,8.)));
      float edge=length(grain);
      wood*=light*(1.-.42*smoothstep(2.,2.74,edge));
      c=mix(c,wood,(1.-smoothstep(2.75,2.84,edge))*(1.-smoothstep(3.03,3.25,q)));
    }
    // Thin, wavy reflected arcs over the contact point with the water.
    float r=fb(vec2(p.x+.26*p.z,h*.41));
    float y=h+.146*(r-.5);
    float flicker=.83+.17*sin(.96*uTime+3.68*p.x+p.z);
    c=mix(c,vec3(.108,.424,.446),.61*(1.-smoothstep(-.01,.57,y)));
    c+=vec3(.191,.446,.47)*stripe(y,.174,.054)*flicker;
    float glint=1.-smoothstep(.81,1.,side);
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
  const mat=new T.ShaderMaterial({
    uniforms:{...shared,within,world:{value:camera.matrixWorld},inverseP:{value:camera.projectionMatrixInverse}},
    depthWrite:false,depthTest:true,
    vertexShader:quadVertex.replace('vec4(position.xy,0.,1.)','vec4(position.xy,1.,1.)'),
    fragmentShader:base+windowShader+wall
  })
  const background=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  background.frustumCulled=false
  background.renderOrder=100
  background.name='Window through the inner bottle'
  scene.add(background)
  return (a:number)=>{
    within.value=smooth(.335,.593,a)
    background.visible=within.value>.0001
  }
}
