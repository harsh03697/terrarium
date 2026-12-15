import * as T from 'three'
import {base,shared,quad,worldVertex,v,smooth,mix,target,uTime,uReveal,throughGlass,portraitOffset} from './common'
import {lathe,makeRoom,rimHeight,motes} from './Room'
import {cradle} from './Stand'
import {miniatureScale as scale,axisHeight} from '../scene/Basin'

// The heel is thicker than the body. The last points turn in under the lip.
const silhouette=[
  [-3.255,.001],[-3.27,.41],[-3.343,.87],[-3.368,1.02],[-3.37,1.082],
  [-3.361,1.129],[-3.33,1.19],[-3.288,1.246],[-3.234,1.293],[-3.177,1.328],
  [-3.091,1.357],[-2.96,1.374],[-2.74,1.375],[-2.48,1.372],
  [-1.5,1.371],[-.85,1.367],[.23,1.37],[.96,1.369],[1.159,1.367],
  [1.253,1.354],[1.328,1.32],[1.402,1.264],[1.484,1.164],[1.62,.934],
  [1.775,.637],[1.856,.508],[1.928,.424],[2.006,.37],[2.098,.344],
  [2.209,.336],[2.38,.334],[2.66,.334],[2.703,.342],[2.729,.362],[2.756,.364],
  [2.773,.354],[2.79,.34],[2.871,.342],[2.896,.381],[2.92,.4],[2.962,.409],
  [3.09,.409],[3.134,.395],[3.155,.374],[3.16,.316],[3.15,.293],[3.12,.282],[2.98,.277]
]

