'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const TAU=Math.PI*2,rand=(a,b)=>a+Math.random()*(b-a);
let current=0,started=false,gardenView=null;
const scenes=$$('.scene'),chapters=$$('.chapter');
const finaleChapter=scenes.length-1;
document.body.dataset.scene='0';
const canvas=$('#sky'),ctx=canvas.getContext('2d');
let W=0,H=0,D=1,skyStars=[],shoots=[],particles=[],rockets=[],last=0,showUntil=0,fireTimer=0,lanternTimer=0;
let sparkCount=0;
const colors=['#ffb83f','#ff69ae','#ffdb82','#ff4e83','#71d7ff','#b88bff','#ff963e','#fce7b9'];
function resizeSky(){
 D=Math.min(devicePixelRatio||1,1.65);W=innerWidth;H=innerHeight;canvas.width=W*D;canvas.height=H*D;ctx.setTransform(D,0,0,D,0,0);
 skyStars=Array.from({length:Math.ceil(W*H/4000)},()=>({x:Math.random()*W,y:Math.random()*H*.94,r:rand(.4,1.45),a:rand(.2,.85),phase:rand(0,TAU),tone:colors[Math.floor(rand(0,colors.length))]}));
}
window.addEventListener('resize',resizeSky);resizeSky();
function glow(x,y,r,c){
 let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}
