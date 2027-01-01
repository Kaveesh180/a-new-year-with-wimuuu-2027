(() => {
'use strict';
const canvas=document.getElementById('garden');
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'high-performance'});
const fallback=document.getElementById('fallback');
if(!gl){window.makeSoftwareGarden();return;}
let seed=71231;
function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const rnd=(a,b)=>a+random()*(b-a), PI=Math.PI, TAU=2*PI;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), smooth=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)};
const vertexSrc=`#version 300 es
precision highp float;
layout(location=0) in vec3 aClosed;
layout(location=1) in vec3 aOpen;
layout(location=2) in vec3 aNClosed;
layout(location=3) in vec3 aNOpen;
layout(location=4) in vec3 aColor;
layout(location=5) in vec4 aMeta;
layout(location=6) in vec3 aUV;
uniform mat4 uVP;
uniform float uTime,uBloom;
out vec3 vColor,vNormal,vWorld,vUV;
out float vBloom;
void main(){
 float p=clamp((uBloom-aMeta.x)/max(.01,aMeta.y),0.,1.);
 p=p*p*(3.-2.*p);
 vec3 pos=mix(aClosed,aOpen,p);
 vec3 n=normalize(mix(aNClosed,aNOpen,p));
 float wind=(sin(uTime*.85+aMeta.z)+.35*sin(uTime*1.7+aMeta.z*2.1))*.034*aMeta.w;
 pos.x+=wind;pos.z+=wind*.42;
 vColor=aColor;vNormal=n;vWorld=pos;vUV=aUV;vBloom=p;
 gl_Position=uVP*vec4(pos,1.);
}`;
const fragmentSrc=`#version 300 es
precision highp float;
in vec3 vColor,vNormal,vWorld,vUV;
in float vBloom;
uniform vec3 uEye;
out vec4 frag;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
void main(){
 vec3 n=normalize(vNormal);
 if(!gl_FrontFacing)n=-n;
 vec3 light=normalize(vec3(-.45,.85,.42));
 vec3 light2=normalize(vec3(.8,.35,-.7));
 vec3 v=normalize(uEye-vWorld);
 float d=max(0.,dot(n,light));
 float d2=max(0.,dot(n,light2));
 float rim=pow(1.-abs(dot(n,v)),2.);
 vec3 color=vColor;
 if(vUV.z>0.5 && vUV.z<1.5){
    float t=vUV.y; float u=vUV.x;
    vec2 coord=vec2((u+1.)*15.,t*34.);
    vec2 cell=floor(coord),f=fract(coord);
    float r=h(cell+vec2(13.7,2.8));
    vec2 off=.24+.52*vec2(h(cell+3.1),h(cell+9.3));
    float speck=(1.-smoothstep(.067,.17,length((f-off)*vec2(1.,.82))))*step(.63,r)*smoothstep(.18,.31,t)*(1.-smoothstep(.62,.86,t));
    speck*=(1.-smoothstep(.15,.95,abs(u)));
    float pinkness=clamp((color.r-color.g)*2.8,0.,1.);
    color=mix(color,vec3(.42,.055,.18),speck*(.45+.55*pinkness));
    float veins=pow(.5+.5*cos((u*5.8+sin(t*6.)*.08)*3.14159),14.)*.045*(1.-abs(u));
    color+=veins*vec3(1.,.55,.75);
    color=mix(color,vec3(.52,.65,.29),(.22*(1.-vBloom))*smoothstep(.0,.8,t));
    float glow=pow(max(dot(normalize(light+v),n),0.),22.)*.23;
    color=color*(.63+.46*d+.22*d2)+rim*vec3(.18,.115,.12)+glow*vec3(1.,.83,.71);
 }else if(vUV.z>1.5 && vUV.z<2.5){
    float veins=pow(.5+.5*cos(vUV.x*14.+vUV.y*21.),20.)*.06;
    color=color*(.47+.55*d+.14*d2)+vec3(.10,.18,.10)*rim+veins;
 }else if(vUV.z>2.5 && vUV.z<3.5){
    float noise=h(floor(vWorld.xz*37.));color=color*(.75+.21*noise+.08*d);
 }else if(vUV.z>3.5){
    color=color*1.2;
 }else{
    color=color*(.48+.55*d+.23*d2)+rim*vec3(.17,.1,.04);
 }
 float dist=length(uEye-vWorld);
 float fog=1.-exp(-max(0.,dist-4.)*.045);
 color=mix(color,vec3(.095,.139,.18),min(.82,fog));
 frag=vec4(pow(max(color,vec3(0.)),vec3(.92)),1.);
}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
let program;
try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSrc));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragmentSrc));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));}catch(e){console.error(e);window.makeSoftwareGarden();return;}
let data=[],indices=[];
function mesh(rows,cols,closed,opened,color,meta,kind,uvTransform=(u,v)=>[u*2-1,v]){
 const base=data.length/22;
 for(let j=0;j<=rows;j++){let t=j/rows;for(let i=0;i<=cols;i++){
  let u=i/cols;
  function normal(fn){
   const e=.0009,a=fn(clamp(u-e,0,1),t),b=fn(clamp(u+e,0,1),t),c=fn(u,clamp(t-e,0,1)),d=fn(u,clamp(t+e,0,1));
   const n=norm(cross(sub(b,a),sub(d,c)));return Math.hypot(...n)<.01?[0,1,0]:n;
  }
  const p=closed(u,t),q=opened(u,t),nn=normal(closed),no=normal(opened),cc=color(u,t);
  data.push(...p,...q,...nn,...no,...cc,...meta,...uvTransform(u,t),kind);
 }}
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=base+j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;indices.push(a,b,c,b,d,c);}
}
function surface(rows,cols,fn,color,meta,kind){mesh(rows,cols,fn,fn,color,meta,kind)}
function tube(get,radius,color,meta,kind=0,segments=8,sides=5,second=get){
 const sample=(path)=>(u,t)=>{
  const p=path(t),axis=norm(sub(path(Math.min(1,t+.001)),path(Math.max(0,t-.001))));
  let ref=Math.abs(axis[1])>.94?[1,0,0]:[0,1,0],a=norm(cross(axis,ref)),b=norm(cross(axis,a));let r=radius(t);
  return add(p,add(mul(a,Math.cos(u*TAU)*r),mul(b,Math.sin(u*TAU)*r)));
 };
 mesh(segments,sides,sample(get),sample(second),color,meta,kind);
}
function ellipsoid(cl,op,rx,ry,rz,col,meta,kind=0){
 const fn=c=>(u,t)=>add(c,[Math.sin(t*PI)*Math.cos(u*TAU)*rx,Math.cos(t*PI)*ry,Math.sin(t*PI)*Math.sin(u*TAU)*rz]);
 mesh(5,8,fn(cl),fn(op),()=>col,meta,kind);
}
const staticMeta=[0,1,0,0];
function floor(){surface(36,36,(u,t)=>{let x=(u-.5)*72,z=9-t*75;return [x,-.08+.035*Math.sin(x*1.3+z)*Math.cos(z*.6),z]},(u,t)=>{let x=Math.abs((u-.5)*72),road=Math.exp(-x*x*.82);return mix([.058,.124,.072],[.22,.173,.139],road)},staticMeta,3)}
floor();
const flowers=[];
const mobile=matchMedia('(max-width:760px)').matches;
const number=mobile?105:176;
const palettes=[
 {mid:[.86,.16,.38],edge:[1,.89,.91],throat:[.58,.75,.29]},
 {mid:[.98,.53,.65],edge:[1,.94,.89],throat:[.68,.81,.35]},
 {mid:[.95,.92,.81],edge:[1,1,.96],throat:[.64,.79,.35]},
 {mid:[.72,.10,.32],edge:[.99,.78,.82],throat:[.56,.72,.28]}
];
function lily(x,z,h,scale,type,index){
 let bend=rnd(-.14,.14),bendZ=rnd(-.13,.13),baseY=h,rot=rnd(0,TAU),tiltX=rnd(-.25,.25),tiltZ=rnd(-.16,.16);
 let delay=rnd(.3,8.5),duration=rnd(4.2,7.5),phase=rnd(0,TAU);
 if(index<8){delay=rnd(.1,2.2);duration=rnd(5,6.5)}
 flowers.push({delay,duration});
 const flowerMeta=[delay,duration,phase,h*1.15], pal=palettes[type];
 const stemPath=t=>[x+bend*t*t,baseY*t,z+bendZ*t*t];
 tube(stemPath,t=>.021*(1-t*.35),()=>[.16,.33,.12],[0,1,phase,.46],2,10,5);
 const leaves=5+Math.floor(rnd(0,4));
 for(let j=0;j<leaves;j++){
  let t0=.12+j*.67/(leaves-1)+rnd(-.03,.03),a=rot+j*2.40+rnd(-.35,.35),base=stemPath(t0),len=rnd(.37,.69)*scale,wide=rnd(.052,.094)*scale;
  let fn=(u,t)=>{
   let f=(u*2-1),r=len*t;
   return [base[0]+Math.cos(a)*r-Math.sin(a)*f*wide*Math.pow(Math.sin(PI*t),.85),base[1]+len*(.66*Math.sin(t*2.35)-.23*t*t)-.047*Math.abs(f)*Math.sin(PI*t),base[2]+Math.sin(a)*r+Math.cos(a)*f*wide*Math.pow(Math.sin(PI*t),.85)];
  };
  surface(9,5,fn,(u,t)=>mix([.11,.29,.10],[.29,.46,.15],.28+.45*(1-Math.abs(u-.5)*2)+.1*t),[0,1,phase,.5+t0*.5],2);
 }
 const center=stemPath(1);
 function transform(p){
  let [a,b,c]=mul(p,scale);
  let yy=b*Math.cos(tiltX)-c*Math.sin(tiltX),zz=b*Math.sin(tiltX)+c*Math.cos(tiltX);
  return add(center,[a*Math.cos(tiltZ)-yy*Math.sin(tiltZ),a*Math.sin(tiltZ)+yy*Math.cos(tiltZ),zz])
 }
 ellipsoid(transform([0,.035,0]),transform([0,.035,0]),.065*scale,.075*scale,.065*scale,[.35,.49,.17],flowerMeta,0);
 for(let j=0;j<6;j++){
  const a=rot+j*TAU/6,outer=j%2===0,variation=rnd(.88,1.11),petalLength=rnd(.89,1.10),ruffle=rnd(.7,1.25),twist=rnd(-.12,.12);
  function shape(open){
   return (u,t)=>{
    let f=u*2-1,sin=Math.sin(PI*t),w,r,y;
    if(open){
      r=(.035+.9*Math.pow(t,.88))*petalLength*(outer?1.04:.91);
      y=(.10+.64*Math.sin(t*2.48)-.43*Math.pow(t,3.5))*variation;
      w=(outer?.288:.236)*Math.pow(Math.max(0,sin),.78)*(1-.16*t)*variation;
      y-=.105*Math.pow(Math.abs(f),1.6)*sin;
      y+=.018*Math.sin(t*40+f*4)*Math.pow(Math.abs(f),3)*sin*ruffle;
      r+=.045*Math.sin(f*2.2)*sin*twist;
    }else{
      r=.024+.145*Math.pow(Math.max(0,sin),.81)*(outer?1.06:.92)+.016*t;
      y=.06+t*.94*petalLength;
      w=.093*Math.pow(Math.max(0,sin),.76)*(outer?1.07:.90);
      r-=.031*f*f*sin;
    }
    const aa=a+(open?twist*t:0),s=f*w;
    return transform([Math.cos(aa)*r-Math.sin(aa)*s,y,Math.sin(aa)*r+Math.cos(aa)*s])
   }
  }
  function petalColor(u,t){
   let f=Math.abs(u*2-1),edge=smooth(.48,.98,f),c=mix(pal.mid,pal.edge,edge*(.91+.09*Math.sin(t*3)));
   c=mix(c,pal.edge,smooth(.75,1,t)*.75);
   c=mix(c,pal.throat,(1-smooth(.025,.34,t))*.77);
   c=mix(c,[.64,.15,.29],type===0||type===3?.09*Math.sin(t*PI)*(1-edge):0);
   return c;
  }
  mesh(18,10,shape(false),shape(true),petalColor,flowerMeta,1);
 }
 // Six filaments, with distinct anthers, and one pistil. Their closed poses stay inside the bud.
 for(let j=0;j<6;j++){
  let a=rot+.45+j*TAU/6,cos=Math.cos(a),sin=Math.sin(a),sh=rnd(.53,.72);
  let cl=t=>transform([cos*.029*t,.08+.62*t,sin*.029*t]);
  let op=t=>transform([cos*(.032+.28*t*t),.08+sh*t,sin*(.032+.28*t*t)]);
  tube(cl,t=>.009*scale,()=>[.78,.84,.39],flowerMeta,0,8,5,op);
  let p=cl(1),q=op(1);
  ellipsoid(p,q,.055*scale,.027*scale,.039*scale,[.80,.34,.09],flowerMeta,0);
 }
 tube(t=>transform([0,.07+.69*t,0]),t=>.013*scale,()=>[.66,.76,.27],flowerMeta,0,7,6,t=>transform([.038*t,.07+.76*t,.018*t]));
 ellipsoid(transform([0,.76,0]),transform([.038,.83,.018]),.039*scale,.025*scale,.037*scale,[.76,.80,.38],flowerMeta,0);
}
// Give the nearest flowers enough space to read as individual, truly modeled blossoms.
const foreground=[[-1.6,2.0,1.36,1.04,0],[1.72,1.55,1.17,1.04,2],[-2.93,.2,1.81,1.13,3],[2.68,.1,1.43,1.14,0],[-1.4,-1.25,1.14,.83,2],[1.55,-1.6,1.57,.92,1],[-3.6,-2.3,1.26,.88,1],[3.45,-2.4,1.78,.97,2]];
foreground.forEach((p,i)=>lily(...p,i));
for(let i=foreground.length;i<number;i++){
 let depth=(i-foreground.length)/(number-foreground.length),z=-2.6-depth*31+rnd(-1.5,1.5),side=i%2?1:-1;
 let x=side*(rnd(1.35,Math.min(14,4.8+depth*10))),h=rnd(.78,2.05),scale=rnd(.61,1.10),type=Math.floor(rnd(0,4));
 lily(x,z,h,scale,type,i);
}
// Dense, narrow blades of grass, clover-like undergrowth and patches beside the footpath.
for(let i=0;i<(mobile?1100:2050);i++){
 let z=rnd(-42,5),x=rnd(-20,20);if(Math.abs(x)<1.03||Math.abs(x)>7+(-z)*.45)continue;
 let a=rnd(0,TAU),height=rnd(.11,.48),w=rnd(.012,.037),lean=rnd(.08,.29),phase=rnd(0,TAU);
 const f=(u,t)=>[x+Math.cos(a)*lean*t*t-Math.sin(a)*(u-.5)*w*(1-t),height*t-.09*t*t,z+Math.sin(a)*lean*t*t+Math.cos(a)*(u-.5)*w*(1-t)];
 surface(4,1,f,(u,t)=>mix([.055,.17,.086],[.23,.36,.12],t),[0,1,phase,.18],2);
}
// Amber path lights made of mesh, not sprites.
for(let i=0;i<12;i++){let z=1-i*2.7;for(let side of [-1,1]){let x=side*1.08; tube(t=>[x,t*.35,z],()=>.022,()=>[.17,.12,.10],staticMeta,0,3,5);ellipsoid([x,.39,z],[x,.39,z],.048,.055,.048,[.98,.65,.25],staticMeta,4);}}
let vao=gl.createVertexArray();gl.bindVertexArray(vao);
let buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
let verts=new Float32Array(data);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
const stride=22*4;
for(let [i,size,offset] of [[0,3,0],[1,3,3],[2,3,6],[3,3,9],[4,3,12],[5,4,15],[6,3,19]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride,offset*4);}
let ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);
const indexCount=indices.length;data=null;indices=null;verts=null;
gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
const uVP=gl.getUniformLocation(program,'uVP'),uTime=gl.getUniformLocation(program,'uTime'),uBloom=gl.getUniformLocation(program,'uBloom'),uEye=gl.getUniformLocation(program,'uEye');
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2);return [f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,(2*far*near)/(near-far),0]}
function lookAt(eye,target){const z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
function multiply(a,b){let c=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)c[i*4+j]+=a[k*4+j]*b[i*4+k];return c}
let begin=null,bloomDone=false,current=0;
const walk = window.createGardenWalk(canvas, mobile ? 7.5 : 6.5);
let finish=Math.max(...flowers.map(f=>f.delay+f.duration));
function resize(){let pr=Math.min(devicePixelRatio||1,mobile?1.45:1.65),w=Math.round(innerWidth*pr),h=Math.round(innerHeight*pr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}}
function progress(){let elapsed=begin===null?-1:(performance.now()-begin)/1000;return flowers.filter(f=>elapsed>=f.delay+f.duration).length}
function render(now){
 requestAnimationFrame(render);
 let chapter=document.body.dataset.scene;
 if(chapter!=='0'&&chapter!=='3'&&chapter!==undefined)return;
 resize();
 let elapsed=begin===null?-1:(now-begin)/1000;
 if(elapsed>=finish&&!bloomDone){bloomDone=true;window.dispatchEvent(new Event('garden-bloomed'))}
 walk.update(now);
 const camera = walk.camera;
 current += (Math.sin(now * .00012) * .22 - current) * .035;
 const eye = camera.active ? [0, camera.y, camera.z] : [current, 3.13 + (mobile ? .12 : 0), camera.z];
 const cameraTarget = camera.active
   ? [Math.sin(camera.yaw) * 10, eye[1] - Math.tan(camera.pitch) * 10, eye[2] - Math.cos(camera.yaw) * 10]
   : [current * .35, .5, -10];
 let projection=perspective((mobile?59:51)*PI/180,canvas.width/canvas.height,.08,100);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(program);gl.bindVertexArray(vao);
 gl.uniformMatrix4fv(uVP,false,multiply(projection,lookAt(eye,cameraTarget)));gl.uniform3fv(uEye,eye);
 gl.uniform1f(uBloom,Math.min(elapsed,finish+1));gl.uniform1f(uTime,now*.001);
 gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_INT,0);
}
window.LilyGarden={total:number,start(){if(begin===null){begin=performance.now();bloomDone=false}},reset(){begin=performance.now();bloomDone=false},progress,setWalking: walk.setActive,finish(){begin=performance.now()-(finish+1)*1000;bloomDone=true}};
requestAnimationFrame(render);
})();