const glass=/* glsl */ `
  varying vec3 W,N;
  uniform sampler2D roomImage,lagoonImage;
  uniform vec2 resolution;
  uniform float optical, viewAspect, magnification;
  float band(float x,float c,float width){return exp(-sq((x-c)/width));}
  vec3 reflectedRoom(vec3 origin,vec3 ray){
    // Reflect the window, muntins, pale curtains and dark interior in the glass.
    vec3 c=vec3(.131,.109,.086)+.12*max(0.,ray.y);
    if(ray.z<-.01){
      vec2 p=origin.xy-ray.xy*(origin.z+3.62)/ray.z;
      float v=abs(p.x-.288),h=abs(p.y-6.22);
      float sx=smoothstep(.07,.25,min(v,abs(p.x+5.8)));
      float sy=smoothstep(.064,.25,h);
      float w=(1.-smoothstep(6.36,6.73,abs(p.x)))*smoothstep(.3,.66,p.y)*(1.-smoothstep(7.74,8.2,p.y));
      c+=vec3(.927,1.035,1.169)*w*(.16+.84*sx*sy);
      c+=vec3(.374,.352,.345)*w*band(p.x,-3.,2.15)*band(p.y,3.74,2.9);
    }
    float skylight=smoothstep(.77,.83,ray.y)*(1.-smoothstep(.91,.953,ray.y));
    c+=skylight*vec3(.521,.583,.643)*(.31+.69*band(origin.x,-.6,1.95));
    c+=vec3(.65,.55,.43)*band(ray.y,-.76,.048);
    c+=vec3(.56,.61,.66)*band(ray.y,.316,.02)*smoothstep(.1,.89,ray.z);
    c+=vec3(.141,.207,.265)*smoothstep(.21,1.,-ray.y);
    return c;
  }
  void main(){
    vec2 uv=gl_FragCoord.xy/resolution;
    float x=W.x;
    vec2 loc=vec2(x+.76,W.y-1.54);
    vec3 I=normalize(W-cameraPosition);
    vec3 m=normalize(N);
    if(dot(m,I)>0.)m=-m;
    float f=1.-sat(dot(m,-I));
    vec2 art=rn(W.xy*vec2(3.7,2.1)+W.z*.47).rg-.5;
    vec2 grain=rn(W.xy*vec2(80.,152.)).gb-.5;
    m.xy+=optical*(art*.007+grain*.0012);
    m=normalize(m);
    vec3 R=reflect(I,m);
    float edge=smoothstep(.39,.93,f);
    float shoulder=smoothstep(1.22,1.99,x);
    float heel=1.-smoothstep(-3.34,-3.,x);
    float lip=smoothstep(2.71,2.84,x);
    float neck=smoothstep(1.77,2.22,x);
    float weld=band(x,2.751,.022)+band(x,2.953,.029)+band(x,3.096,.026);
    float glassDepth=.018+.057*f+.103*heel+.056*lip+.041*weld;
    float rim=smoothstep(.482,.638,f);
    vec2 slope=(mat3(viewMatrix)*m).xy*vec2(1./viewAspect,1.);
    vec2 offset=-slope*glassDepth;
    offset.y+=.027*m.y*neck;
    offset.x*=1.-.947*neck;
    offset.x+=.0017*neck*m.y*m.y;
    // The stopper is seen straight through the base on the long axis.
    offset*=1.-.94*smoothstep(.49,.94,abs(I.x));
    vec2 transmitted=uv+offset;
    vec3 behind=texture2D(roomImage,transmitted).rgb;
    behind.r=texture2D(roomImage,transmitted+.023*offset).r;
    behind.b=texture2D(roomImage,transmitted-.021*offset).b;
    vec3 reflection=reflectedRoom(W,R);
    vec3 plain=mix(behind,texture2D(roomImage,uv).rgb,lip*.16);
    // The lagoon pass uses this same view and projection, with a tighter
    // crop for distant detail. Refract only in screen space so an orbit
    // can never slide the water independently along the bottle's long axis.
    vec2 warp=optical*(.00089*art+.00019*grain-.008*slope*(.25+f));
    vec2 coord=.5+(uv-.5+warp)*magnification;
    vec4 lagoon=texture2D(lagoonImage,coord);
    vec2 border=abs(coord-.5);
    float coverage=1.-smoothstep(.497,.5,max(border.x,border.y));
    coverage*=1.-optical*max(.44*rim,smoothstep(2.22,2.78,x));
    plain=mix(plain,vec3(.695,.792,.898),.154);
    float deep=smoothstep(.45,1.06,-loc.y)*optical;
    vec3 sea=mix(lagoon.rgb,lagoon.rgb*vec3(.917,.934,.957)+vec3(.018,.038,.055),optical);
    sea+=vec3(.037,.085,.113)*deep;
    vec3 body=mix(plain,sea,coverage*sat(lagoon.a)*(1.-.062*deep));
    float wall=max(max(shoulder,heel),smoothstep(.13,.58,f));
    vec3 color=body*mix(vec3(1.),vec3(.884,.937,.976),optical*(.09+wall*.89));
    color*=1.-optical*(.29*band(f,.661,.081)+.337*band(f,.89,.057));
    float fresnel=.032+.496*pow(f,3.78);
    color=mix(color,reflection,optical*sat(fresnel+.047*wall+.061*lip));
    color*=1.-optical*(.313*band(f,.822,.047)+.208*band(f,.612,.048));
    // Twin interfaces, gathered base and rolled lip of hand-blown glass.
    vec3 gleam=vec3(1.,.991,.972);
    color+=gleam*optical*(.204*band(f,.726,.036)+.096*band(f,.512,.049)+.279*band(f,.938,.072));
    color+=optical*vec3(.97,.995,1.)*(.126*band(R.y,.823,.178)*smoothstep(-.79,-.14,R.z)
       +.05*band(R.y,.802,.05)*smoothstep(-.32,.4,R.z)*(.26+.74*band(x,-1.82,1.31)));
    color+=optical*gleam*(.43*band(x,-3.125,.014)+.49*band(x,2.739,.009)
       +.44*band(x,3.004,.015))*sat(.4+R.y);
    color*=1.-.27*optical*band(x,-3.203,.046);
    color+=optical*gleam*4.*pow(max(0.,dot(R,normalize(vec3(-.81,.35,-.5)))),233.);
    color+=optical*gleam*1.9*pow(max(0.,dot(R,normalize(vec3(.235,.434,-.87)))),816.);
    color+=optical*gleam*3.*pow(max(0.,dot(R,normalize(vec3(-.236,.534,-.81)))),1614.);
    float stripe=smoothstep(.49,.83,m.y)*band(f,.414,.158);
    color+=optical*stripe*vec3(.176,.194,.217)*(.38+.72*band(x,.41,1.187));
    color*=1.-optical*.24*band(f,.694,.062);
    color+=optical*weld*(vec3(.31,.359,.43)*(.51+.52*m.y)-.23*color);
    color+=optical*(.116*band(m.y,.575,.062)+.176*band(m.y,-.75,.042))*neck;
    color+=optical*band(x,2.716,.007)*(.31+.28*m.y);
    color*=1.-optical*.284*band(x,2.777,.015);
    color=mix(color,plain,.088*edge*optical);
    color*=1.-optical*.23*(1.-neck)*smoothstep(.98,1.31,-loc.y);
    color+=optical*vec3(.036,.065,.086)*band(x,-3.238,.026);
    color+=optical*vec3(.172,.182,.199)*band(x,-3.285,.019)*sat(.41+R.y);
    color+=optical*vec3(.124,.126,.139)*band(x,-2.84,.251)*band(R.y,.246,.056);
    // Warm highlights on the shoulder and a soft reflection under the heel.
    color+=optical*vec3(1.,.915,.736)*band(x,1.42,.183)*band(m.y,.657,.146)*.52;
    color+=optical*vec3(.158,.194,.221)*band(loc.y,-1.15,.119)*(1.-neck);
    color+=optical*vec3(.128,.146,.152)*band(m.y,.714,.107)*band(x,-1.617,1.9);
    color+=optical*.076*vec3(.63,.713,.979)*smoothstep(.1,1.35,loc.y);
    color=mix(color,plain,optical*(.21*neck+.157*wall));
    gl_FragColor=vec4(color,1.);
  }`

