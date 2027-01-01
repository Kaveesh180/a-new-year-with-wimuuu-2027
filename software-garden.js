// A software 3-D renderer for machines without WebGL. Every petal is a sampled
// curved surface in world space, transformed and perspective-projected live.
window.makeSoftwareGarden=function(){
 const old=document.getElementById('garden'),canvas=old.cloneNode();old.replaceWith(canvas);
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx){document.getElementById('fallback').hidden=false;return}
 const PI=Math.PI,TAU=2*PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
 let seed=347281;const r=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296},rr=(a,b)=>a+(b-a)*r();
 const mobile=matchMedia('(max-width:760px)').matches, N=mobile?105:176;
 const flowers=[],grasses=[],light=[-.4,.85,.4],colorSets=[
 {edge:'#fff0ee',mid:'#d24f83',deep:'#a62358',base:'#adbe7c',spot:'#812547'},
 {edge:'#fff6e9',mid:'#f0adb9',deep:'#cc6989',base:'#b2c783',spot:'#bc5b7c'},
 {edge:'#fffdf0',mid:'#e8e3cb',deep:'#cbd5a3',base:'#9cbf75',spot:'#ad8455'},
 {edge:'#fbd9db',mid:'#cc467c',deep:'#831940',base:'#94b767',spot:'#63142d'}
 ];
 const placed=[[-1.65,2.0,1.38,1.06,0],[1.75,1.75,1.27,1.02,2],[-2.9,.4,1.58,1.12,3],[2.65,.1,1.5,1.13,0],[-1.35,-.6,1.55,.92,2],[1.6,-1.3,1.48,.98,1],[-3.5,-1.8,1.39,.98,1],[3.4,-1.7,1.75,1.03,2],[-2.5,-2.4,1.43,.9,0],[2.55,-3.0,1.24,.83,3],[-1.35,-3.5,1.78,.87,0],[1.4,-4.0,1.59,.90,2]];
 function build(x,z,h,s,type,i){
  let f={x,z,h,s,type,rot:rr(0,TAU),tilt:rr(-.18,.18),bend:rr(-.16,.16),phase:rr(0,TAU),delay:i<12?rr(.1,2.4):rr(.2,8.5),duration:rr(4.2,7.5),petals:[],leaves:[]};
  for(let j=0;j<6;j++){
    let p={a:f.rot+j*TAU/6,outer:j%2===0,length:rr(.93,1.07),height:rr(.86,1.08),twist:rr(-.09,.09),spots:[]};
    for(let k=0;k<26;k++)p.spots.push({t:rr(.25,.73),u:rr(-.76,.76),size:rr(.006,.013)});
    f.petals.push(p)
  }
  for(let k=0;k<7;k++)f.leaves.push({a:f.rot+k*2.4+rr(-.4,.4),t:.17+k*.1,len:rr(.4,.68)*s,w:rr(.055,.097)*s});
  flowers.push(f)
 }
 placed.forEach((p,i)=>build(...p,i));
 for(let i=placed.length;i<N;i++){
   let depth=(i-placed.length)/(N-placed.length),z=-2.9-26*depth+rr(-1.5,1.5),x=(i%2?1:-1)*rr(1.25,Math.min(13,5.8+depth*9));
   build(x,z,rr(.72,2.05),rr(.63,1.09),Math.floor(rr(0,4)),i);
 }
 for(let i=0;i<(mobile?550:1150);i++){let z=rr(-28,4.4),x=rr(-14,14);if(Math.abs(x)<1.04||Math.abs(x)>5.2-z*.35)continue;grasses.push({x,z,h:rr(.1,.38),a:rr(0,TAU),s:rr(.08,.21),c:['#1b422b','#254c30','#416337','#2e5030','#547748'][Math.floor(rr(0,5))]})}
 const sorted=flowers.slice().sort((a,b)=>a.z-b.z);
 let W=0,H=0,D=1,begin=null,bloomDone=false,eyeX=0,lastFrame=0;
 const finish=Math.max(...flowers.map(f=>f.delay+f.duration));
 const walk = window.createGardenWalk(canvas, mobile ? 7.6 : 6.5);
 let eyeZ=walk.camera.z,eyeY=3.18,tilt=.15,focal=1,yaw=0;
 function resize(){D=Math.min(devicePixelRatio||1,mobile?1.3:1.5);W=innerWidth;H=innerHeight;if(canvas.width!==Math.round(W*D)||canvas.height!==Math.round(H*D)){canvas.width=Math.round(W*D);canvas.height=Math.round(H*D)}ctx.setTransform(D,0,0,D,0,0);focal=H/(2*Math.tan((mobile?60:53)*PI/360))}
 function project(x,y,z){
   const worldDepth=eyeZ-z,dy=y-eyeY,worldX=x-eyeX;
   const dz=worldDepth*Math.cos(yaw)+worldX*Math.sin(yaw);
   const dx=worldX*Math.cos(yaw)-worldDepth*Math.sin(yaw);
   let d=dz*Math.cos(tilt)-dy*Math.sin(tilt),v=dy*Math.cos(tilt)+dz*Math.sin(tilt);
   let k=focal/Math.max(.12,d);
   return [W*.5+dx*k,H*.5-v*k,k,d]
 }
 function path(points){ctx.beginPath();if(points.length<4){points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();return}let last=points[points.length-1];ctx.moveTo((last[0]+points[0][0])/2,(last[1]+points[0][1])/2);for(let i=0;i<points.length;i++){let a=points[i],b=points[(i+1)%points.length];ctx.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}ctx.closePath()}
 function shape(points,fill,stroke,line=1){path(points);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}}
 function lin(a,b,stops){if(Math.hypot(a[0]-b[0],a[1]-b[1])<.01)return stops[0][1];let g=ctx.createLinearGradient(a[0],a[1],b[0],b[1]);for(let [t,c] of stops)g.addColorStop(t,c);return g}
 function ground(){
   let top=project(0,0,-41)[1];let g=ctx.createLinearGradient(0,top,0,H);g.addColorStop(0,'#263e3100');g.addColorStop(.13,'#273d32b0');g.addColorStop(.4,'#152e25');g.addColorStop(1,'#091c15');ctx.fillStyle=g;ctx.fillRect(0,top,W,H-top);
   const l=[],r=[];for(let z=-40;z<=Math.min(6.3,eyeZ-.85);z+=.5){let width=1.03+.15*Math.sin(z*.6);l.push(project(-width,0,z));r.push(project(width,0,z))}
   shape(l.concat(r.reverse()),lin([0,top],[0,H],[[0,'#4c4d3a'],[.52,'#5b4b36'],[1,'#392a23']]));
   // A granular, softly lit gravel path, fixed to world coordinates.
   for(let i=0;i<460;i++){let z=-40+(i*15.781%45),x=-.98+(i*11.831%1.96),p=project(x,.008,z);if(z>eyeZ-.8||p[3]<.25||p[0]<0||p[0]>W||p[1]>H)continue;ctx.fillStyle=i%3?'#edd7ad18':'#131d154d';ctx.beginPath();ctx.ellipse(p[0],p[1],Math.max(.5,p[2]*.014),Math.max(.3,p[2]*.006),0,0,TAU);ctx.fill()}
 }
 function leaf(f,l,center,wind){
  let x=f.x+f.bend*l.t*l.t+wind*l.t,z=f.z,y=f.h*l.t,a=l.a;
  let left=[],right=[],mid=[];
  for(let j=0;j<=9;j++){
    let t=j/9,w=l.w*Math.pow(Math.sin(PI*t),.83),rad=l.len*t,cx=x+Math.cos(a)*rad,cz=z+Math.sin(a)*rad,cy=y+l.len*(.70*Math.sin(t*2.45)-.24*t*t);
    left.push(project(cx-Math.sin(a)*w,cy-.035*Math.sin(PI*t),cz+Math.cos(a)*w));
    right.push(project(cx+Math.sin(a)*w,cy-.065*Math.sin(PI*t),cz-Math.cos(a)*w));
    mid.push(project(cx,cy+.015*Math.sin(PI*t),cz))
  }
  let g=lin(left[4],right[4],[[0,'#142e19'],[.42,'#587d38'],[.52,'#77904a'],[1,'#24482c']]);
  shape(left.concat(right.reverse()),g,'#182b1b33',.4);
  ctx.strokeStyle='#a6c36960';ctx.lineWidth=.55;ctx.beginPath();mid.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
 }
 function point(f,p,u,t,bloom,wind){
  let sin=Math.max(0,Math.sin(PI*t)),a=p.a+p.twist*t*bloom;
  let rc=.024+.145*Math.pow(sin,.81)+.016*t-.031*u*u*sin;
  let yc=.06+t*.94*p.length;
  let wc=.093*Math.pow(sin,.76)*(p.outer?1.07:.9);
  let ro=(.035+.90*Math.pow(t,.88))*p.length*(p.outer?1.04:.91);
  let yo=(.10+.64*Math.sin(t*2.48)-.43*Math.pow(t,3.5))*p.height-.105*Math.pow(Math.abs(u),1.6)*sin+.018*Math.sin(t*40+u*4)*Math.pow(Math.abs(u),3)*sin;
  let wo=(p.outer?.288:.236)*Math.pow(sin,.72)*(1-.16*t)*p.height;
  let radial=mix(rc,ro,bloom),y=mix(yc,yo,bloom),w=mix(wc,wo,bloom),side=u*w;
  let lx=(Math.cos(a)*radial-Math.sin(a)*side)*f.s,ly=y*f.s,lz=(Math.sin(a)*radial+Math.cos(a)*side)*f.s;
  return [f.x+f.bend+wind+lx*Math.cos(f.tilt)-ly*Math.sin(f.tilt),f.h+ly*Math.cos(f.tilt)+lx*Math.sin(f.tilt),f.z+lz]
 }
 function drawPetal(f,p,bloom,wind,detail){
  const points=[],mid=[],left=[],right=[];for(let i=0;i<=13;i++){let t=i/13;left.push(project(...point(f,p,-1,t,bloom,wind)));right.push(project(...point(f,p,1,t,bloom,wind)));mid.push(project(...point(f,p,0,t,bloom,wind)))}
  const c=colorSets[f.type];const a=left[6],b=right[6];let center=p.outer?c.mid:c.deep;
  let gr=lin(a,b,[[0,c.edge],[.12,c.edge],[.35,c.mid],[.50,center],[.65,c.mid],[.88,c.edge],[1,c.edge]]);
  let outline=left.concat(right.reverse());path(outline);ctx.fillStyle=gr;ctx.fill();
  ctx.save();ctx.clip();let minX=Math.min(...outline.map(q=>q[0])),maxX=Math.max(...outline.map(q=>q[0])),minY=Math.min(...outline.map(q=>q[1])),maxY=Math.max(...outline.map(q=>q[1]));
  let throat=lin(mid[0],mid[13],[[0,c.base],[.09,c.base+'88'],[.22,'#ffffff00'],[.80,'#ffffff08'],[1,'#fff7e85a']]);ctx.fillStyle=throat;ctx.fillRect(minX,minY,maxX-minX,maxY-minY);
  let shade=lin(mid[0],mid[13],[[0,'#31452750'],[.24,'#33223b00'],[.60,'#fff9f01a'],[1,'#542b4520']]);ctx.fillStyle=shade;ctx.fillRect(minX,minY,maxX-minX,maxY-minY);
  if(detail>52){
   // Narrow longitudinal veins follow the actual curved petal surface.
   for(let v=-.72;v<.8;v+=(detail>95?.24:.48)){ctx.beginPath();for(let j=1;j<=12;j++){let t=j/13,q=project(...point(f,p,v*Math.sin(PI*t),t,bloom,wind));j===1?ctx.moveTo(q[0],q[1]):ctx.lineTo(q[0],q[1])}ctx.strokeStyle=v===0?'#fff4ee65':'#b34c6c30';ctx.lineWidth=Math.max(.32,detail*.006);ctx.stroke()}
   if(f.type!==2||p.outer)for(let s of p.spots.slice(0,detail>95?26:8)){let q=project(...point(f,p,s.u,s.t,bloom,wind));let radius=Math.max(.33,s.size*q[2]*f.s);ctx.fillStyle=c.spot+(f.type===2?'69':'99');ctx.beginPath();ctx.ellipse(q[0],q[1],radius*.81,radius*1.22,.27,0,TAU);ctx.fill()}
  }
  if(bloom<.65){ctx.globalAlpha=(.65-bloom)*.48;ctx.fillStyle=lin(mid[0],mid[13],[[0,'#759c57'],[.35,'#a3b77d'],[1,'#f6cfc7']]);ctx.fillRect(minX,minY,maxX-minX,maxY-minY);ctx.globalAlpha=1}ctx.restore();
  ctx.strokeStyle='#ffe9dc38';ctx.lineWidth=.45;path(outline);ctx.stroke();
 }
 function drawFlower(f,t){
  let e=begin===null?-1:(t-begin)/1000,p=clamp((e-f.delay)/f.duration,0,1),b=p*p*(3-2*p),wind=(Math.sin(t*.00082+f.phase)+.27*Math.sin(t*.0017+f.phase))*f.h*.037;
  let base=project(f.x,0,f.z),top=project(f.x+f.bend+wind,f.h,f.z);
  if(f.z>eyeZ-1.05||top[3]<1||top[0]<-140||top[0]>W+140||base[1]<-90)return;
  ctx.globalAlpha=clamp(1-(Math.max(0,-f.z-5))*.016,.6,1);
  let g=lin([base[0]-2,base[1]],[base[0]+2,base[1]],[[0,'#234b28'],[.48,'#82a54e'],[1,'#294a2a']]);ctx.strokeStyle=g;ctx.lineWidth=Math.max(1,top[2]*.041*f.s);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(base[0],base[1]);let c=project(f.x+f.bend*.25+wind*.4,f.h*.52,f.z);ctx.quadraticCurveTo(c[0],c[1],top[0],top[1]);ctx.stroke();
  for(let l of f.leaves)leaf(f,l,top,wind);
  let petals=f.petals.map(p=>({p,depth:point(f,p,0,.63,b,wind)[2]})).sort((a,b)=>a.depth-b.depth);
  // The petals away from the viewer, followed by stamens, then the nearer petals.
  let detail=top[2]*f.s;
  for(let k=0;k<3;k++)drawPetal(f,petals[k].p,b,wind,detail);
  if(b>.23){
   ctx.globalAlpha=clamp((b-.23)*2.3,0,1);const center=project(f.x+f.bend+wind,f.h+.07*f.s,f.z);
   for(let j=0;j<6;j++){let a=f.rot+j*TAU/6,q=project(f.x+f.bend+wind+Math.cos(a)*.27*f.s*b,f.h+(.65+.07*Math.sin(j*3))*f.s,f.z+Math.sin(a)*.27*f.s*b);ctx.strokeStyle='#c7d283';ctx.lineWidth=Math.max(.7,q[2]*.011);ctx.beginPath();ctx.moveTo(center[0],center[1]);ctx.quadraticCurveTo(mix(center[0],q[0],.25),mix(center[1],q[1],.58),q[0],q[1]);ctx.stroke();ctx.fillStyle='#b77539';ctx.beginPath();ctx.ellipse(q[0],q[1],Math.max(1.2,q[2]*.049*f.s),Math.max(.8,q[2]*.019*f.s),a*.45,0,TAU);ctx.fill();ctx.fillStyle='#e6ad5f';ctx.beginPath();ctx.ellipse(q[0]-.45,q[1]-.6,Math.max(.6,q[2]*.027*f.s),Math.max(.45,q[2]*.009*f.s),a*.45,0,TAU);ctx.fill();}
   let q=project(f.x+f.bend+wind,f.h+.82*f.s,f.z);ctx.strokeStyle='#b9cf78';ctx.lineWidth=Math.max(.9,q[2]*.014);ctx.beginPath();ctx.moveTo(center[0],center[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();ctx.fillStyle='#d8da92';ctx.beginPath();ctx.ellipse(q[0],q[1],q[2]*.035*f.s,q[2]*.021*f.s,0,0,TAU);ctx.fill();ctx.globalAlpha=1;
  }
  for(let k=3;k<6;k++)drawPetal(f,petals[k].p,b,wind,detail);
  ctx.globalAlpha=1;
 }
 function draw(t){
  requestAnimationFrame(draw);let chapter=document.body.dataset.scene;if(chapter!=='0'&&chapter!=='3'&&chapter!==undefined)return;
  if(t-lastFrame<34)return;lastFrame=t;resize();ctx.clearRect(0,0,W,H);walk.update(t);
  const camera = walk.camera;
  eyeX += ((camera.active ? 0 : Math.sin(t * .0001) * .16) - eyeX) * .08;
  eyeZ = camera.z;
  eyeY = camera.active ? camera.y : 3.18;
  tilt = camera.active ? camera.pitch : .15;
  yaw = camera.active ? camera.yaw : 0;
  ground();
  ctx.lineCap='round';
  for(let g of grasses){if(g.z>eyeZ-.65)continue;let a=project(g.x,0,g.z),b=project(g.x+Math.cos(g.a)*g.s,g.h,g.z+Math.sin(g.a)*g.s);if(a[3]<.4||a[0]<0||a[0]>W||a[1]>H+30)continue;ctx.strokeStyle=g.c;ctx.lineWidth=Math.max(.5,a[2]*.012);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.quadraticCurveTo(a[0],(a[1]+b[1])*.5,b[0],b[1]);ctx.stroke()}
  for(let j=0;j<11;j++)for(let s of [-1,1]){let z=-j*2.6+1.3,p=project(s*1.12,.4,z),q=project(s*1.12,0,z);if(z>eyeZ-.65||p[3]<.4)continue;ctx.strokeStyle='#412f23';ctx.lineWidth=Math.max(1,p[2]*.022);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();let rad=Math.max(3,p[2]*.15),g=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],rad);g.addColorStop(0,'#ffe1a5');g.addColorStop(.2,'#f6b75d98');g.addColorStop(1,'#f5ac4400');ctx.fillStyle=g;ctx.fillRect(p[0]-rad,p[1]-rad,rad*2,rad*2)}
  for(let f of sorted)drawFlower(f,t);
  if(begin!==null&&(t-begin)/1000>=finish&&!bloomDone){bloomDone=true;window.dispatchEvent(new Event('garden-bloomed'))}
 }
 window.LilyGarden={total:N,start(){if(begin===null){begin=performance.now();bloomDone=false}},reset(){begin=performance.now();bloomDone=false},progress(){let elapsed=begin===null?-1:(performance.now()-begin)/1000;return flowers.filter(f=>elapsed>=f.delay+f.duration).length},setWalking: walk.setActive,finish(){begin=performance.now()-(finish+1)*1000;bloomDone=true}};
 requestAnimationFrame(draw);
};