function fireRocket(x=rand(W*.08,W*.92),y=rand(H*.10,H*.44),color=colors[Math.floor(rand(0,colors.length))],kind=Math.floor(rand(0,4))){
 const startX=x+rand(-W*.16,W*.16),startY=H*.94;
 rockets.push({x:startX,y:startY,sx:startX,sy:startY,tx:x,ty:y,life:0,duration:rand(.65,1.25),color,kind,trail:[]})
}
function burst(x,y,color,kind){
 if (soundEnabled) fireworkSound.play(x / Math.max(1, W));
 let count=kind===2?100:kind===1?140:170, size=rand(75,Math.min(W,H)*.24);
 if(W<500){count=Math.round(count*.76);size=rand(45,100)}
 for(let i=0;i<count;i++){
  let a=kind===1?TAU*i/count:rand(0,TAU),speed=kind===1?size*1.38:rand(size*.28,size*1.8),vx=Math.cos(a)*speed,vy=Math.sin(a)*speed;
  if(kind===2){let t=TAU*i/count;vx=16*Math.pow(Math.sin(t),3)*size*.085;vy=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*size*.085;}
  particles.push({x,y,vx,vy,life:rand(.85,1.78),max:1.78,color:Math.random()<.23?'#fff4de':color,r:rand(.7,1.9),trail:[],twinkle:Math.random()<.35});
 }
 for(let i=0;i<18;i++){particles.push({x,y,vx:rand(-25,25),vy:rand(-25,25),life:rand(.2,.65),max:.65,color:'#fff8e6',r:2.0,trail:[],twinkle:true})}
 sparkCount++;
}
function fireworks(duration=12,immediate=true){showUntil=Math.max(showUntil,performance.now()+duration*1000);if(immediate){fireRocket(W*.53,H*.22,'#f4d48a',1);fireRocket(W*.24,H*.30,'#ffacc9',0);setTimeout(()=>fireRocket(W*.78,H*.21,'#c9bbff',1),260);setTimeout(()=>fireRocket(W*.57,H*.31,'#ffb0ca',2),580)}}
function backdrop(t){
 let g=ctx.createLinearGradient(0,0,0,H);
 if(current===0||current===finaleChapter){g.addColorStop(0,'#050a19');g.addColorStop(.45,'#14253a');g.addColorStop(.72,'#4e3d4e');g.addColorStop(1,'#0a201e')}
 else if(current===2){g.addColorStop(0,'#03050f');g.addColorStop(.52,'#151425');g.addColorStop(1,'#322322')}
 else {g.addColorStop(0,'#080a1a');g.addColorStop(.55,'#182439');g.addColorStop(1,'#0f1320')}
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 glow(W*.72,H*.32,Math.max(W,H)*.49,'#b09abb17');
 glow(W*.40,H*.57,W*.42,'#ca827b21');
 if(current===0||current===finaleChapter){
  // Soft moonlit clouds and a layered distant horizon, all drawn procedurally.
  for(let j=0;j<3;j++){let x=W*(.12+.38*j)+Math.sin(t*.055+j)*13,y=H*(.26+.10*j);ctx.save();ctx.translate(x,y);ctx.scale(1,.19);glow(0,0,W*.28,'#bda0c015');ctx.restore()}
  const moonX=W*.79,moonY=H*.17,moonR=Math.min(W,H)*.047;
  glow(moonX,moonY,moonR*4.6,'#efcfaa24');glow(moonX,moonY,moonR*2.0,'#fff0ca29');
  ctx.fillStyle='#f8e2bb';ctx.beginPath();ctx.arc(moonX,moonY,moonR,0,TAU);ctx.fill();
  ctx.save();ctx.clip();for(let j=0;j<8;j++){let a=j*2.4,rr=moonR*(.13+(j%3)*.12);glow(moonX+Math.cos(a)*moonR*.5,moonY+Math.sin(a)*moonR*.6,rr,'#9b9b8d19')}ctx.restore();
  for(let l=0;l<3;l++){let y=H*(.56+l*.07);ctx.fillStyle=['#243641','#1a3435','#132c2b'][l];ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W+10;x+=10){let yy=y+Math.sin(x/W*9.8+l*4)*H*.045+Math.sin(x/W*21+l)*H*.025+Math.sin(x/W*38)*H*.012;ctx.lineTo(x,yy)}ctx.lineTo(W,H);ctx.fill()}
  // Tiny forest silhouettes at the horizon.
  ctx.fillStyle='#102525';for(let i=0;i<85;i++){let x=(i*73.09)%W,y=H*.67+Math.sin(i*.72)*H*.025,h=12+(i*17%28);ctx.beginPath();ctx.moveTo(x-h*.28,y);ctx.lineTo(x,y-h);ctx.lineTo(x+h*.26,y);ctx.fill()}
 }
 if(current===2)return;
 for(const s of skyStars){let a=s.a*(.76+.24*Math.sin(t*.9+s.phase));if((current===0||current===finaleChapter)&&s.y>H*.57)continue;ctx.globalAlpha=a;ctx.fillStyle=s.tone;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.fill();if(s.r>1.25){ctx.fillRect(s.x-2.3,s.y-.3,4.6,.6);ctx.fillRect(s.x-.3,s.y-2.3,.6,4.6)}}ctx.globalAlpha=1;
}
function skyFrame(time){
 requestAnimationFrame(skyFrame);
 let dt=Math.min((time-(last||time))/1000,.15);last=time;let t=time*.001;
 backdrop(t);
 if(time<showUntil&&time>fireTimer&&(current===0||current===finaleChapter)){fireRocket();if(Math.random()<.42)fireRocket();fireTimer=time+rand(620,1010)}
 if(current===2)shoots=[];
 if(current!==2&&Math.random()<dt*.16)shoots.push({x:rand(W*.25,W*.92),y:rand(5,H*.28),life:0});
 for(let i=shoots.length-1;i>=0;i--){let s=shoots[i];s.life+=dt;if(s.life>1.5){shoots.splice(i,1);continue}let x=s.x-s.life*145,y=s.y+s.life*90,grad=ctx.createLinearGradient(x,y,x+90,y-56);grad.addColorStop(0,'#fff5dc');grad.addColorStop(1,'transparent');ctx.strokeStyle=grad;ctx.lineWidth=1.2;ctx.globalAlpha=Math.sin(s.life/1.5*Math.PI);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+90,y-56);ctx.stroke();ctx.globalAlpha=1}
 if(current===0||current===finaleChapter){
  ctx.globalCompositeOperation='lighter';
  for(let i=rockets.length-1;i>=0;i--){let r=rockets[i];r.life+=dt;let p=Math.min(1,r.life/r.duration);r.x=r.sx+(r.tx-r.sx)*p;r.y=r.sy+(r.ty-r.sy)*(1-Math.pow(1-p,1.45));r.trail.push([r.x,r.y]);if(r.trail.length>14)r.trail.shift();ctx.strokeStyle=r.color;ctx.lineWidth=1.7;for(let j=1;j<r.trail.length;j++){ctx.globalAlpha=j/r.trail.length*.65;ctx.beginPath();ctx.moveTo(...r.trail[j-1]);ctx.lineTo(...r.trail[j]);ctx.stroke()}ctx.globalAlpha=1;glow(r.x,r.y,10,r.color+'77');if(p>=1){burst(r.tx,r.ty,r.color,r.kind);rockets.splice(i,1)}}
  for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.life-=dt;if(p.life<=0){particles.splice(i,1);continue}p.trail.push([p.x,p.y]);if(p.trail.length>6)p.trail.shift();p.vx*=Math.pow(.78,dt);p.vy=p.vy*Math.pow(.78,dt)+dt*35;p.x+=p.vx*dt;p.y+=p.vy*dt;let a=Math.min(1,p.life/.66)*(p.twinkle?.6+.4*Math.sin(time*.03+i):1);ctx.strokeStyle=p.color;ctx.lineWidth=p.r*.75;ctx.globalAlpha=a*.36;ctx.beginPath();if(p.trail.length)ctx.moveTo(...p.trail[0]);for(let tr of p.trail)ctx.lineTo(...tr);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.globalAlpha=a;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill()}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 } else {particles=[];rockets=[];}
}
requestAnimationFrame(skyFrame);
function openGarden(withFireworks=true){
 if(!started){started=true;$('#intro').hidden=true;$('#gardenIn').hidden=false;window.LilyGarden?.start();if(withFireworks)fireworks(15);}
}
function go(n){
 n=Math.max(0,Math.min(scenes.length-1,n));current=n;document.body.dataset.scene=String(n);
 if (n === 0 || n === finaleChapter) startSiteSound(false);
 scenes.forEach((s,i)=>{s.classList.toggle('active',i===n);s.inert=i!==n;});
 chapters.forEach((b,i)=>{b.classList.toggle('selected',i===n);if(i===n)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 $('#prevChapter').disabled=n===0;$('#nextChapter').disabled=n===finaleChapter;
 if(n===0){openGarden()}
 if(n===2){seedLanterns()}
 if(n!==2){clearInterval(lanternTimer);lanternTimer=0;$('#lanternField').replaceChildren()}
 if(n===finaleChapter){window.LilyGarden?.finish();fireworks(26);}
}
scenes.forEach((s,i)=>s.inert=i!==0);
$('#prevChapter').disabled=true;
$('#begin').addEventListener('click',()=>{openGarden();startSiteSound();});
$('#prevChapter').addEventListener('click',()=>go(current-1));$('#nextChapter').addEventListener('click',()=>go(current+1));
chapters.forEach(b=>b.addEventListener('click',()=>go(Number(b.dataset.go))));
$('#replayBloom').addEventListener('click',()=>{window.LilyGarden?.reset();fireworks(12)});
$('#fireworksBtn').addEventListener('click',()=>fireworks(18));
const viewOverlay = $('#gardenView');
const walkControls = $('#walkControls');
const exitView = $('#exitGardenView');
let returnFocus = null;

function enterGardenView(mode, trigger) {
  returnFocus = trigger;
  if (mode === 'fireworks') {
    openGarden(false);
    window.LilyGarden?.finish();
    document.body.dataset.scene = '0';
    fireworks(25);
  }
  gardenView = mode;
  document.body.dataset.gardenView = mode;
  window.LilyGarden?.setWalking(mode === 'walk');
  $('main').inert = true;
  $('.chapterbar').inert = true;
  $('.topbar').inert = true;
  viewOverlay.hidden = false;
  walkControls.hidden = mode !== 'walk';
  exitView.focus();
}

function exitGardenView() {
  if (!gardenView) return;
  window.LilyGarden?.setWalking(false);
  gardenView = null;
  delete document.body.dataset.gardenView;
  document.body.dataset.scene = String(current);
  $('main').inert = false;
  $('.chapterbar').inert = false;
  $('.topbar').inert = false;
  viewOverlay.hidden = true;
  returnFocus?.focus();
}

$('#toggleView').addEventListener('click', event => enterGardenView('walk', event.currentTarget));
exitView.addEventListener('click', exitGardenView);
window.addEventListener('garden-bloomed', () => { if (current === 0) fireworks(15); });
const music = $('#music');
const musicButton = $('#musicBtn');
music.volume = .46;
let soundEnabled = false;
let manuallyMuted = false;

function updateSoundButton() {
  musicButton.classList.toggle('active', soundEnabled);
  musicButton.title = soundEnabled ? 'Mute sound' : 'Enable sound';
  musicButton.setAttribute('aria-label', musicButton.title);
  musicButton.setAttribute('aria-pressed', String(soundEnabled));
}

function startSiteSound(withMusic = true) {
  if (manuallyMuted) return;
  fireworkSound.unlock();
  fireworkSound.setMuted(false);
  soundEnabled = true;
  updateSoundButton();
  if (withMusic) music.play().catch(() => {});
}

musicButton.addEventListener('click', () => {
  if (!soundEnabled) {
    manuallyMuted = false;
    startSiteSound();
    return;
  }
  manuallyMuted = true;
  soundEnabled = false;
  music.pause();
  fireworkSound.setMuted(true);
  updateSoundButton();
});

updateSoundButton();
document.addEventListener('click', event => {
  // Unlock in the initiating gesture, before the first rocket reaches its burst.
  if (event.target.closest('#fireworksBtn, #finalFireworks, #replayBloom')) {
    startSiteSound(false);
  }
}, { capture: true });
$('#restart').addEventListener('click',()=>go(0));
$('#finalFireworks').addEventListener('click', event => enterGardenView('fireworks', event.currentTarget));
// The 365 letters are all immediately visible and readable. No dates or locks.
for(let i=0;i<48;i++){let p=document.createElement('div');p.className='paper';Object.assign(p.style,{left:rand(2,79)+'%',bottom:rand(1,68)+'%',width:rand(27,52)+'px',height:rand(22,36)+'px',transform:'rotate('+rand(-55,55)+'deg)'});$('#papers').append(p)}
const dialog=$('#noteDialog'),letterGrid=$('#letterGrid'),fragment=document.createDocumentFragment();
LOVE_LETTERS.forEach((body,i)=>{
 const article=document.createElement('article');article.className='love-letter';article.id='love-letter-'+(i+1);
 const number=document.createElement('h4');number.className='letter-number';number.textContent='Letter '+String(i+1).padStart(3,'0');
 const greeting=document.createElement('p');greeting.className='letter-greeting';greeting.textContent='My dear Wimuuu,';
 const message=document.createElement('p');message.className='letter-body';message.textContent=body;
 const signature=document.createElement('p');signature.className='letter-signature';signature.textContent='With love, Kaveesh';
 article.append(number,greeting,message,signature);fragment.append(article);
});
letterGrid.append(fragment);
let selectedLetter=1;
function showLetter(n){
 selectedLetter=Math.max(1,Math.min(LOVE_LETTERS.length,Math.round(n)||1));
 $('#noteDay').textContent='LETTER '+String(selectedLetter).padStart(3,'0')+' OF 365';
 $('#noteText').textContent=LOVE_LETTERS[selectedLetter-1];
 $('#letterPrev').disabled=selectedLetter===1;$('#letterNext').disabled=selectedLetter===LOVE_LETTERS.length;
 if(!dialog.open)dialog.showModal();
}
$('#randomLetter').addEventListener('click',()=>showLetter(1+Math.floor(Math.random()*LOVE_LETTERS.length)));
$('#letterPrev').addEventListener('click',()=>showLetter(selectedLetter-1));$('#letterNext').addEventListener('click',()=>showLetter(selectedLetter+1));
$('#letterJump').addEventListener('submit',e=>{
 e.preventDefault();const number=Math.max(1,Math.min(365,Math.round(Number($('#letterNumber').value))||1));$('#letterNumber').value=number;
 const target=document.getElementById('love-letter-'+number);$$('.love-letter.highlighted').forEach(x=>x.classList.remove('highlighted'));target.classList.add('highlighted');
 letterGrid.scrollTo({top:target.offsetTop-8,behavior:'smooth'});
});
dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
// A continuous, text-free field of glowing lanterns. Click the sky to release more.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
function lantern(preset=false,x=null){
 const field=$('#lanternField');if(field.childElementCount>155)field.firstElementChild?.remove();
 const l=document.createElement('span');l.className='lantern';const lifespan=rand(19,37),size=Math.pow(Math.random(),2.05)*1.35+.19;
 l.style.left=(x===null?rand(-3,103):Math.max(2,Math.min(98,x+rand(-7,7))))+'%';
 l.style.setProperty('--life',lifespan+'s');l.style.setProperty('--drift',rand(-160,160)+'px');l.style.setProperty('--scale',size);
 l.style.setProperty('--still',rand(4,91)+'%');l.style.setProperty('--turn',rand(-10,10)+'deg');
 l.style.setProperty('--light',Math.random()<.17?'#f7b6a2':Math.random()<.4?'#ffdc9a':'#ffc56d');
 if(preset)l.style.animationDelay=-rand(1,lifespan*.91)+'s';
 field.append(l);l.addEventListener('animationend',()=>{if(!reducedMotion)l.remove()},{once:true});
}
function seedLanterns(){
 if(lanternTimer)return;let field=$('#lanternField');if(field.childElementCount)return;
 const count=matchMedia('(max-width:760px)').matches?54:90;
 for(let i=0;i<count;i++)lantern(true);
 if(!reducedMotion)lanternTimer=setInterval(()=>{lantern();lantern();if(Math.random()>.45)lantern()},680);
}
$('#lanternSky').addEventListener('click',e=>{const x=e.detail?e.clientX/innerWidth*100:null;for(let i=0;i<5;i++)lantern(false,x);});
document.addEventListener('keydown',e=>{if(gardenView){if(e.key==='Escape')exitGardenView();return;}if(e.target.matches('input,textarea,button')||dialog.open)return;if(e.key==='ArrowRight')go(current+1);if(e.key==='ArrowLeft')go(current-1)});
