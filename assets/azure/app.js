import {harbor} from './harbor.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const $=s=>document.querySelector(s), V=(...a)=>new T.Vector3(...a),pi=Math.PI,tau=pi*2,S=Math.sin,C=Math.cos,clamp=T.MathUtils.clamp
const r=new T.WebGLRenderer({alpha:true,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1,.012,100)
document.body.prepend(r.domElement)
r.setPixelRatio(Math.min(devicePixelRatio,2))
scene.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture
scene.environmentIntensity=.46
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
let key=new T.DirectionalLight(0xfff3dd,1.88);key.position.set(-4,8,5);key.castShadow=true;Object.assign(key.shadow.camera,{left:-5,right:5,top:6,bottom:-4});key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.0025;key.shadow.bias=-.00015
let back=new T.DirectionalLight(0xc5e6ff,2);back.position.set(4,4,-4);scene.add(key,back,new T.HemisphereLight(0xfffaff,0xffd2a0,.4))
function group(parent=scene,...p){let g=new T.Group;parent.add(g);if(p.length)g.position.set(...p);return g}
let seed=85;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
function grain(fabric=false){
let a=document.createElement('canvas');a.width=a.height=512;let ctx=a.getContext('2d'),d=ctx.createImageData(512,512)
for(let j=0;j<512;j++)for(let i=0;i<512;i++){
let u=i/512*tau,v=j/512*tau,b=v*20+2*S(u+v)+.8*S(3*u+2*v)+.3*S(7*u+4*v),n=fabric?222+9*S(130*u)+10*S(130*v)+28*(rand()-.5):198+19*S(b)+17*S(4*b)+14*S(8*b+S(8*v))+12*S(4*v)+35*(rand()-.5)
d.data.set([n,n,n,255],4*(j*512+i))}
ctx.putImageData(d,0,0);let t=new T.CanvasTexture(a);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
const wood=grain(),linen=grain(true)
const mat=(color,metalness=0,roughness=.59,map=null)=>new T.MeshStandardMaterial({color,metalness,roughness,map,side:T.DoubleSide})
const walnut=mat(0x9f562b,0,.38,wood),oak=mat(0xc1874d,0,.58,wood),dark=mat(0x522a1b,0,.5,wood),pitch=mat(0x24212a),navy=mat(0x183345),gold=mat(0xe7a857,.73,.29),cord=mat(0x453530),hemp=mat(0xc19863,0,.9,linen),flax=mat(0xe1c28f,0,.87,linen),paper=mat(0xf3d79f),blue=mat(0x235775)
const outer=group(),ship=group()
function mesh(g,geo,m,x=0,y=0,z=0){let o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);o.castShadow=o.receiveShadow=true;return o}
const box=(g,m,x,y,z,a,b,c)=>mesh(g,new T.BoxGeometry(a,b,c),m,x,y,z)
const ball=(g,m,x,y,z,s)=>mesh(g,new T.SphereGeometry(s,12,8),m,x,y,z)
function rod(g,m,a,b,w,v=w,n=8){let A=V(...a),B=V(...b),o=mesh(g,new T.CylinderGeometry(v,w,A.distanceTo(B),n),m,...A.clone().lerp(B,.5).toArray());o.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());return o}
function curve(g,m,pts,w,n=pts.length*2,k=5){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),n,w,k,false),m)}
const lathe=(g,m,pts,x=0,y=0,z=0,n=128)=>mesh(g,new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n),m,x,y,z)
function ring(g,m,R,y,w){let o=mesh(g,new T.TorusGeometry(R,w,10,124),m,0,y);o.rotation.x=pi/2;return o}
function batch(g){
let sets=new Map
for(let o of [...g.children])if(o.isMesh&&!o.keep){let a=sets.get(o.material)||[];o.updateMatrix();a.push(o.geometry.applyMatrix4(o.matrix));sets.set(o.material,a);g.remove(o)}
for(let [m,a] of sets){let o=mesh(g,mergeGeometries(a),m);if(m===cord)o.castShadow=false;for(let b of a)b.dispose()}}
const plinth=lathe(outer,walnut,[[0,0],[2.61,0],[2.67,.045],[2.66,.12],[2.6,.18],[2.58,.19],[2.55,.29],[2.39,.46],[2.32,.5],[2.29,.53],[0,.53]])
ring(outer,dark,2.603,.175,.026);ring(outer,gold,2.58,.21,.014);ring(outer,gold,2.29,.52,.023)
function braid(R,y,w,N){
for(let j=0;j<3;j++){
let pts=[]
for(let i=0;i<=N*10;i++){let a=tau*i/(N*10),b=a*N+tau*j/3,d=R+w*.56*C(b);pts.push([d*S(a),y+w*.56*S(b),d*C(a)])}
curve(outer,[flax,hemp,flax][j],pts,w*.58,N*12,9)
for(let k=0;k<6;k++){let thin=pts.map(([x,h,z],i)=>{let a=tau*i/(N*10),b=2*N*a+k*1.047;return [x+w*.57*C(b)*S(a),h+w*.57*S(b),z+w*.57*C(b)*C(a)]});curve(outer,k%2?hemp:flax,thin,.042*w,N*12,3)}
}}
braid(2.04,.724,.186,29)
for(let i=0;i<280;i++){let a=rand()*tau,y=.62+rand()*.21,R=2.2;curve(outer,flax,[[R*S(a),y,R*C(a)],[(R+.06)*S(a),y+.025,(R+.06)*C(a)],[(R+.094*rand())*S(a+.032),y+.11*rand(),(R+.094*rand())*C(a+.032)]],.002,5,3)}
lathe(outer,dark,[[0,6.04],[.323,6.04],[.374,7.07],[.35,7.115],[0,7.115]])
for(let i=0;i<15;i++)ring(outer,i%4?hemp:flax,.464+.009*S(i*2),6.13+.047*i,.029)
braid(.465,6.8,.042,32)
lathe(outer,navy,[[0,6.89],[.48,6.89],[.51,6.94],[.49,7.03],[.4,7.1],[0,7.115]])
ring(outer,gold,.498,6.98,.013)
for(let i=0;i<3;i++){let pts=[];for(let k=0;k<=90;k++){let t=k/90,a=t*85+i*tau/3;pts.push([-.4-2.16*t+.02*C(a),6.25-3.29*t+.045*S(a)*t,-.15-.38*S(t*pi)+.02*S(a)])}curve(outer,i?hemp:dark,pts,.023,144)}
const shadow=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){float d=length(v-.5)*12.;gl_FragColor=vec4(.18,.103,.055,.39*exp(-pow(max(0.,d-2.47)*2.9,2.))+.2*exp(-d*d*.14));}'})
let pad=mesh(scene,new T.PlaneGeometry(12,12),shadow);pad.rotation.x=-pi/2;pad.castShadow=false
const gl=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{opacity:{value:1}},vertexShader:`varying vec3 P,N;void main(){N=normalize(normalMatrix*normal);P=(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(P,1.);}`,fragmentShader:`
varying vec3 P,N;uniform float opacity;
float band(float x,float c,float w,float b){return 1.-smoothstep(w,w+b,abs(x-c));}
void main(){vec3 n=normalize(N),v=normalize(-P);float f=1.-abs(dot(n,v));vec3 q=reflect(-v,n);
float a=atan(q.x,q.z)+.08*q.y;
float light=(band(a,-1.62,.095,.035)+.58*band(a,-1.85,.016,.02)+.8*band(a,2.17,.067,.025)+.85*band(a,1.95,.018,.014))*band(q.y,.36,.31,.28);
light+=.29*band(q.y,.79,.035,.1)*band(q.x,-.2,.3,.3);
float rim=pow(f,2.4);float edge=band(f,.87,.03,.09)+band(f,.66,.008,.024)*.55;
vec3 col=mix(vec3(.63,.79,.87),vec3(.09,.18,.21),smoothstep(.19,.63,f));col=mix(col,vec3(.99,1.,1.),min(1.,light*2.+edge));
float alpha=.032+.77*rim+.48*edge+.86*light;
gl_FragColor=vec4(col,min(.97,alpha)*opacity*(gl_FrontFacing?1.:.53));}`})
const profile=[[.001,.54],[1.41,.54],[1.73,.58],[1.94,.73],[2.15,1.03],[2.32,1.48],[2.39,1.99],[2.35,2.52],[2.22,3.04],[1.96,3.64],[1.6,4.17],[1.13,4.7],[.76,5.17],[.53,5.63],[.443,6.01],[.44,6.79],[.5,6.85],[.49,6.94],[.36,6.94]]
let shape=new T.CatmullRomCurve3(profile.map(([x,y])=>V(x,y,0))).getPoints(176).map(p=>[p.x,p.y])
let shell=lathe(scene,gl,shape);shell.castShadow=false;shell.renderOrder=4
let liner=lathe(scene,gl,shape.map(([x,y])=>[Math.max(.001,x-.055),y+.085*clamp(1.8-y,0,1)]));liner.castShadow=false;liner.renderOrder=3
batch(outer)
harbor(scene)


