import * as T from 'three'
import { makeBooks } from './Books'
import {base,quad,rand,shared,worldVertex} from './common'

// An analytic set. Intersect rays with the oak sill, front fascia, jamb and
// rear sash in world space, so each plane exhibits the correct parallax.
export const windowShader=/* glsl */ `
  uniform mat4 world,inverseP;
  float gauss(float x,float width){return exp(-sq(x/width));}
  float inBand(float x,float a,float b,float blur){
    return smoothstep(a-blur,a+blur,x)*(1.-smoothstep(b-blur,b+blur,x));
  }
  // Backlit folds of hills beyond the lake, softened by the focal distance.
  vec3 yard(vec2 p){
    float fog=gauss(p.y-2.71,1.72);
    vec3 c=mix(vec3(.985,.887,.757),vec3(.585,.76,.84),smoothstep(2.7,7.23,p.y));
    c+=vec3(.125,.1,.082)*fb(p*vec2(.46,1.82))*fog;
    float y=p.y;
    float farHill=4.662+.32*sin(.94*p.x-.69)+1.14*(fb(vec2(.34*p.x,1.74))-.5)+.129*p.x;
    c=mix(c,vec3(.531,.679,.786)+vec3(.24,.192,.139)*fog,1.-smoothstep(farHill-.1,farHill+.1,y));
    float ridge=2.936-.246*sin(.62*p.x+.77)+.78*(fb(vec2(.452*p.x,24.7))-.5);
    c=mix(c,vec3(.38,.622,.636)+.164*fog,1.-smoothstep(ridge-.065,ridge+.061,y));
    float trees=2.25-.21*cos(.89*p.x+.76)+.23*fb(vec2(2.71*p.x,1.1))+.097*n(vec2(16.2*p.x,.2));
    vec3 leaves=mix(vec3(.178,.318,.295),vec3(.509,.609,.348),.32+.52*fb(p*1.43));
    leaves+=vec3(.092,.134,.085)*smoothstep(1.61,2.56,y);
    c=mix(c,leaves,1.-smoothstep(trees-.081,trees+.079,y));
    vec3 lake=vec3(.576,.765,.797)+vec3(.18,.094,.025)*fb(p*vec2(.82,15.1));
    lake+=vec3(.24,.137,.062)*gauss(p.y-1.494,.272);
    c=mix(c,lake,1.-smoothstep(1.48,1.564,y));
    c=mix(c,vec3(.582,.641,.39),1.-smoothstep(.789,.964,y+.046*sin(p.x*2.)));
    float glow=gauss(p.x-3.03,3.52)*gauss(y-3.54,2.88);
    c+=vec3(.242,.166,.104)*glow;
    // A nearer canopy provides a shaded left edge opposite the sunlight.
    float leaf=fb(vec2(.98,.74)*p)*.75+.25*fb(1.96*p+.61);
    float canopy=(1.-smoothstep(-5.88,-1.99,p.x-3.18*(leaf-.535)+.112*p.y));
    c=mix(c,vec3(.093,.163,.123)+vec3(.366,.405,.121)*leaf,canopy*.94);
    for(int i=0;i<2;i++){
      vec2 q=p*(2.36+float(i)*.96)+float(i)*23.;
      vec4 r=rn(floor(q));
      float circle=1.-smoothstep(.11,.29,length(fract(q)-.5-(r.rg-.5)*.41));
      c+=vec3(1.,.87,.55)*circle*smoothstep(.69,.98,r.b)*(.129*canopy+.071*glow);
    }
    return mix(c,vec3(.755,.783,.832),.117);
  }
  vec3 sash(vec2 p,vec2 slope) {
    vec3 c=yard(p-slope*3.62);
    float post=.288;
    vec3 paint=vec3(.615,.522,.408);
    float side=min(abs(p.x+5.63),abs(p.x-post));
    float h=abs(p.y-6.22);
    float widths=min(side-.267,h-.119);
    float reveal=min(abs(p.x+.31*slope.x-post),abs(p.x+.31*slope.x+5.63));
    float bars=min(reveal-.244,abs(p.y+.31*slope.y-6.22)-.122);
    c=mix(c,paint*vec3(1.77,1.74,1.589),1.-smoothstep(-.06,.058,widths));
    c=mix(c,paint*(.99+.29*gauss(bars,.03)-.103*gauss(bars+.054,.026)),1.-smoothstep(-.027,.022,bars));
    c+=vec3(.237,.214,.168)*gauss(p.x-post-.243,.015);
    float edge=min(p.y-.75,6.43-abs(p.x));
    vec3 frame=mix(vec3(.464,.364,.275),vec3(1.09,.968,.769),smoothstep(-.45,-.077,edge));
    frame*=1.-.15*gauss(edge+.14,.059)-.18*gauss(edge+.066,.016);
    c=mix(c,frame,1.-smoothstep(-.035,.017,edge));
    c*=.41+.59*smoothstep(-.06,.16,p.y);
    float wall=smoothstep(6.39,6.53,abs(p.x));
    c=mix(c,vec3(.384,.353,.284)*(.61+.25*fb(p*.31)),wall);
    return c;
  }
  // Walls seen when the camera circles the sill. All coordinates below
  // are intersections in the room, shared with the view from the water.
  float boxMask(vec2 p,vec2 halfSize,float blur){
    vec2 e=abs(p)-halfSize;
    return 1.-smoothstep(-blur,blur,max(e.x,e.y));
  }
  vec3 landscape(vec2 p,vec3 wall){
    vec2 frame=vec2(2.36,1.60);
    float shadow=boxMask(p+vec2(.06,.16),frame+.08,.17);
    wall*=1.-.34*shadow;
    float mask=boxMask(p,frame,.047);
    if(mask<.002)return wall;
    float edge=min(frame.x-abs(p.x),frame.y-abs(p.y));
    vec3 wood=vec3(.235,.133,.083)+vec3(.336,.229,.113)*gauss(edge-.057,.057);
    vec3 mat=mix(wood,vec3(.889,.827,.686),smoothstep(.142,.194,edge));
    vec3 sky=mix(vec3(.956,.745,.483),vec3(.518,.68,.689),smoothstep(-.56,1.1,p.y));
    sky+=vec3(.29,.32,.216)*(1.-smoothstep(.193,.24,length(p-vec2(.87,.41))));
    float horizon=.061+.156*sin(p.x*2.32)+.112*p.x+.062*sin(6.93*p.x);
    vec3 art=mix(vec3(.324,.482,.51),sky,smoothstep(horizon-.044,horizon+.044,p.y));
    float hill=-.17-.24*p.x+.064*sin(4.51*p.x);
    art=mix(vec3(.241,.352,.282),art,smoothstep(hill-.041,hill+.041,p.y));
    art=mix(vec3(.38,.585,.579)+.15*gauss(p.x-.89,.28),art,smoothstep(-.421,-.362,p.y));
    art+=.09*fb(p*vec2(3.,29.));
    mat=mix(mat,art,smoothstep(.493,.566,edge));
    return mix(wall,mat,mask);
  }
  vec3 plaster(vec3 q,bool side){
    vec2 p=side?q.zy:q.xy;
    float grain=fb(p*vec2(.94,1.18));
    vec3 c=mix(vec3(.597,.609,.542),vec3(.794,.722,.578),.23+.57*grain);
    float corners=side?min(p.x+3.62,11.5-p.x):10.8-abs(p.x);
    c*=.72+.28*smoothstep(-.09,1.54,corners);
    c*=.9+.10*gauss(p.y-2.9,5.8);
    if(!side)c=landscape(p-vec2(2.96,4.04),c);
    if(side&&q.x<0.)c=landscape((p-vec2(4.83,3.78))*1.42,c);
    // Painted tongue-and-groove panelling and a narrow projecting rail.
    float panel=abs(fract(p.x/1.52)-.5);
    vec3 lower=vec3(.368,.438,.395)*(.82+.22*grain-.22*gauss(panel,.035)+.11*gauss(panel-.06,.047));
    c=mix(lower,c,smoothstep(-1.63,-1.52,p.y));
    c*=1.-.33*gauss(p.y+1.73,.104)-.29*gauss(p.y+5.81,.32);
    c+=vec3(.188,.161,.11)*gauss(p.y+1.51,.055);
    // Long, soft-edged projections of the window on the opposite walls.
    vec2 pane=vec2(q.x+.48*(q.z+3.62),q.y+.31*(q.z+3.62));
    float light=boxMask(pane-vec2(-.1,4.97),vec2(6.49,4.44),.30);
    light*=1.-.83*inBand(pane.x,.046,.581,.173);
    light*=1.-.68*inBand(pane.y,6.08,6.36,.154);
    light*=.91+.13*fb(pane*1.13);
    float glow=gauss(q.z+3.62,4.63);
    c*=vec3(.696,.706,.735)+vec3(.49,.415,.283)*light+.225*glow;
    return c+vec3(.132,.096,.065)*light;
  }
  vec3 roomRay(vec3 o,vec3 d){
    // Render inward-facing sides only. This keeps the sight line to the
    // bottle clear even when the orbit goes behind the window.
    float tx=(10.8-sign(d.x)*o.x)/max(.0001,abs(d.x));
    float tz=(d.z<0.?3.62+o.z:11.5-o.z)/max(.0001,abs(d.z));
    float ty=(d.y<0.?6.+o.y:12.-o.y)/max(.0001,abs(d.y));
    float t=min(tx,min(ty,tz));
    vec3 q=o+d*t;
    if(ty<t+.00001){
      if(d.y>0.)return vec3(.749,.724,.662)*(.81+.16*fb(q.xz*.22));
      float along=q.x+.53*q.z;
      float strip=abs(fract(q.x*1.36)-.5);
      float daylight=inBand(along,-5.22,5.62,.46)*inBand(q.z,5.4,11.6,.43);
      return vec3(.416,.253,.151)*(.65+.26*fb(q.xz*vec2(4.,.69))-.21*gauss(strip,.046)+.48*daylight);
    }
    if(tx<=tz||d.z>=0.)return plaster(q,tx<=tz);
    vec3 c=sash(q.xy,d.xy/min(-.001,d.z));
    // Sheer curtain at a fixed distance in front of the left jamb.
    vec3 silk=o+d*((-1.43-o.z)/min(d.z,-.001));
    float boundary=-3.774+.082*sin(silk.y*1.1)-.052*silk.y;
    float fold=silk.x+.077*sin(silk.y*.85+silk.x)+.023*sin(3.37*silk.x+silk.y*1.51);
    float pleats=.5+.21*sin(6.6*fold)+.12*sin(13.25*fold+.51)+.12*sin(3.27*fold-.96);
    float alpha=(1.-smoothstep(boundary-.066,boundary+.06,silk.x))*smoothstep(-.06,.09,silk.y);
    vec3 linen=mix(vec3(.152,.153,.106),vec3(.476,.466,.31),pleats);
    c=mix(c,linen+.073*rn(silk.xy*241.).r+.25*c,alpha*.923);
    return c+vec3(.097,.056,.022)*gauss(q.x-3.,3.32);
  }
`
export const setShader=windowShader+/* glsl */ `
  float grain(vec2 p) {
    p.y+=.036*n(p*vec2(.69,1.69))+.012*n(p*vec2(1.53,3.2));
    for(int k=0;k<3;k++){
      vec2 knot=p-vec2(float(k)*4.61-4.16,1.75-1.3*float(k));
      float radius=length(knot*vec2(.45,1.));
      p.y+=.085*(1.-smoothstep(.0,.71,radius))*sin(radius*8.1);
    }
    float line=fb(p*vec2(.64,12.3));
    float rings=sin(103.*p.y+line*13.64+fb(p*vec2(2.4,6.))*.61);
    float pores=rn(p*vec2(3.72,243.)).r;
    float stripe=rn(p*vec2(2.61,82.)).g;
    return line*.61+.047*rings+.17*stripe+.19*pores-.17*smoothstep(.82,1.,pores);
  }
  vec3 oak(vec2 p){
    float g=grain(p);
    float veneer=n(p*vec2(.52,2.51));
    vec3 wood=mix(vec3(.213,.092,.043),vec3(.872,.613,.36),sat(.106+g*.81+.13*veneer));
    wood*=.74+.41*rn(p*vec2(43.,99.)).r;
    // Diagonal sun from the right. Project the sash and the two feet onto the wood.
    float angle=p.x+.688*p.y;
    float light=inBand(angle,-4.8,4.95,.233);
    light*=1.-.85*inBand(angle,-1.627,-1.099,.136);
    light*=.94+.14*fb(p*1.78);
    float beam=gauss(angle+.15,4.53);
    vec2 sunRay=vec2(-.62,1.);
    if(footprint.w<.5){
      vec2 size=max(vec2(.2),footprint.xy);
      float distance=length(p/size);
      float shade=exp(-sq(length((p-1.14*sunRay)/size)*.93));
      vec3 woodLight=wood*(vec3(.536,.579,.637)+light*vec3(.863,.719,.496)*(1.-.59*shade));
      woodLight+=vec3(.245,.268,.209)*light*beam*(.38+.62*g)*(1.-shade);
      woodLight+=vec3(.6,.82,.72)*light*gauss(length((p-.82*sunRay)/size)-.96,.075);
      woodLight*=.27+.73*smoothstep(.76,1.26,distance);
      return woodLight;
    }
    p/=footprint.xy;
    float body=inBand(p.x,-3.43,1.59,.293);
    float close=gauss(p.y,.799)*body;
    vec2 projected=p-1.398*sunRay;
    vec2 mid=p-.81*sunRay;
    float dist=mid.x;
    float umbra=inBand(dist,-3.62,1.91,.369)*gauss(mid.y,1.15);
    float neck=inBand(projected.x,1.69,3.44,.286)*gauss(projected.y,.336);
    float shade=sat(.63*umbra+.49*neck);
    vec3 rgb=wood*(vec3(.536,.579,.637)+light*vec3(.863,.719,.496)*(1.-shade));
    rgb+=vec3(.245,.268,.209)*light*beam*(.38+.62*g)*(1.-shade);
    rgb*=1.-.47*close;
    // Focus light through the rounded glass, with a green reflection from the water.
    float warp=.062*sin(p.x*4.12)+.029*sin(p.x*8.7)+.045*g;
    float focus=gauss(projected.y+.058-warp,.111)*inBand(projected.x,-3.06,1.323,.42);
    float bounce=gauss(projected.y+.328+.058*g+.056*sin(projected.x*5.15),.095)*inBand(projected.x,-3.21,1.75,.45);
    bounce+=gauss(length((projected-vec2(3.146,.212))*vec2(.636,1.414))-.381,.114);
    rgb+=vec3(.832,1.,.964)*(.908*focus+.61*bounce)*(.139+g)*(.388+.612*light);
    rgb+=vec3(.023,.217,.245)*gauss(mid.y-.06,.458)*body;
    float foot=min(abs(p.x+2.276),abs(p.x-.947));
    float base=(1.-smoothstep(.278,.351,foot))*(1.-smoothstep(.97,1.07,abs(p.y)));
    vec2 footEnd=p-.46*sunRay;
    float projectedFoot=min(abs(footEnd.x+2.276),abs(footEnd.x-.947));
    float shadow=(1.-smoothstep(.26,.359,projectedFoot))*inBand(footEnd.y,-.981,1.02,.058);
    rgb*=1.-.71*max(base,.91*shadow);
    rgb*=1.-.52*gauss(foot,.47)*inBand(p.y,-1.,1.,.276);
    rgb*=1.-.69*inBand(p.x,-9.,-3.893,.252)*inBand(p.y,-2.5,.531,.271);
    return rgb;
  }
  void main(){
    vec3 o=cameraPosition;
    vec3 d=normalize((world*vec4((inverseP*vec4(st*2.-1.,1.,1.)).xyz,0.)).xyz);
    vec3 c;
    // Intersect the bounded sill rather than extending the wood through
    // the room. Its apron remains visible from both sides of the window.
    vec3 p=o-d*(o.y/min(-.0001,d.y));
    float endZ=d.z<0.?2.93:-3.62;
    vec3 face=o+d*((endZ-o.z)/(abs(d.z)<.0001?.0001:d.z));
    bool onSill=d.y<0.&&p.z>=-3.62&&p.z<=2.93&&abs(p.x)<10.8;
    bool apron=d.y<0.&&face.y<0.&&abs(face.x)<10.8&&(endZ-o.z)*d.z>0.;
    if(onSill){
      c=oak(p.xz);
      c+=vec3(.196,.136,.069)*smoothstep(2.84,2.91,p.z);
    }else if(apron){
      float y=-face.y;
      c=vec3(.402,.235,.135)*(.49+grain(face.xy));
      c*=1.+.479*gauss(y,.074)-.56*gauss(y-.14,.04)+.26*gauss(y-.25,.035);
      float inset=smoothstep(.77,.92,y);
      vec3 wall=vec3(.528,.432,.281)*(.69+.36*fb(face.xy))*(.81+.24*inset);
      wall*=1.-.27*inBand(abs(face.x),2.4,2.63,.062)*inset;
      c=mix(c,wall,smoothstep(.501,.535,y));
    }else{
      c=roomRay(o,d);
    }
    gl_FragColor=vec4(grade(c),1.);
  }`