export function makeBottle(){
  const cam=new T.PerspectiveCamera(23,1,.025,110)
  const {scene:room,cork,books}=makeRoom(cam)
  const roomFrame=target(),combined=target()
  const stage=new T.Scene()
  const under=quad('uniform sampler2D plate;void main(){gl_FragColor=texture2D(plate,st);}',
    {plate:{value:roomFrame.texture}})
  under.renderOrder=-2
  stage.add(under)
  const uniforms={...shared,roomImage:{value:roomFrame.texture},lagoonImage:{value:null as T.Texture|null},
    resolution:{value:new T.Vector2()},optical:{value:0},viewAspect:{value:1},
    magnification:{value:1},inside:{value:0}}
  const shell=new T.Mesh(lathe(silhouette,256),new T.ShaderMaterial({
    uniforms,vertexShader:worldVertex,fragmentShader:base+glass,side:T.DoubleSide
  }))
  shell.position.y=rimHeight
  // The same stationary props appear in transmission and in front of the
  // glass. The depth buffer resolves them when circling past the books.
  stage.add(shell,cradle(),cork.clone(),books.clone(),motes())

  const finish=quad(/* glsl */ `
    uniform sampler2D image,lagoonImage;
    uniform float inside;
    uniform vec2 resolution;
    uniform float optical;
    void main(){
      vec2 px=.75/resolution;
      vec3 rgb=texture2D(image,st).rgb;
      vec3 blurred=.25*(texture2D(image,st+px).rgb+texture2D(image,st-px).rgb+
        texture2D(image,st+vec2(px.x,-px.y)).rgb+texture2D(image,st-vec2(px.x,-px.y)).rgb);
      vec3 c=mix(rgb,blurred,.42)*(1.034-.5*dot(st-.5,st-.5));
      vec2 rays=vec2((st.x-.92)*resolution.x/resolution.y,st.y-.85);
      c+=vec3(.12,.089,.047)*exp(-3.11*dot(rays,rays));
      c+=vec3(.019,.024,.034);
      c=min(c,vec3(.712))+.288*(1.-exp(-max(vec3(0.),c-.712)/.288));
      c=c*1.056-.032+.016*(hash(gl_FragCoord.xy)-.5);
      gl_FragColor=vec4(mix(mix(rgb,c,optical),texture2D(lagoonImage,st).rgb,inside),1.);
    }`,{image:{value:combined.texture},resolution:uniforms.resolution,optical:uniforms.optical,
        lagoonImage:uniforms.lagoonImage,inside:uniforms.inside})
  let cached=false
  const savedPose=new T.Matrix4()
  let savedFov=0
  const center=v(-.76,rimHeight,0)
  const waterLevel=center.clone().add(v(0,-axisHeight*scale,0))
  const aim=v(),sight=v()
  const exteriorFov=23
  function resize(w:number,h:number){
    cached=false
    roomFrame.setSize(w,h)
    combined.setSize(w,h)
    uniforms.resolution.value.set(w,h)
    cam.aspect=uniforms.viewAspect.value=w/h
    cam.updateProjectionMatrix()
  }
  // The room, glass and miniature share one fixed frame. Only the eye
  // orbits, with a fixed scale and translation into lagoon coordinates.
  function place(eye:T.PerspectiveCamera,orbit:T.PerspectiveCamera,focus:T.Vector3,
                 yaw:number,polar:number,a:number,entry:number){
    const radius=orbit.position.distanceTo(focus)
    if(a===1){
      // Once inside, the orbit controls own the view. No glass transform
      // or additional scene passes are needed.
      eye.position.setFromSphericalCoords(radius,polar,yaw).add(focus)
      eye.fov=orbit.fov
      eye.aspect=orbit.aspect
      return radius
    }
    const follow=smooth(0,.59,a)
    const rise=smooth(.322,.943,a)
    const far=Math.max(6.28,mix(8.36,9.72,smooth(.5,1.25,cam.aspect))/cam.aspect)/.407
    const exteriorHeight=far*2*Math.tan(exteriorFov*Math.PI/360)
    const interiorHeight=radius*2*Math.tan(orbit.fov*Math.PI/360)*scale
    // A portrait screen starts farther away and sees more sill above and
    // below the bottle. Cover that extra distance before fading the glass.
    const narrow=portraitOffset(a,cam.aspect)
    const height=exteriorHeight*Math.pow(interiorHeight/exteriorHeight,a+.155*narrow)
    cam.fov=mix(exteriorFov,orbit.fov,smooth(.30,.88,a))
    cam.updateProjectionMatrix()
    const distance=.5*height/Math.tan(cam.fov*Math.PI/360)
    const theta=yaw+.073*(1-follow)
    const lift=.049+(.685-polar)*(polar>.685?.051:.34)
    // When entering from the neck, rise over the opaque end of the cork.
    const neck=smooth(.79,.99,Math.sin(theta))
    const books=smooth(.62,.995,-Math.sin(theta))*(1-smooth(.33,.66,a))
    const clearance=neck*smooth(.205,.43,a)*(1-smooth(.43,.81,a))
    const elevation=mix(Math.atan(lift),Math.PI*.5-polar,rise)
      +clearance*Math.max(0,.249-Math.atan(lift))+books*.098
    aim.set(mix(-.026,-.355,smooth(.56,1.24,cam.aspect)),rimHeight+Math.min(.451,far*.0215),0)
    sight.copy(focus).multiplyScalar(scale).add(waterLevel)
    aim.lerp(sight,follow)
    cam.position.setFromSphericalCoords(distance,Math.PI*.5-elevation,theta).add(aim)
    cam.lookAt(aim)
    cam.updateMatrixWorld()

    // Convert the very same optical axis into the miniature's coordinates.
    focus.copy(aim).sub(waterLevel).divideScalar(scale)
    // Supersample the small diorama at long distances. Leave room for both
    // ends, even when the closer one comes right towards the viewer.
    const crop=Math.max(1,Math.min(2.55,height/(3.95+6.6*elevation),height*cam.aspect/8.1))
    const magnification=uniforms.magnification.value=mix(crop,1,smooth(.24,.335,a))
    uniforms.optical.value=1-smooth(.34,.605,entry)
    uniforms.inside.value=smooth(.45,throughGlass,entry)
    eye.position.copy(cam.position).sub(waterLevel).divideScalar(scale)
    eye.aspect=cam.aspect
    eye.fov=Math.atan(Math.tan(cam.fov*Math.PI/360)/magnification)*360/Math.PI
    return distance/scale
  }

  function render(renderer:T.WebGLRenderer,live:T.Texture,time:number){
    uniforms.lagoonImage.value=live
    uTime.value=time
    uReveal.value=uniforms.optical.value
    // Reuse the refraction plate when the camera is stationary.
    const poseKey=cam.matrixWorldInverse
    if(!cached||savedFov!==cam.fov||savedPose.elements.some((v,i)=>Math.abs(v-poseKey.elements[i])>1e-6)){
      savedFov=cam.fov
      renderer.setRenderTarget(roomFrame)
      renderer.render(room,cam)
      savedPose.copy(poseKey)
      cached=true
    }
    renderer.setRenderTarget(combined)
    renderer.render(stage,cam)
    renderer.setRenderTarget(null)
    renderer.render(finish,cam)
  }
  return {place,render,resize}
}
