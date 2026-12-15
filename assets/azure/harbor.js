import * as T from 'three'
export function harbor(scene){
let seed=471
const rnd=()=>((seed=seed*16807%2147483647)/2147483647),tau=Math.PI*2
const W=2400,H=1800
function paint(windowSide){
const a=document.createElement('canvas');a.width=W;a.height=H
const c=a.getContext('2d')
function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function grad(x,y,u,v,...colors){let g=c.createLinearGradient(x,y,u,v);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
function poly(points,f){c.beginPath();for(let [x,y] of points)c.lineTo(x,y);c.closePath();c.fillStyle=f;c.fill()}
rect(0,0,W,H,grad(0,0,0,H,'#736251','#d9c6aa','#947052'))
if(windowSide){
rect(0,0,W,1450,grad(0,460,0,1450,'#4282ae','#91c9dd','#ffefd1'))
for(let i=0;i<250;i++){
let x=rnd()*W,y=940+Math.sin(x*.01)*70+rnd()*260
c.fillStyle='#fff9ec14';c.beginPath();c.ellipse(x,y,125*rnd(),32*rnd(),0,0,tau);c.fill()}
for(let k=0;k<3;k++){
let pts=[[0,1460]]
for(let i=0;i<=W;i+=3){
let q=Math.min(1,Math.abs((i-1100)/940)),y=1406+25*k-q*(225-40*k+Math.sin(i*.011+k*3)*49+Math.sin(i*.028+k)*13+rnd()*(k*7+2))
pts.push([i,y])}
poly([...pts,[W,1460]],['#aac1bf','#789da4','#4b7981'][k])}
rect(0,1440,W,285,grad(0,1440,0,1725,'#9fc7c7','#5499ab','#31657a'))
for(let j=0;j<4500;j++){
let x=rnd()*W,y=rnd()*248+1440
rect(x,y,3+rnd()*47,1+3*rnd(),Math.abs(x-784)<rnd()*225?'#fffddb92':rnd()<.44?'#15557240':'#edffff53')}
for(let [x,y,s] of [[694,1550,1],[1696,1498,.52],[591,1489,.42]]){
poly([[x-44*s,y],[x+48*s,y],[x+34*s,y+12*s],[x-26*s,y+12*s]],'#473f36')
rect(x,y-142*s,3*s,145*s,'#755544')
poly([[x-4*s,y-137*s],[x-4*s,y-7*s],[x-43*s,y-9*s]],'#fffce7')
poly([[x+6*s,y-99*s],[x+36*s,y-18*s],[x+6*s,y-10*s]],'#ffdaa6')}
let sun=c.createRadialGradient(782,1280,12,782,1280,610);sun.addColorStop(0,'#fffcedf0');sun.addColorStop(.19,'#fff6d6a2');sun.addColorStop(1,'#ffe9c500');rect(0,550,1500,1150,sun)
for(let x of [60,749,1540,2220]){
rect(x-18,0,95,1700,grad(x-18,0,x+77,0,'#39251400','#67462e66','#4d342600'))
rect(x,0,53,1700,grad(x,0,x+53,0,'#a17b59','#ead3af','#ffefce','#c2a584','#9e8060'))
rect(x+6,0,5,1700,'#fff4d4')}
for(let y of [298,895,1655]){
rect(0,y,W,59,grad(0,y,0,y+59,'#fff0cd','#f0d8b4','#bc956b','#917054'))
rect(0,y+7,W,4,'#fff6d2')}
for(let side of [-1,1])for(let j=0;j<18;j++){
let x=side===-1?j*32:W-j*32
let g=grad(x-43,0,x+2,0,'#86705ae5','#eedfcddb','#fff6e6cf','#cfbd9ee5','#756552ec')
c.fillStyle=g;c.beginPath();c.moveTo(x-48,0);c.lineTo(x+47,0);c.bezierCurveTo(x+22,600,x+22,1300,x+38,1750);c.lineTo(x-49,1750);c.bezierCurveTo(x-61,1300,x-29,600,x-48,0);c.fill()}
rect(0,1700,W,100,grad(0,1700,0,1800,'#fff4dc','#b38c63','#685242'))
}else{
for(let x of [60,765,1515,2220])rect(x,0,19,H,'#92715788')
for(let x of [130,1590]){
rect(x,690,670,1110,'#40281c')
for(let h=1700;h>=840;h-=281){
for(let i=x+31;i<x+590;){
let w=19+rnd()*52,l=130+rnd()*105
rect(i,h-l,w-3,l,['#325059','#664531','#947552','#887254','#525e53','#873c2a'][Math.floor(rnd()*6)])
for(let y of [h-l+17,h-34,h-26])rect(i,y,w-4,4,'#e3b369bc')
i+=w}
rect(x,h,670,37,grad(0,h,0,h+36,'#b58961','#875639','#392517'))}}
rect(911,938,570,501,'#503728');rect(928,955,536,467,'#b58347');rect(940,967,513,444,'#f2ddba')
for(let i=0;i<16;i++){let a=tau*i/16;poly([[1196,1189],[1196+168*Math.cos(a),1189+168*Math.sin(a)],[1196+65*Math.cos(a+.2),1189+65*Math.sin(a+.2)]],i%2?'#906949':'#354e54')}
c.strokeStyle='#937455';c.lineWidth=8;c.beginPath();c.arc(1196,1189,146,0,tau);c.stroke()
rect(0,1550,W,250,grad(0,1550,0,1800,'#42271c','#87593c','#513020'));for(let x=0;x<W;x+=315){rect(x,1574,282,218,'#462315');rect(x+13,1587,256,192,'#69432b');rect(x+23,1597,236,172,'#593524')};rect(0,1551,W,21,'#865f40')
}
if(windowSide){
// Objects on the distant window ledge
c.shadowColor='#3923158a';c.shadowBlur=23;c.shadowOffsetY=12
for(let [x,y,w,h,base,light] of [[112,1582,483,112,'#192d33','#345564'],[150,1486,407,96,'#603126','#954434'],[104,1404,450,82,'#302a1c','#776548']]){
rect(x,y,w,h,grad(0,y,0,y+h,base,light,base))
if(y===1486)rect(x+9,y+9,w-28,h-19,grad(0,y,0,y+h,'#996638','#f3d398','#c89862'))
else{for(let j of [20,32,w-28,w-40])rect(x+j,y+3,5,h-6,'#cfa665')
for(let j of [0,12])rect(x+w*.35+j,y+h*.45+j,w*.3-2*j,6,'#e1bd7d')}
rect(x-3,y,w+6,6,light)}
c.shadowColor='transparent'
for(let i=0;i<10;i++){
let x=2018,y=1480,dx=(rnd()-.52)*680,dy=-350-rnd()*420
for(let j=0;j<19;j++){
let u=j/18,X=2018+dx*u*u,Y=1480+dy*u
c.strokeStyle='#554725';c.lineWidth=5;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();x=X;y=Y
if(j<3)continue
let angle=(j%2?1:-1)*(.32+rnd()*.9)+Math.atan2(dy,2*u*dx),l=32+rnd()*52
c.fillStyle=['#374931','#65723e','#37492b','#8a954a','#506646'][Math.floor(rnd()*5)]
c.beginPath();c.ellipse(X+.76*l*Math.cos(angle),Y+.76*l*Math.sin(angle),l,l*.27,angle,0,tau);c.fill()}}
c.fillStyle=grad(1840,0,2180,0,'#604e3d','#f9eed4','#c6ba9d','#8c7660','#514638')
c.beginPath();c.moveTo(1947,1330);c.bezierCurveTo(1960,1455,1757,1460,1907,1697);c.lineTo(2139,1697);c.bezierCurveTo(2263,1458,2072,1450,2095,1330);c.fill()
rect(1943,1324,158,22,grad(1943,0,2101,0,'#a58d75','#fff8d9','#7c6750'))
for(let j of [0,25])rect(1857,1557+j,321,13,grad(1850,0,2180,0,'#627885','#2c4c60','#203340'))


}
let b=document.createElement('canvas');b.width=W;b.height=H;let d=b.getContext('2d');d.drawImage(a,0,0);d.filter='blur(7px)';d.drawImage(a,0,0)
let tex=new T.CanvasTexture(b);tex.colorSpace=T.SRGBColorSpace
return new T.MeshBasicMaterial({map:tex})
}
let windowMat=paint(true),library=paint(false)
for(let j=0;j<4;j++){
let w=new T.Mesh(new T.PlaneGeometry(24,18),j===0?windowMat:library)
w.rotation.y=j*Math.PI/2;w.position.set(-Math.sin(w.rotation.y)*12,9,-Math.cos(w.rotation.y)*12);scene.add(w)}
scene.background=new T.Color(0xe9d6b6)
const desk=new T.Mesh(new T.PlaneGeometry(52,52),new T.ShaderMaterial({
vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:`varying vec3 p;
float hash(vec2 a){vec3 p3=fract(a.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 a){vec2 v=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(hash(v),hash(v+vec2(1,0)),f.x),mix(hash(v+vec2(0,1)),hash(v+vec2(1)),f.x),f.y);}
void main(){
vec2 q=p.xz;float row=floor(q.y*.64),h=hash(vec2(row));
vec2 g=vec2(q.x*.31+13.*h,q.y*6.);
g.y+=.62*noise(g*.52)+.28*sin(g.x*1.8)+.15*noise(g*2.);
float wood=.4*noise(g)+.23*noise(g*vec2(3.,10.))+.19*noise(g*vec2(5.,24.))+.11*sin(g.y*8.+noise(g)*6.)+.1*h;
float seam=smoothstep(.004,.012,abs(fract(q.y*.64+.5)-.5));
float s=q.x-.59*q.y;
float lit=smoothstep(-8.,-5.8,s)*(1.-smoothstep(5.,7.,s))*(.35+.65*smoothstep(.19,.41,abs(s+3.75)))*(.36+.64*smoothstep(.18,.43,abs(s-3.92)));
vec3 color=mix(vec3(.32,.165,.094),vec3(.83,.54,.285),wood*.72+.13)*(.68+.32*seam);
color+=lit*vec3(.26,.225,.157)+vec3(.18,.16,.126)*exp(-abs(s+1.8)*.62);
color*=1.-.41*exp(-.24*dot(q-vec2(1.,1.2),q-vec2(1.,1.2)));
color+=.026*(hash(gl_FragCoord.xy)-.5);gl_FragColor=vec4(color,1.);}`}))
desk.rotation.x=-Math.PI/2;desk.position.y=-.012;scene.add(desk)
}