export const rimHeight=1.54

export function lathe(profile:number[][],segments=192) {
  // LatheGeometry spins around Y. Rotate the long axis onto the sill.
  return new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),segments).rotateZ(-Math.PI/2)
}

export function makeRoom(cam:T.PerspectiveCamera){
  const scene=new T.Scene()
  const back=quad(setShader,{world:{value:cam.matrixWorld},inverseP:{value:cam.projectionMatrixInverse}})
  back.renderOrder=-4
  const books=makeBooks()
  scene.add(back,books)
  const cork=new T.Mesh(lathe([[2.57,.001],[2.611,.219],[2.633,.248],[3.17,.271],[3.24,.294],
      [3.647,.323],[3.681,.318],[3.696,.3],[3.696,.001]],100),
    new T.ShaderMaterial({
      uniforms:shared,vertexShader:worldVertex,side:T.DoubleSide,
      fragmentShader:base+/* glsl */ `
        varying vec3 W,N;
        void main(){
          vec3 norm=normalize(N);
          vec2 p=footprint.w>.5?(abs(norm.x)>.78?W.zy:vec2(W.x,atan(W.y-footprint.z,W.z)*.311)):(abs(norm.y)>.78?W.xz:vec2(W.y,atan(W.x,W.z)*.44));
          float grain=fb(p*vec2(62.,85.));
          float micro=rn(p*325.).g;
          float pits=smoothstep(.62,.741,fb(p*vec2(29.,81.))+.085*micro);
          float burls=smoothstep(.57,.771,fb(p*vec2(14.3,34.)));
          vec3 cork=mix(vec3(.294,.129,.059),vec3(.855,.654,.454),grain*.96+.28*micro);
          cork*=1.-.57*pits-.26*burls;
          cork+=.089*(hash(gl_FragCoord.xy)-.5);
          float light=sat(dot(norm,normalize(vec3(.49,.81,-.17)))+.24);
          cork*=vec3(.647,.601,.613)+vec3(.849,.815,.81)*light;
          cork*=.88+.12*smoothstep(3.085,3.27,W.x);
          gl_FragColor=vec4(grade(cork),1.);
        }`
    }))
  cork.scale.x=.888
  cork.position.set(.182,rimHeight,0)
  scene.add(cork)
  return {scene,cork,books}
}

export function motes(){
  const points=[]
  for(let i=0;i<203;i++)points.push(rand()*16-8,rand()*5.4,rand()*8-3)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const particles=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:shared,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:base+`varying float amp;
    void main(){
      vec3 p=position;
      p.x=mod(p.x+.041*uTime+8.,16.)-8.;
      p.y=mod(p.y-.026*uTime,6.)+.13*sin(uTime*.53+position.z);
      vec4 q=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*q;
      gl_PointSize=(2.+abs(p.z)*1.56)*(1.+.36*sin(p.x*91.));
      amp=uReveal*smoothstep(-1.,.4,p.y)*(.183+.159*sin(2.06*uTime+p.x*53.))*(1.-.15*abs(p.z));
    }`,
    fragmentShader:`varying float amp;
      void main(){float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(1.,.819,.526,amp*(1.-smoothstep(.0,.49,d)));}`
  }))
  return particles
}