// A solid keel with individually curved strakes
lathe(ship,walnut,[[0,.65],[.68,.65],[.72,.69],[.66,.75],[.4,.77],[.19,.88],[.12,1.02],[0,1.02]],0,0,0,60).scale.z=.52
for(let x of [-.73,.63])rod(ship,gold,[x,.7,0],[x,1.18,0],.042,.065,16)
const L=1.51
function hull(u,t,side=1){let x=u*(1.05+.47*t)+.07*u*u*t,y=.979+.55*t+(.13*u*u-.04*u)*(.3+.7*t),z=.404*Math.pow(Math.max(.001,1-Math.pow(Math.abs(u),2.7)),.58)*(.27+.73*Math.pow(S(t*pi*.61),.68))*(1-.17*u)
if(u<-.7)z=Math.max(z,(-.7-u)*.69*t)
return [x,y,z*side]}
function sheet(g,m,U,W,fn){
let geo=new T.PlaneGeometry(1,1,U,W),p=geo.attributes.position
for(let j=0;j<=W;j++)for(let i=0;i<=U;i++)p.setXYZ(j*(U+1)+i,...fn(i/U,j/W))
geo.computeVertexNormals();return mesh(g,geo,m)}
const strakes=[0x8c4828,0x743b21,0x98512f,0x7a4229,0x975b34].map(c=>mat(c,0,.48,wood))
const port=mat(0x93bacc,.4,.23)
for(let s of [-1,1]){
for(let j=0;j<14;j++){
sheet(ship,j===10||j===13?navy:strakes[j%5],56,3,(u,v)=>hull(2*u-1,(j+v)/14,s))
curve(ship,[9,11,14].includes(j)?gold:dark,Array.from({length:41},(_,i)=>hull(i/20-1,j/14,s)),[9,11,13].includes(j)?.009:.003,58)
}
for(let j=0;j<15;j++){
let u=-.86+j*.12,[x,y,z]=hull(u,.819,s)
let rim=mesh(ship,new T.TorusGeometry(.023,.005,6,14),gold,x,y,z+s*.006);rim.rotation.y=s*u*.4
ball(ship,pitch,x,y,z,.022).scale.z=.48
}
for(let j=0;j<=24;j++){
let u=j/12-1,[x,y,z]=hull(u,1,s)
rod(ship,j%3?dark:gold,[x,y,z],[x,y+.089,z],.009)
if(j%3===0)ball(ship,gold,x,y+.09,z,.014)
}
for(let h of [0,.05,.094])curve(ship,h===.05?gold:dark,Array.from({length:41},(_,i)=>{let [x,y,z]=hull(i/20-1,1,s);return[x,y+h,z]}),h===.05?.004:.013,68)
}
sheet(ship,oak,60,16,(u,v)=>hull(u*2-1,1,v*2-1))
for(let i=-8;i<9;i++)curve(ship,dark,Array.from({length:41},(_,j)=>{let [x,y,z]=hull(j/20-1,1,i/9);return[x,y+.002,z]}),.0018,60)
for(let end of [-1,1])sheet(ship,dark,8,18,(u,v)=>hull(end,v,2*u-1))
sheet(ship,dark,40,2,(u,v)=>hull(2*u-1,0,v*2-1))
box(ship,navy,-1.29,1.724,0,.39,.18,.48)
box(ship,oak,-1.285,1.83,0,.45,.036,.53)
for(let s of [-1,1])for(let j=0;j<4;j++){
box(ship,gold,-1.437+j*.095,1.737,s*.242,.08,.098,.014)
box(ship,port,-1.437+j*.095,1.737,s*.251,.06,.075,.009)
}
for(let j=-2;j<=2;j++){box(ship,gold,-1.49,1.735,j*.089,.024,.114,.079);box(ship,port,-1.504,1.735,j*.089,.01,.091,.06)}
for(let i=0;i<5;i++)box(ship,oak,-1.065+i*.043,1.81-i*.045,-.14,.056,.02,.12)
const wheel=group(ship,-1.208,2.061,.134)
box(ship,walnut,-1.155,1.966,.134,.061,.29,.064)
rod(ship,gold,[-1.115,2.061,.134],[-1.252,2.061,.134],.027)
for(let a=0;a<tau-.1;a+=tau/10){rod(wheel,oak,[0,0,0],[0,.153*S(a),.153*C(a)],.007);ball(wheel,gold,0,.149*S(a),.149*C(a),.012)}
for(let R of [.105,.112,.03])mesh(wheel,new T.TorusGeometry(R,.008,8,48),R===.105?walnut:gold).rotation.y=pi/2
const hatch=group(ship,.443,1.604,-.11)
box(ship,dark,.443,1.555,.04,.364,.081,.315)
box(ship,pitch,.443,1.598,.04,.341,.01,.287)
for(let i=0;i<114;i++){let x=.314+.256*rand(),z=-.074+.217*rand(),y=1.605+rand()*.014;rod(ship,i%7?gold:navy,[x,y,z],[x,y+.004,z],.018,.018,12)}
for(let x of [.274,.612])box(ship,walnut,x,1.604,.04,.015,.037,.312)
for(let z of [-.109,.189])box(ship,walnut,.443,1.604,z,.35,.037,.016)
for(let x of [.29,.593])rod(ship,gold,[x-.022,1.608,-.11],[x+.022,1.608,-.11],.013)
for(let i=-3;i<=3;i++)box(hatch,oak,.05*i,.023,.15,.048,.027,.30)
for(let i of [-1,1])box(hatch,navy,i*.109,.04,.15,.028,.012,.308)
ball(hatch,gold,0,.055,.248,.023)
const bell=group(ship,-.54,1.835,.243)
for(let x of [-.626,-.454])rod(ship,oak,[x,1.56,.243],[x,1.87,.243],.013)
box(ship,dark,-.54,1.859,.243,.23,.03,.04)
lathe(bell,gold,[[.001,0],[.026,-.012],[.038,-.077],[.064,-.105],[.062,-.113],[.052,-.115],[.018,-.046],[0,-.045]],0,0,0,36)
rod(bell,cord,[0,-.032,0],[0,-.183,0],.004);ball(bell,gold,0,-.123,0,.014)
for(let x of [-.84,.83])for(let z of [-.21,.21]){
lathe(ship,walnut,[[0,0],[.061,0],[.074,.088],[.062,.165],[0,.165]],x,1.57,z,18)
for(let y of [.02,.08,.142])rod(ship,navy,[x,1.563+y,z],[x,1.577+y,z],.078,.078,20)}
rod(ship,oak,[1.18,1.617,0],[2.105,1.99,0],.036,.011)
for(let i=0;i<7;i++){let x=1.45+i*.082;rod(ship,gold,[x,1.617+(x-1.18)*.403,0],[x+.023,1.627+(x-1.18)*.403,0],.033-i*.002)}
const sails=[], flags=[]
const cloth=[0x568eae,0x78adc8,0x9ecade,0x589bbf].map(c=>mat(c,0,.85,linen))
const seam=mat(0x507587),edge=mat(0xd3dad0)
function sail(x,y,h,w,a,index){
let g=group(ship,x,y,0);g.rotation.y=a
// Concave foot and rolled leech, stitched at each cloth panel
function pt(u,t){let q=2*u-1;return [w*(q*(.49-.105*t)+.12*S(pi*t)+.034*S(t*2*pi)),t*h+.086*h*(1-q*q)*(1-t)-.039*h*(1-q*q)*t,w*(.252*S(pi*t)*(.9-.35*q*q)+.03*(1-q*q)+.009*S(8*pi*u)*S(pi*t))]}
sheet(g,cloth[index],32,22,pt)
for(let i=0;i<=8;i++)curve(g,i===0||i===8?edge:seam,Array.from({length:13},(_,j)=>pt(i/8,j/12)),i%8?.0015:.004,22,4)
for(let t of [0,.68,1])curve(g,t===.68?seam:edge,Array.from({length:17},(_,i)=>pt(i/16,t)),.0032,22)
for(let j=1;j<10;j++){let [X,Y,Z]=pt(j/10,.68);rod(g,hemp,[X,Y,Z],[X+.005,Y-.035,Z+.012],.002)}
rod(g,dark,[-w*.48,h,0],[w*.48,h,0],.011)
for(let s of [-1,1]){
ball(g,gold,w*.48*s,h,0,.013)
rod(g,cord,[s*w*.464,h,0],[0,h+.119,0],.003)
}
batch(g);sails.push({g,a})}
const masts=[[-.9,3.42,.72,3],[-.107,4.19,1.02,4],[.803,3.73,.835,3]]
for(let [x,H,W,n] of masts){
let y0=x<-.6?2.17:1.925
rod(ship,dark,[x,1.53,0],[x,H,0],.037,.009,14)
rod(ship,gold,[x,H-.059,0],[x,H+.062,0],.009)
ball(ship,gold,x,H+.063,0,.017)
let flag=group(ship,x,H+.04,0)
sheet(flag,x<0?navy:blue,16,2,(u,v)=>[u*.49,.081*(v-.5)*(1-u)+.024*S(6*u),.043*S(8*u)])
flags.push(flag)
let bottom=y0
for(let i=0;i<n;i++){
let h=(H-.16-y0)*(n===4?[.33,.302,.223,.145]:[.425,.34,.235])[i]
sail(x,bottom,h-.03,W*(1-.182*i),-.747+.08*i+(x>.5?.055:0),i)
bottom+=h
rod(ship,gold,[x,bottom-.035,0],[x,bottom+.015,0],.024-i*.003)
}
let Y=y0+(H-y0)*.58
rod(ship,dark,[x,Y-.054,0],[x,Y,0],.048,.139,18)
rod(ship,gold,[x,Y,0],[x,Y+.016,0],.14,.14,20)
for(let s of [-1,1]){
let Z=hull(x/L,1,s)[2]*.98
let y=1.559+.13*(x/L)**2-.04*x/L
function ladder(u,t){return [x+(x===-.107?-.29*(1-t):0)+u*(.174-.146*t),y+(Y-y)*t,Z*(1-t)+.075*s*t]}
for(let i=-2;i<=2;i++){let A=ladder(i*.5,0),B=ladder(i*.5,1);rod(ship,cord,A,B,.0045);ball(ship,dark,...A,.022);rod(ship,cord,B,[x,H-.18,0],.0025)}
for(let j=1;j<21;j++)rod(ship,cord,ladder(-1,j/21),ladder(1,j/21),.0028)
for(let i of [-1,1])curve(ship,cord,[[x+.28*i,y,Z],[x+.1*i,Y,Z*.43],[x,H-.1,0]],.003,16)
}
}
for(let [a,b] of [[[-1.638,2.10,-.125],[-.9,3.34,0]],[[-.9,3.34,0],[-.107,4.08,0]],[[-.107,4.08,0],[.803,3.67,0]],[[.803,3.67,0],[2.09,1.98,0]],[[.803,3.28,0],[1.838,1.88,0]],[[-.9,2.57,0],[-.107,3.99,0]],[[-.107,2.61,0],[.803,3.64,0]]]){let mid=V(...a).lerp(V(...b),.5);mid.y-=.044;curve(ship,cord,[a,mid.toArray(),b],.004)}
function jib(A,B,D,m){
let fn=(u,v)=>V(...A).lerp(V(...B),u).lerp(V(...D),v).add(V(.058*S(v*pi),.038*S(pi*u)*(1-v),.156*S(pi*v)*S(pi*u))).toArray()
sheet(ship,m,22,22,fn)
for(let j=0;j<=5;j++)curve(ship,j%5?seam:edge,Array.from({length:12},(_,i)=>fn(j/5,i/11)),.0028,18)
curve(ship,hemp,Array.from({length:12},(_,i)=>fn(i/11,0)),.004,16)}
jib([1.191,1.913,.045],[2.04,1.996,0],[.997,3.278,0],cloth[1])
jib([1.035,1.89,-.11],[1.757,1.943,-.075],[.872,3.03,-.07],cloth[0])
jib([-1.638,2.10,-.125],[-.94,2.06,-.125],[-.928,3.14,0],cloth[0])
batch(ship)

const icons={home:'M3 11 12 3 21 11 M5 10V21H10V14H14V21H19V10',full:'M4 9V4H9 M15 4H20V9 M20 15V20H15 M9 20H4V15',minus:'M5 12H19',plus:'M5 12H19 M12 5V19',wind:'M2 8H14A3 3 0 1 0 11 5 M2 12H19A2 2 0 1 0 17 10 M4 16H14A3 3 0 1 1 11 19',next:'M9 5L16 12L9 19',prev:'M15 5L8 12L15 19'}
for(let [id,d] of Object.entries(icons)){let b=$('#'+id);b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>';b.ariaLabel=b.title}
const detail=[
['The sail plan','Ten square sails hang from the three masts. Turn the yards to see how the sails catch a different wind.','Trim sails',V(.06,2.52,0),8.8,.16,.168],
['The helm','Drag the wheel by its spokes or turn it with the button below.','Turn wheel',wheel.position.clone(),1.15,-1.087,.266],
['Ship’s bell','A small brass bell hangs beside the mainmast. Sound it to hear the chime and see the clapper swing.','Ring bell',V(-.54,1.75,.243),1.03,-.534,.16],
['Cargo hatch','Lift the oak cover between the masts to reveal the cargo beneath its iron straps.','Open hatch',V(.443,1.62,.04),1.42,.016,.59],
['Standing rigging','The shrouds brace the mast. The short horizontal ropes form a ladder up to the lookout platform.','Look aloft',V(-.288,2.066,.294),2.27,-.525,.02]]
let chosen=-1,wind=false,trim=0,opened=false,turn=0,ringAt=-99,audio,t=0
let yaw=.075,pitchA=.116,D=18,P=V(0,3.52,0),Y=yaw,A=pitchA,R=D,F=P.clone(),homeD=18,inside=false
function resize(){
cam.aspect=innerWidth/innerHeight;r.setSize(innerWidth,innerHeight);cam.updateProjectionMatrix()
let d=Math.max(19.75,12.4/cam.aspect,16.15+3120/innerHeight);if(chosen<0&&Math.abs(D-homeD)<.05)D=R=d;homeD=d
}
resize();addEventListener('resize',resize)
function panel(){
$('#info').hidden=chosen<0
if(chosen<0)return
let [title,text,action]=detail[chosen]
$('#count').textContent='0'+(chosen+1)+'   /   05     •     On board'
$('h2').textContent=title;$('#info p').textContent=text
$('#act').textContent=chosen===3&&opened?'Close hatch':chosen===4&&P.y>2.9?'Look down':action}
function visit(i){
chosen=(i+5)%5;let [,,,target,d,y,a]=detail[chosen];$('#name').hidden=true
P.copy(target);D=d*(chosen===0?Math.max(1,1.005/cam.aspect,innerWidth<801?1.48:1.05):Math.max(1,.72/cam.aspect))
yaw=y+tau*Math.round((Y-y)/tau);pitchA=a;panel()
}
function home(){chosen=-1;panel();D=homeD;P.set(0,3.52,0);yaw=.075+tau*Math.round(Y/tau);pitchA=.116}
function zoom(k){
D=clamp(D*k,.48,homeD*1.24)
if(D>=homeD*(cam.aspect<.85?.81:.69)&&k>1){chosen=-1;panel();P.set(0,3.52,0)}
else if(chosen<0)P.y=2.48+1.04*T.MathUtils.smoothstep(D/homeD,.45,.99)
}
function action(){
if(chosen===0)trim=trim?0:1
if(chosen===1)turn+=pi*.87
if(chosen===2){
ringAt=t
audio??=new AudioContext();audio.resume()
for(let [freq,vol] of [[825,.15],[1662,.051],[2450,.022],[3790,.016]]){
let o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;o.frequency.value=freq;g.gain.setValueAtTime(vol,now);g.gain.exponentialRampToValueAtTime(.0001,now+2.56);o.connect(g).connect(audio.destination);o.start();o.stop(now+2.6)}}
if(chosen===3)opened=!opened
if(chosen===4){if(P.y>2.9){visit(4);return}P.set(-.107,3.15,0);pitchA=.38;D=1.74;yaw+=1.08}
panel()}
$('#act').onclick=action;$('#next').onclick=()=>visit(chosen+1);$('#prev').onclick=()=>visit(chosen-1)
$('#board').onclick=()=>inside?home():visit(0);$('#home').onclick=home
$('#minus').onclick=()=>zoom(1.24);$('#plus').onclick=()=>zoom(.78)
$('#wind').onclick=()=>{$('#wind').classList.toggle('on',wind=!wind);$('#wind').setAttribute('aria-pressed',wind)}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
let steering=false,steerAngle=0;function wheelAngle(x,y){let q=wheel.position.clone().project(cam);return Math.atan2(y-(1-q.y)*innerHeight/2,x-(1+q.x)*innerWidth/2)}
let canvas=r.domElement,ray=new T.Raycaster(),fingers=new Map,start,drag=false
function pick(e){
ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
let hit=ray.intersectObject(ship,true)[0];if(!hit)return -1
let p=hit.point
for(let i of [1,2,3,4])if(p.distanceTo(detail[i][3])<[0,.21,.15,.249,.26][i])return i
if(p.x<-.85&&p.y<2.23)return 1
if(p.y<1.89)return p.x<0?2:3
return 0}
function pan(dx,dy){
let k=Math.min(D,6)*.55/innerHeight
P.addScaledVector(V(1,0,0).applyQuaternion(cam.quaternion),-dx*k).addScaledVector(V(0,1,0).applyQuaternion(cam.quaternion),dy*k)
P.clamp(V(-1.65,1,-.48),V(1.97,4.22,.48))}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0013,-.42,.42)))}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY];steering=chosen===1&&pick(e)===1;steerAngle=wheelAngle(...start);fingers.set(e.pointerId,start);drag=fingers.size>1;$('#name').hidden=true}
canvas.onpointermove=e=>{
let x=e.clientX,y=e.clientY,last=fingers.get(e.pointerId)
if(!last){if(e.pointerType!=='mouse')return;let i=pick(e),n=$('#name');n.hidden=i<0;canvas.style.cursor=i<0?'grab':'pointer';if(i>=0){n.textContent=detail[i][0];n.style.left=Math.min(x+14,innerWidth-145)+'px';n.style.top=y+16+'px'}return}
let dx=x-last[0],dy=y-last[1];if(Math.hypot(x-start[0],y-start[1])>4)drag=true
if(fingers.size>1){let [a,b]=[...fingers.values()].find(v=>v!==last);zoom(Math.max(4,Math.hypot(last[0]-a,last[1]-b))/Math.max(4,Math.hypot(x-a,y-b)));if(inside)pan(dx*.5,dy*.5)}
else if(steering){let u=wheelAngle(x,y);turn+=Math.atan2(S(u-steerAngle),C(u-steerAngle));steerAngle=u}
else if(inside&&(e.buttons===2||e.shiftKey))pan(dx,dy)
else{yaw-=dx*.007;pitchA=clamp(pitchA+dy*.006,inside?-.4:.018,1.36)}
fingers.set(e.pointerId,[x,y])}
canvas.onpointerup=e=>{fingers.delete(e.pointerId);if(!drag){let i=pick(e);if(i>=0){if(!inside)visit(0);else if(i===chosen)action();else visit(i)}}}
canvas.onpointercancel=e=>fingers.delete(e.pointerId)
canvas.onpointerleave=()=>$('#name').hidden=true
onkeydown=e=>{if(e.key==='Escape'||e.key==='Home')home();if(e.key==='ArrowRight')visit(chosen+1);if(e.key==='ArrowLeft')visit(chosen-1);if(e.key==='+'||e.key==='=')zoom(.78);if(e.key==='-')zoom(1.23);if(inside){if(e.code==='KeyW')pan(0,55);if(e.code==='KeyS')pan(0,-55);if(e.code==='KeyA')pan(55,0);if(e.code==='KeyD')pan(-55,0)}}
let last=0,amount=0,breeze=0
function draw(now){
let dt=Math.min(.09,(now-last)/1000);last=now;t+=dt
let k=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1-Math.exp(-5.2*dt)
Y+=(yaw-Y)*k;A+=(Math.max(pitchA,D>homeD*.65?.018:-.4)-A)*k;R*=Math.pow(D/R,k);F.lerp(P,k)
let proximity=1-T.MathUtils.smoothstep(R/homeD,cam.aspect<.85?.74:.56,cam.aspect<.85?.945:.85)
inside=proximity>.53||chosen>=0; if(inside!==document.body.classList.contains('close'))$('#name').hidden=true
document.body.classList.toggle('close',inside);$('#board').textContent=inside?'View bottle':'Board ship'
gl.uniforms.opacity.value=1-proximity;shell.visible=liner.visible=proximity<.999
cam.position.setFromSphericalCoords(R,pi/2-A,Y).add(F);cam.position.y=Math.max(.52,cam.position.y);cam.lookAt(F)
cam.setViewOffset(innerWidth,innerHeight,0,-(-.058-(innerWidth<801&&chosen>=0?.11:0))*innerHeight,innerWidth,innerHeight)
amount+=(trim-amount)*k;breeze+=(Number(wind)-breeze)*k
for(let {g,a} of sails){g.rotation.y=a+.59*amount+breeze*.117*S(2.3*t+g.position.y);g.scale.z=1+breeze*.28*S(3*t+g.position.y);g.rotation.z=breeze*.026*S(3*t+g.position.y)}
flags.forEach((g,i)=>{g.rotation.y=breeze*.33*S(t*5+i)})
wheel.rotation.x+=(turn-wheel.rotation.x)*k;bell.rotation.z=.84*S((t-ringAt)*17)*Math.exp(-2.1*(t-ringAt))
hatch.rotation.x+=(-Number(opened)*1.42-hatch.rotation.x)*k
r.render(scene,cam);requestAnimationFrame(draw)}
requestAnimationFrame(draw)
