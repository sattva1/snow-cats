{
'use strict';
/* ───────── common ───────── */
const G=1500, W=5200, DX=4, N=W/DX+1, H=1/120, S=1.2, TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const hyp=Math.hypot, sin=Math.sin, cos=Math.cos, abs=Math.abs, pick=a=>a[Math.random()*a.length|0];
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const $=id=>document.getElementById(id);
const cv=$('game'), g=cv.getContext('2d',{alpha:false}), scv=document.createElement('canvas'), sg=scv.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let time=0;

/* ───────── sound: fully synthesized ───────── */
const snd={ac:null,on:true,out:null,buf:null,
  init(){
    if(this.ac){this.ac.resume&&this.ac.resume();return}
    const A=window.AudioContext||window.webkitAudioContext; if(!A)return;
    try{
      const a=this.ac=new A(); this.out=a.createGain(); this.out.gain.value=this.on?.9:0; this.out.connect(a.destination);
      const b=this.buf=a.createBuffer(1,a.sampleRate*2,a.sampleRate), d=b.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      const w=a.createBufferSource(); w.buffer=b; w.loop=true; const f=a.createBiquadFilter(); f.type='bandpass'; f.frequency.value=420; f.Q.value=.7;
      const v=a.createGain(); v.gain.value=.022; const l=a.createOscillator(), lg=a.createGain(); l.frequency.value=.09; lg.gain.value=220; l.connect(lg); lg.connect(f.frequency); l.start();
      w.connect(f); f.connect(v); v.connect(this.out); w.start(); a.resume&&a.resume();
    }catch(e){this.ac=null}
  },
  set(on){this.on=on; if(this.out)this.out.gain.value=on?.9:0},
  ok(){return this.ac&&this.on&&this.ac.state==='running'},
  noise(dur,f0,f1,vol,q=1,type='bandpass',del=0){
    if(!this.ok())return; const a=this.ac,t=a.currentTime+del,s=a.createBufferSource(); s.buffer=this.buf;
    const f=a.createBiquadFilter(),v=a.createGain(); f.type=type; f.Q.value=q; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+dur);
    v.gain.setValueAtTime(.0001,t); v.gain.linearRampToValueAtTime(vol,t+Math.min(.012,dur*.2)); v.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(f); f.connect(v); v.connect(this.out); s.start(t,Math.random()*1.4,dur+.05);
  },
  tone(f0,f1,dur,vol,type='sine',del=0){
    if(!this.ok())return; const a=this.ac,t=a.currentTime+del,o=a.createOscillator(),v=a.createGain(); o.type=type;
    o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+dur);
    v.gain.setValueAtTime(.0001,t); v.gain.linearRampToValueAtTime(vol,t+.008); v.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(v); v.connect(this.out); o.start(t); o.stop(t+dur+.02);
  },
  meow(p=1,kind=0){
    if(!this.ok())return; const a=this.ac,t=a.currentTime,d=kind===1?.22:kind===2?.62:.42,o=a.createOscillator(),o2=a.createOscillator(),v=a.createGain();
    o.type='sawtooth'; o2.type='triangle'; const k=p*rnd(.94,1.08);
    for(const q of[o,o2]){q.frequency.setValueAtTime(470*k,t); q.frequency.linearRampToValueAtTime((kind===1?980:760)*k,t+d*.35); q.frequency.linearRampToValueAtTime((kind===2?330:430)*k,t+d)}
    const f=a.createBiquadFilter(),f2=a.createBiquadFilter(); f.type=f2.type='bandpass'; f.Q.value=3; f2.Q.value=5;
    f.frequency.setValueAtTime(750,t); f.frequency.linearRampToValueAtTime(1500,t+d*.4); f.frequency.linearRampToValueAtTime(700,t+d);
    f2.frequency.setValueAtTime(2600,t); f2.frequency.linearRampToValueAtTime(3300,t+d*.4); f2.frequency.linearRampToValueAtTime(2100,t+d);
    v.gain.setValueAtTime(.0001,t); v.gain.linearRampToValueAtTime(.3,t+.05); v.gain.setValueAtTime(.28,t+d*.6); v.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(f); o.connect(f2); o2.connect(f); f.connect(v); f2.connect(v); v.connect(this.out); o.start(t); o2.start(t); o.stop(t+d); o2.stop(t+d);
  },
  purr(){for(let i=0;i<22;i++)this.noise(.035,190,120,.35,1.5,'bandpass',i*.042)},
  crunch(v=1){this.noise(.07,rnd(1500,2600),rnd(700,1100),.13*v,1.4)},
  poof(v=1){this.noise(.28,1300,260,.5*v,.7,'lowpass'); this.tone(150,55,.16,.35*v)},
  whoosh(v=1){this.noise(.3,500,1700,.16*v,1.2)},
  splat(){this.noise(.4,2200,300,.8,.6,'lowpass'); this.tone(110,40,.25,.6)},
  wipe(){this.noise(.09,rnd(2300,3000),rnd(1700,2100),.07,3)},
  bell(n,del=0){this.tone(n,n*.998,.9,.13,'sine',del); this.tone(n*2.76,n*2.75,.3,.035,'sine',del)},
  win(){[784,988,1175,1568].forEach((n,i)=>this.bell(n,i*.11))},
  thud(){this.tone(170,60,.14,.4); this.noise(.1,500,200,.2)}
};

/* ───────── terrain and snow ───────── */
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const MAP={hills:[],kicks:[],flip:0,ph:0,am:1,home:352,dir:1,start:930,pylons:[],spans:[],firs:[]};
const fx=x=>MAP.flip?W-x:x;
function rawLand(x){ // height (up) in unmirrored coordinates
  let h=0,f=1; for(const q of MAP.hills){if(x<q.a||x>q.d+3)continue; h=Math.max(h,x<q.b?lerp(q.ha,q.h,ease((x-q.a)/(q.b-q.a))):x<=q.c?q.h:lerp(q.hd,q.h,1-ease((x-q.c)/(q.d-q.c)))); f=Math.min(f,ease((x<q.b?q.b-x:x>q.c?x-q.c:0)/170))}
  for(const k of MAP.kicks){const u=(x-k.x)/k.w; if(abs(u)<4)h+=k.h*Math.exp(-u*u)}
  return h+f*MAP.am*(5*sin(x/90+MAP.ph)+3*sin(x/37+MAP.ph*2));
}
const land=x=>-rawLand(fx(x));
const DEEP=66;
const base=new Float32Array(N), snow=new Float32Array(N), want=new Float32Array(N);
function surfAt(x){const f=clamp(x/DX,0,N-1.001),i=f|0,t=f-i; return (base[i]-snow[i])*(1-t)+(base[i+1]-snow[i+1])*t}
const slopeAt=x=>(surfAt(x+9)-surfAt(x-9))/18;
function addSnow(x,vol,spread=10){
  const a=clamp(Math.round((x-spread)/DX),0,N-1), b=clamp(Math.round((x+spread)/DX),0,N-1), k=vol/((b-a+1)*DX);
  for(let i=a;i<=b;i++)snow[i]+=k;
}
function dig(x,rad,depth){ // scoops a dent out of the snow, returns the removed area
  let got=0; const a=clamp(Math.ceil((x-rad)/DX),0,N-1), b=clamp(Math.floor((x+rad)/DX),0,N-1);
  for(let i=a;i<=b;i++){const u=(i*DX-x)/rad, d=Math.min(Math.max(0,snow[i]-9),depth*(1-u*u)); snow[i]-=d; got+=d*DX}
  return got;
}
let relaxDir=0;
function stepSnow(){
  relaxDir^=1; const lim=DX*1.12;
  for(let k=1;k<N;k++){
    const i=relaxDir?k:N-k, j=i-1, a=base[j]-snow[j], b=base[i]-snow[i], d=b-a; // y points down: d>0 means j is higher
    if(d>lim){const m=Math.min((d-lim)*.3,snow[j]); snow[j]-=m; snow[i]+=m}
    else if(d<-lim){const m=Math.min((-d-lim)*.3,snow[i]); snow[i]-=m; snow[j]+=m}
    else {const m=d*.004; if(m>0?snow[j]>m:snow[i]>-m){snow[j]-=m; snow[i]+=m}}
  }
  for(let i=0;i<N;i++){const d=want[i]-snow[i]; snow[i]+=d>0?Math.min(d*.0006,.013):d*.0009}
  for(const b of boxes)for(let i=0;i<b.n;i++){const c=b.sn[i]; b.sn[i]+=(b.cap*(.75+.25*sin(i*.9))-c)*(c<b.cap?.0005:.02)}
}

/* ───────── walls and swinging platforms ───────── */
const boxes=[];
function cableY(x){for(const p of MAP.spans)if(x>=p[0]&&x<=p[2]){const t=(x-p[0])/(p[2]-p[0]); return lerp(p[1],p[3],t)+4*(p[2]-p[0])*.06*t*(1-t)} return -520}
function mkBox(o){o.n=Math.ceil(o.w/6)+1; o.sn=new Float32Array(o.n).fill(o.cap); o.vx=o.vy=0; o.marks=[]; boxes.push(o); return o}
/* — random map: hills, kickers, flats with walls and platforms — */
function gen(seed){
  for(let i=0;i<40;i++){layout(seed+i*7717); const P=boxes.filter(b=>!b.wall).length; if(P>=3&&boxes.length>=5&&boxes.length-P>=1)break}
  for(let i=0;i<N;i++){base[i]=land(i*DX)+DEEP; want[i]=DEEP+3*sin(i/17)+2*sin(i/7.3); snow[i]=want[i]-rnd(1.5)}
}
function layout(seed){
  const r=rng(seed),R=(a,b)=>a+r()*(b-a),len=(h,s)=>h*1.5/s,M=MAP; M.hills=[];M.kicks=[];M.pylons=[];M.spans=[];M.firs=[];boxes.length=0; M.flip=r()<.5?1:0;M.ph=R(0,6);M.am=R(.6,1.5);
  const mid=r()<.35,hill=(h,s1,s2,ha,hd)=>({h,s1,s2,ha,hd,p:R(115,155),w(){return len(this.h-this.ha,this.s1)+this.p+len(this.h-this.hd,this.s2)}});
  const big=mid?hill(R(440,560),R(.78,.86),R(.78,.86),0,0):hill(R(500,720),.8,R(.72,.86),0,0); if(!mid)big.ha=big.h*.5;
  const sm=hill(R(170,420),R(.55,.84),R(.55,.84),0,0),end=hill(R(180,340),R(.6,.8),.6,0,0); end.hd=end.h*.6;
  let items=mid?['f',big,'f',sm,'f']:[big,'f',sm,'f',end]; const flats=()=>items.filter(i=>i==='f').length,free=()=>W-items.reduce((a,i)=>a+(i==='f'?0:i.w()),0);
  if(free()<flats()*800)items=mid?['f',big,'f',sm]:[big,'f',sm,'f']; if(mid&&items.length===4){sm.hd=sm.h*.5} while(free()<flats()*800&&sm.h>150){sm.h-=15;if(sm.hd)sm.hd=sm.h*.5}
  const F=free(),ws=items.map(i=>i==='f'?R(.7,1.3):0),sum=ws.reduce((a,b)=>a+b); let x=0; const zones=[];
  items.forEach((i,k)=>{if(i==='f'){const w=F*ws[k]/sum;zones.push({a:x,b:x+w});x+=w}else{const a=x,b=a+len(i.h-i.ha,i.s1),c=b+i.p,d=c+len(i.h-i.hd,i.s2);M.hills.push({a,b,c,d,h:i.h,ha:i.ha,hd:i.hd});if(i===big){M.home=fx((b+c)/2);M.homeX=(b+c)/2;M.dir=mid?(r()<.5?-1:1):M.flip?-1:1}x=d}});
  for(const z of zones){
    if(z.a>0&&r()<.8)M.kicks.push({x:z.a+R(80,130),h:R(28,50),w:R(52,70)}); if(z.b<W-1&&r()<.5)M.kicks.push({x:z.b-R(80,130),h:R(24,42),w:R(52,70)});
    const p0=z.a+R(165,200),p1=z.b-R(110,160),list=[]; let px=p0+R(60,110),last='',prev=0;
    while(px<p1-90){const P=last==='W'||last===''||r()<.6; if(P){const w=R(150,196); if(px+w>p1-26)break; const y=last==='P'?clamp(prev+R(55,95)*(prev>225||prev>190&&r()<.5?-1:1),150,290):R(160,212); list.push({k:'P',x:px+w/2,w,y}); prev=y; px+=w+R(48,105); last='P'}
      else{const w=R(56,70);if(px+w>p1-26)break;list.push({k:'W',x:px+w/2,w,y:R(80,165)});px+=w+R(60,115);last='W'}}
    const py=[[p0,-R(505,540)]]; if(p1-p0>860){let m=(p0+p1)/2,ok=0;for(let d=0;d<260&&!ok;d+=10)for(const q of[m+d,m-d])if(!ok&&list.every(o=>abs(o.x-q)>o.w/2+20)){ok=1;m=q} if(ok)py.push([m,-R(505,540)])} py.push([p1,-R(505,540)]);
    const pp=py.map(q=>[fx(q[0]),q[1]]).sort((a,b)=>a[0]-b[0]); M.pylons.push(...pp); for(let i=1;i<pp.length;i++)M.spans.push([...pp[i-1],...pp[i]]);
    for(const o of list){const X=fx(o.x),g0=land(X); if(o.k==='W')mkBox({wall:1,x:X,w:o.w,top:g0-o.y,h:o.y+60,cap:13}); else{const ay=cableY(X),y=-o.y; mkBox({ax:X,ay,L:y-ay,th:0,om:0,x:X,w:o.w,top:y,h:26,cap:12})}}
  }
  const z=mid?zones[M.dir*(M.flip?-1:1)>0?1:0]:zones[0]; M.start=fx(z.a<M.homeX?z.b-Math.min(520,(z.b-z.a)*.6):z.a+Math.min(520,(z.b-z.a)*.6));
  for(let q=R(20,120);q<W-20;q+=R(90,330))M.firs.push([q,r()*3|0]);
}
gen(1+(Math.random()*2147483000|0));
const freeX=x=>{for(let i=0;i<40&&boxes.some(b=>b.wall&&abs(b.x-x)<b.w/2+44);i++)x+=12;return x}; // spot not inside a wall
const capAt=(b,x)=>b.sn[clamp(Math.round((x-b.x+b.w/2)/6),0,b.n-1)];
function boxDig(b,x,r,d){for(let i=0;i<b.n;i++){const u=abs(b.x-b.w/2+i*6-x)/r; if(u<1)b.sn[i]=Math.max(1.5,b.sn[i]-d*(1-u*u))}}
function stepBoxes(){
  for(const b of boxes)if(!b.wall){
    b.om+=(-(G/b.L)*.45*sin(b.th)-b.om*.5)*H; b.om=clamp(b.om,-1.6,1.6); b.th=clamp(b.th+b.om*H,-.5,.5);
    const nx=b.ax+b.L*sin(b.th), ny=b.ay+b.L*cos(b.th); b.vx=(nx-b.x)/H; b.vy=(ny-b.top)/H; b.x=nx; b.top=ny;
  }
}
const SUP={y:0,b:null};
function support(x,y,py){
  SUP.y=surfAt(x)+4; SUP.b=null;
  for(const b of boxes)if(abs(x-b.x)<b.w/2+4){const t=b.top-capAt(b,x)+4; if(py<=t+15&&t<SUP.y){SUP.y=t; SUP.b=b}}
}
const C={x:0,y:0,nx:0,ny:0,hit:0,b:null};
function coll(x,y,r,soft){ // circle vs snow and blocks
  C.hit=0; C.b=null;
  const s=surfAt(x)+soft;
  if(y+r>s){const m=slopeAt(x),q=1/hyp(1,m),p=(y+r-s)*q; C.hit=1; C.nx=m*q; C.ny=-q; x+=C.nx*p; y+=C.ny*p}
  for(const b of boxes){
    const l=b.x-b.w/2, rr=b.x+b.w/2, t=b.top-capAt(b,clamp(x,l,rr))*.6, bt=b.top+b.h;
    if(x+r<l||x-r>rr||y+r<t||y-r>bt)continue;
    const cx=clamp(x,l,rr), cy=clamp(y,t,bt); let dx=x-cx, dy=y-cy, d=hyp(dx,dy);
    if(d>r)continue;
    if(d<.01){const a=[x-l,rr-x,y-t,bt-y], k=a.indexOf(Math.min(...a)); C.nx=[-1,1,0,0][k]; C.ny=[0,0,-1,1][k]; x+=C.nx*(a[k]+r); y+=C.ny*(a[k]+r)}
    else{C.nx=dx/d; C.ny=dy/d; x+=C.nx*(r-d); y+=C.ny*(r-d)}
    C.hit=1; C.b=b;
  }
  C.x=clamp(x,26,W-26); C.y=y; return C.hit;
}

/* ───────── particles ───────── */
const puffs=[], floats=[], hearts=[];
function burst(x,y,n,spd,o={}){
  for(let i=0;i<n&&puffs.length<520;i++){const a=o.dir===undefined?rnd(TAU):o.dir+rnd(-1,1)*(o.fan||.6), v=spd*Math.sqrt(rnd(.08,1));
    puffs.push({x:x+rnd(-8,8),y:y+rnd(-5,5),vx:cos(a)*v+(o.vx||0),vy:sin(a)*v-(o.up||0),r:rnd(1.6,o.big||5),vol:o.vol?o.vol/n:0,t:0,l:rnd(.7,1.7)})}
}
function stepPuffs(dt){
  for(let i=puffs.length-1;i>=0;i--){const p=puffs[i]; p.t+=dt; p.vy+=950*dt; const d=1-1.7*dt; p.vx*=d; p.vy*=d; p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(p.t>p.l||(p.t>.06&&p.vy>0&&p.y>surfAt(p.x))){if(p.vol)addSnow(p.x,p.vol,12); puffs[i]=puffs[puffs.length-1]; puffs.pop()}}
  for(const l of[floats,hearts])for(let i=l.length-1;i>=0;i--){const f=l[i]; f.t+=dt; f.y-=(f.v===undefined?42:f.v)*dt; f.x+=(f.vx||0)*dt; if(f.t>f.l)l.splice(i,1)}
}
const pop=(x,y,n=6)=>{for(let i=0;i<n;i++){const a=i/n*TAU;hearts.push({x:x+cos(a)*16,y:y+sin(a)*12,vx:cos(a)*95,k:1,t:0,l:.75,v:-sin(a)*95+25})}};

/* ───────── snowballs and snowmen ───────── */
const balls=[]; let hatNo=0;
function mkBall(x,y,r,o={}){
  const b={x,y,vx:0,vy:0,r,a:rnd(6),held:null,up:null,down:null,ox:0,oy:0,thrown:0,age:0,by:null,wob:0,wv:0,hat:hatNo++%4,seen:0,...o}; balls.push(b);
  if(balls.length>26){const o=balls.find(q=>!q.cat&&!q.held&&!q.up&&!q.down&&!q.thrown&&q!==b); if(o){addSnow(o.x,o.r*o.r*2,o.r*1.5); killBall(o)}}
  return b;
}
function killBall(b){if(b.cat)popOut(b); const i=balls.indexOf(b); if(i>=0)balls.splice(i,1); b.dead=1; if(b.down)b.down.up=null; if(b.up){b.up.down=null; b.up.vy=-60} b.up=b.down=null; for(const p of ptr.values())if(p.o===b)p.mode='none'}
function smash(b,vx=0,vy=0){b.pvx=vx;b.pvy=vy;burst(b.x,b.y,Math.min(60,8+b.r*1.1),130+b.r*3,{vol:b.r*b.r*2.2,vx:vx*.25,vy,up:70,big:3+b.r*.13}); snd.poof(clamp(b.r/30,.35,1)); killBall(b)}
const root=b=>{while(b.down)b=b.down; return b}, tip=b=>{while(b.up)b=b.up; return b};
const count=b=>{let n=1;b=root(b);while(b.up){b=b.up;n++}return n};
function gather(b,d){ // a ball rolls over snow and grows
  if(b.r>=64)return; const k=b.r<16?3.2:2.1, take=dig(b.x,Math.max(9,b.r*.6),Math.min(8,d*(b.r<16?.55:.36)));
  b.r=Math.min(64,Math.sqrt(b.r*b.r+take*k/Math.PI));
}
function stackSpot(b){
  let best=null; for(const q of balls){if(q===b||q.held||q.dead||root(q)===root(b)||q.up)continue;
    if(q.r<17||b.r>q.r*1.3||b.r<11||count(q)+(b.up?2:1)>3)continue; if(abs(q.vx)>90)continue;
    const dx=b.x-q.x, dy=q.y-b.y, s=q.r+b.r; if(abs(dx)<q.r*.85&&dy>s*.25&&dy<s*1.7)best=q}
  return best;
}
function join(b,q){
  b.down=q; q.up=b; b.ox=b.x-q.x; b.oy=b.y-(q.y-(q.r+b.r)*.84); b.vx=b.vy=0; b.thrown=0; const r=root(b); r.wv+=1.4; snd.thud(); burst(q.x,q.y-q.r,10,110);
  const n=count(b); if(n===2)snd.bell(988); if(n===3){snd.win(); for(let i=0;i<14;i++)hearts.push({x:b.x+rnd(-60,60),y:b.y+rnd(-20,70),k:1,t:-rnd(.4),l:1.1,v:rnd(30,90)}); done(3)}
}
function stepBalls(){
  for(let i=balls.length-1;i>=0;i--){const b=balls[i]; if(!b)continue; b.age+=H;
    if(b.down){const q=b.down,rt=root(b); b.ox*=.95; b.oy*=.95; const lv=q===rt?1:2; b.x=q.x+b.ox+sin(rt.wob)*(q.r+b.r)*.5*lv; b.y=q.y-(q.r+b.r)*.84+b.oy; b.a=lerp(b.a,Math.round(b.a/TAU)*TAU,.02); continue}
    if(b.up){b.wv+=(-90*b.wob-3.4*b.wv)*H; b.wob+=b.wv*H; b.a=lerp(b.a,Math.round(b.a/TAU)*TAU,.02)}
    const px=b.x;
    if(b.held){
      const p=b.held; let tx=p.wx, ty=p.wy-6; const s=surfAt(tx); let roll=false;
      if(ty+b.r>s-7){ty=Math.min(ty,s+5-b.r); roll=true}
      let nx=lerp(b.x,tx,.22), ny=lerp(b.y,ty,.3); const ms=1700*H, d=hyp(nx-b.x,ny-b.y); if(d>ms){nx=b.x+(nx-b.x)*ms/d; ny=b.y+(ny-b.y)*ms/d}
      const s2=surfAt(nx)+5; if(ny+b.r>s2)ny=s2-b.r;
      b.vx=(nx-b.x)/H; b.vy=(ny-b.y)/H; b.x=nx; b.y=ny;
      if(roll){const m=abs(nx-px); b.a+=(nx-px)/b.r; if(m>.02&&b.y+b.r>surfAt(b.x)-9){gather(b,m); if(b.r>=15)done(0); b.cr=(b.cr||0)+m; if(b.cr>24){b.cr=0; snd.crunch(clamp(b.r/40,.4,1)); burst(b.x-Math.sign(nx-px)*b.r*.6,b.y+b.r*.8,3,90,{up:50,big:3.5})}}}
      continue;
    }
    b.vy+=G*H; b.x+=b.vx*H; b.y+=b.vy*H;
    if(coll(b.x,b.y,b.r,4)){
      const vn=b.vx*C.nx+b.vy*C.ny, bx=C.b; b.x=C.x; b.y=C.y;
      if(vn<0){
        const small=b.r<24;
        if((b.thrown&&small&&vn<-230)||vn<-(small?640:930)){
          if(bx){if(bx.wall)bx.marks.push({x:clamp(b.x-bx.x,-bx.w/2+6,bx.w/2-6),y:Math.max(6,b.y-bx.top),r:b.r*1.1,t:0}); else bx.om+=clamp(b.vx*b.r*.00012,-.8,.8)}
          else dig(b.x,b.r*1.8,b.r*.5);
          smash(b,b.vx); continue}
        if(vn<-170){const pw=clamp(-vn/600,.2,1); burst(b.x-C.nx*b.r,b.y-C.ny*b.r,6+b.r*.3*pw,100+120*pw,{up:40}); if(!bx)dig(b.x,b.r,b.r*.22*pw); snd.crunch(1)}
        const e=vn<-260?1.18:1; b.vx-=vn*C.nx*e; b.vy-=vn*C.ny*e;
        if(b.thrown&&abs(vn)>60)b.thrown=Math.max(0,b.thrown-.2);
      }
      const fr=b.up?.95:1-.006-(b.r>20?.002:.004); let vx=b.vx; b.vx*=fr; b.vy*=fr;
      if(bx&&!bx.wall)b.x+=bx.vx*H;
      if(abs(b.vx)<14&&abs(slopeAt(b.x))<.22&&!bx){b.vx*=.8}
      if(!bx&&b.r>22&&abs(b.vx)<45&&abs(land(b.x+40)-land(b.x-40))<15){b.vx=0; b.x=px} // a big ball does not slide into a dug trench
      const m=abs(b.x-px); if(!b.up)b.a+=(b.x-px)/b.r;
      if(!bx&&m>.25&&!b.up)gather(b,m*.55);
      if(abs(b.vx)<60)b.thrown=0;
    } else if(b.thrown&&Math.random()<.25)puffs.length<480&&puffs.push({x:b.x,y:b.y,vx:b.vx*.2+rnd(-20,20),vy:b.vy*.2,r:rnd(1,3),vol:0,t:0,l:.5});
    b.x=clamp(b.x,b.r,W-b.r); if((b.x<=b.r&&b.vx<0)||(b.x>=W-b.r&&b.vx>0))b.vx*=-.4;
  }
  for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){const a=balls[i],b=balls[j]; if(!a||!b||root(a)===root(b))continue;
    const dx=b.x-a.x,dy=b.y-a.y,d=hyp(dx,dy)||1,o=a.r+b.r-3-d; if(o<=0)continue;
    if(a.held&&(b.r>26||stackSpot(a)===b)||b.held&&(a.r>26||stackSpot(b)===a))continue; // a held ball does not push big ones
    const nx=dx/d,ny=dy/d,rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    const sm=a.r<b.r?a:b,bg=sm===a?b:a;
    if(rv<-380&&(sm.thrown||bg.thrown)&&!sm.held){if(bg.r>30||count(sm)<2){smash(sm,sm.vx); const r=root(bg); r.wv+=clamp(sm.vx*.004,-2.4,2.4); if(!bg.held&&!bg.up&&!bg.down)bg.vx+=sm.vx*.25*(sm.r/bg.r)**2; return}}
    const wa=a.held?0:a.down||a.up?.05:1/(a.r*a.r), wb=b.held?0:b.down||b.up?.05/900:1/(b.r*b.r), ws=wa+wb||1, A=a.up||a.down?.05/900:wa;
    const t=A+wb||1; const ra=root(a), rb=root(b);
    if(!ra.held)ra.x-=nx*o*A/t*.5; if(!rb.held)rb.x+=nx*o*wb/t*.5; if(!a.down&&!a.held)a.y-=ny*o*A/t*.5; if(!b.down&&!b.held)b.y+=ny*o*wb/t*.5;
    if(rv<0){const im=-(a.held||b.held?Math.max(rv,-160)*.4:rv)*1.05/t; if(!a.down&&!a.held){a.vx-=nx*im*A; a.vy-=ny*im*A} if(!b.down&&!b.held){b.vx+=nx*im*wb; b.vy+=ny*im*wb}}
  }
  // a ball released near another one stacks on top
  for(const b of balls)if(!b.held&&!b.down&&!b.thrown&&b.age>.1&&hyp(b.vx,b.vy)<520&&b.drop>0){b.drop-=H; const q=stackSpot(b); if(q){join(b,q); break}}
}

/* ───────── sled ───────── */
const sled={a:{x:0,y:0,px:0,py:0},b:{x:0,y:0,px:0,py:0},L:104,held:null,riders:[null,null],ang:0,vx:0,vy:0,air:0,peak:0,cool:0,glow:0};
function putSled(x,y){for(const [p,o] of[[sled.a,-52],[sled.b,52]]){p.x=p.px=x+o; p.y=p.py=y===undefined?surfAt(x+o)-6:y}}
putSled(MAP.home);
function eject(vx,vy){for(let i=0;i<2;i++){const c=sled.riders[i]; if(!c)continue; sled.riders[i]=null; c.ride=-1; goLimp(c); for(let k=0;k<NP;k++){c.px[k]=c.x[k]-(vx*rnd(.85,1.1))*H; c.py[k]=c.y[k]-(vy-rnd(230,400))*H} c.face='wide'; snd.meow(c.pitch,1)} sled.cool=1.2}
function stepSled(){
  const s=sled,A=s.a,B=s.b,rid=s.riders[0]||s.riders[1], ovx=s.vx,ovy=s.vy; s.cool-=H; s.glow=Math.max(0,s.glow-H*3);
  const oax=A.x,obx=B.x; let hits=0, wall=0;
  for(const p of[A,B]){const vx=(p.x-p.px)*.9998,vy=(p.y-p.py)*.9998; p.px=p.x; p.py=p.y; p.x+=vx; p.y+=vy+G*H*H}
  if(s.held){const p=s.held,mx=(A.x+B.x)/2,my=(A.y+B.y)/2,tx=p.wx,ty=Math.min(p.wy+12,surfAt(p.wx)-2),k=.12; let dx=clamp((tx-mx)*k,-15,15),dy=clamp((ty-my)*k,-15,15);
    for(const q of[A,B]){q.px=q.x; q.py=q.y; q.x+=dx; q.y+=dy} const m=clamp(slopeAt(mx),-.8,.8),near=my>surfAt(mx)-60?m:0,tl=near*s.L*.45*Math.sign(B.x-A.x); const e=((B.y-A.y)/2-tl)*.08; A.y+=e; B.y-=e;}
  for(let it=0;it<3;it++){
    const dx=B.x-A.x,dy=B.y-A.y,d=hyp(dx,dy)||1,e=(d-s.L)/d/2; A.x+=dx*e; A.y+=dy*e; B.x-=dx*e; B.y-=dy*e;
    for(const p of[A,B])if(coll(p.x,p.y,6,3)){p.x=C.x; p.y=C.y; if(it===2){hits++; if(C.b&&C.b.wall&&abs(C.nx)>.7)wall=1;
      let vx=p.x-p.px,vy=p.y-p.py; const vn=vx*C.nx+vy*C.ny; if(vn<0){vx-=vn*C.nx; vy-=vn*C.ny} const f=rid?.9982:.93; p.px=p.x-vx*f; p.py=p.y-vy*f}}
  }
  const mx=(A.x+B.x)/2,my=(A.y+B.y)/2;
  let vx=((A.x-A.px)+(B.x-B.px))/2/H, vy=((A.y-A.py)+(B.y-B.py))/2/H;
  if(!rid&&!s.held&&hits===2&&abs(vx)<46){A.x=A.px=oax; B.x=B.px=obx; A.py=A.y; B.py=B.y; vx=0}
  s.air=hits?0:s.air+H; s.ang=Math.atan2(B.y-A.y,B.x-A.x); s.vx=vx; s.vy=vy; s.x=mx; s.y=my;
  const flip=cos(s.ang)<0; s.flip=flip;
  if(!s.held&&hits===2&&((vx<-25&&!flip)||(vx>25&&flip))&&abs(vx)<75){const t={...A}; Object.assign(A,B); Object.assign(B,t)}
  if(rid&&!s.held){
    const h=-surfAt(mx); if(h>s.peak)s.peak=h;
    if(hits===2&&abs(vx)<120&&h>62){const l=-surfAt(mx-170),r=-surfAt(mx+170),dir=abs(mx-MAP.home)<230?MAP.dir:r<=l?1:-1; for(const p of[A,B])p.px-=dir*560*H*H}
    if(s.peak-h>120&&!s.wow){s.wow=1; done(4); pop(mx,my-90,8); snd.win()}
    if(abs(vx)>150&&hits&&Math.random()<.35){const back=vx>0?A:B; if((back.x-mx)*vx>0);const bx=mx-Math.sign(vx)*46; burst(bx,surfAt(bx),2,abs(vx)*.28,{dir:vx>0?-2.5:-.6,fan:.5,big:4}); dig(bx,8,.12)}
    if(hits&&abs(vx)>120){s.sw=(s.sw||0)+H; if(s.sw>.12){s.sw=0; snd.noise(.16,900+abs(vx),700+abs(vx),clamp(abs(vx)/6000,.02,.12),.8)}}
    const dv=hyp(vx-ovx,vy-ovy);
    if((dv>720||abs(vx-ovx)>300||wall&&abs(ovx)>190)&&s.cool<0){snd.thud(); snd.poof(1); burst(B.x,B.y-20,30,260,{up:90}); shake=calm?0:9; pop(B.x,B.y-40,8); eject(ovx*.95,Math.min(0,ovy)-120)}
    else if(cos(s.ang)<.25&&s.cool<0&&abs(sin(s.ang))>.95)eject(ovx,ovy);
    if(abs(vx)<26&&hits===2&&h<70){s.rest=(s.rest||0)+H; if(s.rest>1.3){for(let i=0;i<2;i++){const c=s.riders[i]; if(c){s.riders[i]=null; c.ride=-1; c.rx=c.x[1]; c.ry=my-24*S; c.vx=s.vx; c.on=false; jump(c,c.rx+(i?1:-1)*pick([80,110]),null); s.cool=1}} s.rest=0}} else s.rest=0;
    // crashed into a snowman or a ball
    if(abs(vx)>260)for(const b of balls)if(!b.held&&b.r>18&&abs(b.x-mx)<b.r+44&&abs(b.y-my+20)<b.r+34){const big=count(b)>1; let q=root(b),l=[]; while(q){l.push(q); q=q.up} for(const z of l)smash(z,vx); if(big){eject(vx*.8,-200); shake=calm?0:8} for(const p of[A,B])p.px=lerp(p.x,p.px,big?.35:.75); break}
    for(const c of cats)if(c.ride<0&&c.mode==='act'&&c.on&&abs(vx)>240&&abs(c.rx-mx)<56&&abs(c.ry-my)<50){goLimp(c); for(let k=0;k<NP;k++){c.px[k]=c.x[k]-vx*.6*H; c.py[k]=c.y[k]+rnd(420,560)*H} c.face='wide'; snd.meow(c.pitch,1)}
  } else {s.peak=0; s.wow=0}
}

/* ───────── cats: points, links, muscles ───────── */
// 0 hip 1 back 2 chest 3 head 4 nose; leg k: knee 5+2k, paw 6+2k (0 front near, 1 hind near, 2 front far, 3 hind far); 13–17 tail; 18–19 scarf
const NP=20, RAD=[13,13,13,18,4,4,4,4,4,4,4,4,4,3,3,3,3,3,2,2].map(r=>r*S), IM=[.4,.4,.4,.5,1,1,1,1,1,1,1,1,1,1,1.1,1.2,1.3,1.4,2,2.4];
const UP=17,LO=18, LINK=[[0,1,25,0],[1,2,25,0],[0,2,39,1],[2,3,29,0],[3,4,13,0],[3,1,37,1],[4,2,31,1],[3,0,52,1],[0,13,12,0],[13,14,12,0],[14,15,12,0],[15,16,12,0],[16,17,11,0],[1,13,30,1],[13,15,17,1],[14,16,17,1],[2,18,13,0],[18,19,13,0]];
for(let k=0;k<4;k++){const an=k%2?0:2; LINK.push([an,5+2*k,UP,0],[5+2*k,6+2*k,LO,0],[an,6+2*k,15,1])}
for(const l of LINK)l[2]*=S;
const snap=c=>{for(let i=0;i<NP;i++){c.x[i]=c.px[i]=c.tx[i];c.y[i]=c.py[i]=c.ty[i]}};
function intoBall(c){ // a cat rubbed in the snow becomes a snowball with a cat inside
  const p=c.held,x=c.x[1],b=mkBall(x,Math.min(c.y[1],surfAt(x)-34),34,{cat:c}); c.mode='inball'; c.ball=b; c.held=null; c.coat=0; c.inT=5; c.hard=16; b.held=p; if(p){p.mode='ball';p.o=b;p.fresh=1}
  burst(x,b.y,34,260,{up:80,big:6}); snd.poof(1); snd.meow(c.pitch,2); pop(x,b.y-40,8); done(6);
}
function popOut(b){
  const c=b.cat; b.cat=null; c.ball=null; c.mode='act'; c.rx=b.x; c.ry=b.y+26; c.on=false; c.box=null; c.tilt=0; set(c,'air','air',4); pose(c); snap(c); goLimp(c);
  const vx=clamp((b.pvx||0)*.7,-620,620); for(let i=0;i<NP;i++){c.px[i]=c.x[i]-(vx+rnd(-40,40))*H; c.py[i]=c.y[i]+rnd(240,330)*H} c.sink=false; c.face='dizzy'; c.dizzy=1.8; c.cap=1; snd.meow(c.pitch,1);
}
/* — frozen cat — */
function chill(c){c.cold=Math.min(3,Math.floor(c.cold)+1); c.coldT=11; snd.tone(1500+c.cold*350,1300+c.cold*350,.25,.08); return c.cold>=3}
function freeze(c,vx=0){
  if(c.mode==='held'||c.mode==='inball'||c.mode==='ice')return; const m=com(c); goLimp(c); const y=Math.min(m.y,surfAt(m.x)-50); c.mode='ice'; c.rx=m.x; c.ry=y; c.ice={vx:clamp(vx*.35,-260,260),vy:-230,a:0,t:7,sh:0,cr:0}; c.sink=false; c.mad=0; c.cap=0; c.dizzy=0; c.anim='sit'; c.st='ice'; c.face='wide'; c.f=c.ft=c.fs;
  shards(c.rx,c.ry-20,12); [2093,2637,3136].forEach((n,i)=>snd.bell(n,i*.05)); snd.noise(.35,5200,2400,.2,2); snd.meow(c.pitch,1);
}
const shards=(x,y,n)=>{for(let i=0;i<n;i++){const a=rnd(TAU),v=rnd(60,210);hearts.push({x:x+cos(a)*30,y:y+sin(a)*40,vx:cos(a)*v,k:2,s:rnd(5,12),t:0,l:rnd(.5,.9),v:-sin(a)*v+40})}};
function thaw(c){
  const I=c.ice; shards(c.rx,c.ry-20,26); burst(c.rx,c.ry,16,200,{up:60}); snd.noise(.3,4200,1500,.45,1.2); [3136,2349,1760,2794].forEach((n,i)=>snd.bell(n,i*.04));
  if(c.held){c.held.mode='none';c.held=null} c.ice=null; c.cold=0; goLimp(c); for(let i=0;i<NP;i++){c.px[i]=c.x[i]-I.vx*.5*H;c.py[i]=c.y[i]+180*H} c.cap=.8; c.face='wide'; c.mad=2; snd.meow(c.pitch,2);
}
function stepIce(c){
  const I=c.ice,p=c.held; I.sh*=.97;
  if(p){let nx=lerp(c.rx,p.wx,.2),ny=lerp(c.ry,Math.min(p.wy-4,surfAt(p.wx)-40),.26); const d=hyp(nx-c.rx,ny-c.ry); if(d>14){nx=c.rx+(nx-c.rx)*14/d;ny=c.ry+(ny-c.ry)*14/d} I.vx=(nx-c.rx)/H;I.vy=(ny-c.ry)/H;c.rx=clamp(nx,50,W-50);c.ry=ny;I.a*=.95;I.t-=H*.35}
  else{
    I.t-=H; I.vy+=G*H; c.rx+=I.vx*H; c.ry+=I.vy*H; let g0=0;
    if(coll(c.rx,c.ry,46,7)){c.rx=C.x;c.ry=C.y;g0=1; const vn=I.vx*C.nx+I.vy*C.ny; if(vn<0){if(vn<-1000)I.t=0; else if(vn<-160){snd.tone(900,700,.08,.15);snd.crunch(.8);if(C.b&&abs(C.nx)>.7)I.t-=1.2;else if(!C.b)dig(c.rx,34,3)} const e=abs(C.nx)>.7&&C.b?1.4:1;I.vx-=vn*C.nx*e;I.vy-=vn*C.ny*e} I.vx*=.9988; if(C.b&&!C.b.wall)c.rx+=C.b.vx*H; if(abs(I.vx)>110&&rnd()<.3)burst(c.rx-Math.sign(I.vx)*40,surfAt(c.rx)-2,1,abs(I.vx)*.3,{dir:I.vx>0?-2.5:-.6,big:3.4})}
    I.a=lerp(I.a,g0&&!C.b?Math.atan(slopeAt(c.rx)):clamp(I.vx*.0004,-.3,.3),.06); c.rx=clamp(c.rx,50,W-50); if(c.rx<=50||c.rx>=W-50)I.vx*=-.5;
    const o=other(c); if(hyp(I.vx,I.vy)>250&&o.mode==='act'&&hyp(o.x[1]-c.rx,o.y[1]-c.ry)<78){hitCat(o,I.vx,I.vy,34,false);I.vx*=.7;pop(o.x[2],o.y[2],8)}
  }
  const ck=I.t<.8?3:I.t<1.7?2:I.t<2.8?1:0; if(ck>I.cr){I.cr=ck;I.sh=5;snd.noise(.07,3800,2200,.4,2);snd.tone(2400,1700,.06,.12);shards(c.rx,c.ry-20,3)} if(I.t<.7)I.sh=Math.max(I.sh,3);
  if(I.t<=0){thaw(c);return} const X=c.rx,Y=c.ry; c.rx=X-sin(I.a)*42;c.ry=Y+cos(I.a)*42;c.tilt=I.a;c.t=1;c.on=false;c.box=null;c.vx=0;pose(c);snap(c);c.rx=X;c.ry=Y;c.blink=2;
}
function bonk(c){ // a thrown cat hits the other one
  const o=other(c),m=com(c); if(hyp(m.vx,m.vy)<230||o.held)return;
  let h=false; if(o.mode==='ice')h=hyp(o.rx-m.x,o.ry-16-m.y)<82; else if(o.mode==='inball')h=hyp(o.ball.x-m.x,o.ball.y-m.y)<o.ball.r+24; else if(o.st!=='sunk'&&!(o.mode==='limp'&&o.sink))for(let i=0;i<4&&!h;i++)for(let j=0;j<4;j++)if(hyp(o.x[i]-c.x[j],o.y[i]-c.y[j])<44){h=true;break}
  if(!h)return; c.flung=0; pop((o.x[1]+m.x)/2,(o.y[1]+m.y)/2,12); snd.thud(); snd.poof(.7); shake=Math.max(shake,calm?0:7); done(7);
  if(o.mode==='ice'){o.ice.vx+=m.vx*.7;o.ice.t-=1} else if(o.mode==='inball'){o.ball.vx+=m.vx*.7;o.ball.vy-=120} else{hitCat(o,m.vx*1.15,m.vy,36,false);o.grudge=1}
  for(let i=0;i<NP;i++){c.px[i]=c.x[i]+m.vx*.22*H;c.py[i]=c.y[i]+rnd(190,280)*H} c.face='dizzy';c.dizzy=1.8;c.sink=rnd()<.5;
}
function mkCat(x,o){
  const c={rx:x,ry:surfAt(x),vx:0,vy:0,on:true,box:null,fs:1,f:1,ft:1,tilt:0,ph:rnd(6),mode:'act',k:1,st:'sit',t:0,dur:rnd(.5,1.5),anim:'sit',face:'norm',blink:rnd(3),want:0,ride:-1,mad:0,cap:0,dizzy:0,cam:0,held:null,limpT:0,rest:0,sink:false,cold:0,coldT:0,coat:0,flung:0,bR:0,look:0,
    x:new Float32Array(NP),y:new Float32Array(NP),px:new Float32Array(NP),py:new Float32Array(NP),tx:new Float32Array(NP),ty:new Float32Array(NP),...o};
  pose(c); for(let i=0;i<NP;i++){c.x[i]=c.px[i]=c.tx[i]; c.y[i]=c.py[i]=c.ty[i]} return c;
}
const L=new Float32Array(NP*2); // local pose coordinates
const P=(i,x,y)=>{L[2*i]=x; L[2*i+1]=y};
function leg(k,x,y,bend){ // inverse kinematics
  const a=k%2?0:2, ax=L[2*a]+(k%2?-1:3), ay=L[2*a+1]+2; let dx=x-ax,dy=y-ay,d=hyp(dx,dy)||1; const mx=UP+LO-1; if(d>mx){dx*=mx/d;dy*=mx/d;d=mx}
  const h=Math.sqrt(Math.max(0,UP*UP-d*d/4)),bx=bend===undefined?(k%2?-1:-.55):bend;
  P(5+2*k,ax+dx/2-dy/d*-h*bx*-1,ay+dy/2+dx/d*-h*bx*-1); P(6+2*k,ax+dx,ay+dy);
}
function tail(a,cu,wv=0,sp=5){let x=L[0]-10,y=L[1]-3; for(let i=0;i<5;i++){P(13+i,x,y); a+=cu+wv*sin(time*sp-i*.7); x+=cos(a)*11.5; y+=sin(a)*11.5}}
function body(a){P(0,a[0],a[1]);P(1,a[2],a[3]);P(2,a[4],a[5]);P(3,a[6],a[7]);P(4,a[6]+(a[8]===undefined?13:a[8]),a[7]+(a[9]===undefined?4:a[9]))}
function pose(c){
  const t=c.t,q=time+c.ph0; let sink=0,feet=true,lean=0; const sp=abs(c.vx);
  switch(c.anim){
  case'walk':{const u=clamp((sp-110)/120,0,1),A=lerp(10,22,u),lf=lerp(7,14,u);
    if(sp<12){const b=sin(q*2.6)*.9; body([-26,-33,0,-37+b*.5,24,-36+b,43,-58+b]); leg(0,28,0);leg(1,-27,0);leg(2,21,0);leg(3,-20,0); tail(-2.2,.2,.16,3)}
    else{c.ph+=sp/S*H*Math.PI/(2*A); const p=c.ph,b=sin(p)*u*5,b2=sin(p*2)*(1-u)*1.4; body([-26,-33+b+b2,0,-37-abs(cos(p))*u*4,24,-35-b+b2,44,-57-b*1.2+b2]);
      const F=[0,Math.PI,Math.PI,0],R=[0,Math.PI,.7,Math.PI+.7],bx=[25,-25,25,-25]; for(let k=0;k<4;k++){const f=p+lerp(F[k],R[k],u); leg(k,bx[k]-A*cos(f),-Math.max(0,sin(f))*lf)}
      tail(lerp(-2.3,-2.9,u),lerp(.2,.05,u),.18,8)}
    break}
  case'sit':{const b=sin(q*2.2)*.8; body([-15,-14,-6,-30,7,-43+b,13,-70+b]); leg(0,17,0);leg(1,3,0);leg(2,12,0);leg(3,-2,0); tail(2.9,-.35,.1,2); break}
  case'groom':{const b=sin(q*9); body([-15,-14,-6,-30,7,-42,17,-66+b*3,12,8]); leg(0,29,-55+b*5,.6);leg(1,3,0);leg(2,12,0);leg(3,-2,0); tail(2.9,-.35,.1,2); break}
  case'loaf':{const b=sin(q*1.5)*1.2; body([-20,-13,0,-18+b,18,-14,35,-15+b*.4,12,7]); leg(0,26,-2);leg(1,-6,-2);leg(2,20,-2);leg(3,-12,-2); tail(2.4,-.75,.03,1); break}
  case'dig':{const s=t*17; body([-25,-37,0,-31+sin(s)*1.5,20,-23,38,-29+sin(s)*2.5,12,8]); leg(0,33+12*cos(s),-3+7*sin(s),.5);leg(1,-28,0);leg(2,33-12*cos(s),-3-7*sin(s),.5);leg(3,-20,0); tail(-1.9,.18,.3,9); break}
  case'crouch':{const w=sin(t*24)*Math.min(1,t*2); body([-27+w*1.5,-25+w*2,0,-21,23,-16,43,-26,13,2]); leg(0,34,0,.6);leg(1,-24,0);leg(2,28,0,.6);leg(3,-18,0); tail(-2.7,.12,.4,12); break}
  case'air':{const u=clamp(c.vy/500,-1,1); feet=false; lean=clamp(Math.atan2(c.vy,abs(c.vx)+260)*.75,-.9,.7);
    body([-27,-33,0,-38,26,-36,45,-55]); if(u<.1){leg(0,46,-28);leg(1,-46,-10);leg(2,42,-22);leg(3,-42,-5)}else{leg(0,37,-6);leg(1,-14,-3);leg(2,31,-2);leg(3,-8,0)} tail(-2.7+u*.7,.05,.1,6); break}
  case'hind':{const w=c.st==='flakes'?sin(t*11):0; body([-8,-29,-3,-50,3,-70,11,-96,12,1]); leg(1,-1,0);leg(3,-13,0);
    if(c.st==='flakes'){leg(0,24+w*6,-98-w*9,.5);leg(2,20-w*6,-94+w*9,.5)}else if(c.st==='throw'){leg(0,38,-76+t*60,.3);leg(2,34,-70+t*60,.3)}else{leg(0,15,-103,.8);leg(2,22,-101,.8)} tail(2.6,-.25,.15,5); break}
  case'wallow':{const w=sin(t*8),z=sin(t*5.3); feet=false; body([-24,-11+w*2,0,-9-w*2,24,-12+w*2,45,-15+z*3,10,-9]); leg(0,24+w*9,-45,.5);leg(1,-18-w*8,-44,.6);leg(2,14-z*9,-42,.5);leg(3,-28+z*8,-42,.6); tail(2.9,-.05,.3,8); break}
  case'headfirst':{const w=sin(t*15)*(t<1.7?1:.3); feet=false; body([-2,-13,2,11,6,35,8,62,3,13]); leg(1,-13+w*9,-46,.5);leg(3,11-w*9,-45,.5);leg(0,16,50);leg(2,0,50); tail(-2+w*.12,.22,.25,9); break}
  case'onback':{const w=sin(t*13)*(t<1.7?1:.3); feet=false; body([-24,16,0,19,24,16,46,2+w,9,-10]); leg(0,24+w*8,-17,.5);leg(1,-18-w*8,-17,.5);leg(2,13-w*8,-15,.5);leg(3,-30+w*8,-15,.5); tail(3.4,.2,.3,9); break}
  case'peek':{feet=false; const b=sin(t*3)*2; body([-20,40,0,34,20,24,24,-6+b,12,2]); leg(0,24,54);leg(1,-20,60);leg(2,18,54);leg(3,-14,60); tail(-1.6,.1,.4,10); break}
  case'shake':{const w=sin(t*42)*Math.min(1,t*5)*(1-ease((t-.6)/.3)); body([-26,-33+w*2,0,-36-w*3,24,-35+w*3,43,-56,12,4+w*9]); leg(0,29,0);leg(1,-28,0);leg(2,20,0);leg(3,-19,0); tail(-2.3,.15,.7*abs(w)+.05,30); break}
  case'ride':{const a=clamp(sled.vx*(sled.flip?-1:1)*0,0,1),u=sled.air>.08||abs(sled.vx)>430; feet=false; body([-15,-13,-9,-29,2,-43,7,-69,13,3]); leg(1,14,-5);leg(3,9,-3); if(u){const w=sin(t*16)*4;leg(0,24,-70+w,.6);leg(2,14,-73-w,.6)}else{leg(0,17,-8);leg(2,11,-7)} tail(3-clamp(abs(sled.vx)/700,0,.5),.12,.3,12); break}
  }
  P(18,L[4]-4-clamp(sp/14,0,9),L[5]-3); P(19,L[4]-12-clamp(sp/9,0,14),L[5]+8);
  const r=c.tilt+lean*c.fs,cr=cos(r)*S,sr=sin(r)*S,F=c.f;
  for(let i=0;i<NP;i++){const x=L[2*i]*F,y=L[2*i+1]; c.tx[i]=c.rx+x*cr-y*sr; c.ty[i]=c.ry+x*sr+y*cr}
  if(feet&&!c.box&&c.on)for(let k=0;k<4;k++){const i=6+2*k,s=surfAt(c.tx[i])+4,l=-L[2*i+1]; if(l<3)c.ty[i]=lerp(c.ty[i],s,.8); else if(c.ty[i]>s)c.ty[i]=s}
}
const KM=i=>i<3?.17:i<5?.15:i<13?.24:i<18?.05:.004;
function goLimp(c){if(c.ride>=0){sled.riders[c.ride]=null; c.ride=-1} c.mode='limp'; c.limpT=0; c.rest=0; c.on=false; c.box=null; c.k=0; c.bR=0; c.after=null; c.zz=0}
function com(c){let x=0,y=0,vx=0,vy=0; for(let i=0;i<4;i++){x+=c.x[i]; y+=c.y[i]; vx+=c.x[i]-c.px[i]; vy+=c.y[i]-c.py[i]} return{x:x/4,y:y/4,vx:vx/4/H,vy:vy/4/H}}
function wake(c,st,an,dur){const m=com(c); c.mode='act'; c.k=0; c.rx=clamp(m.x,40,W-40); support(c.rx,m.y,m.y-26); c.ry=Math.min(SUP.y,m.y+34); c.box=SUP.b; c.on=c.ry>=SUP.y-1; if(c.on)c.ry=SUP.y; c.vx=0; c.vy=0; c.tilt=0; set(c,st,an,dur)}
function set(c,st,an,dur=1){c.st=st; c.anim=an; c.dur=dur; c.t=0; c.want=0; c.cam=0; if(c.mode==='act')c.face='norm'}
function sinkIn(c){
  const m=com(c); wake(c,'sunk',pick(['headfirst','headfirst','onback','peek']),rnd(2.1,2.7)); c.ry=surfAt(c.rx)+2; c.on=true; c.box=null; c.k=.25; c.face='dizzy'; c.dizzy=2.6; c.sink=false; c.cap=1;
  dig(c.rx,26,14); addSnow(c.rx-46,260,16); addSnow(c.rx+46,260,16); burst(c.rx,c.ry-6,46,330,{up:120,dir:-1.57,fan:1.1,big:7,vol:300}); snd.poof(1); shake=Math.max(shake,calm?0:4);
}
function hitCat(c,vx,vy,r,mine){
  if(c.mode==='held'||c.mode==='ice'||c.mode==='inball'||c.st==='sunk'||c.mode==='limp'&&c.sink)return; const ex=c.ride>=0; goLimp(c); if(ex)sled.cool=1; const p=.35+clamp(r/60,0,.5);
  for(let k=0;k<NP;k++){c.px[k]=c.x[k]-(clamp(vx*p,-520,520)+rnd(-60,60))*H; c.py[k]=c.y[k]-(-rnd(300,390)+vy*.1)*H}
  c.sink=true; c.face='wide'; snd.meow(c.pitch,1); c.mad=2+(rnd()<.5); pop(c.x[2],c.y[2]-16,8);
  if(mine){done(1); const o=cats.find(q=>q!==c); if(o.mode==='act'&&o.ride<0&&!o.mad&&rnd()<.6&&inView(o.rx))o.mad=1+(rnd()<.5)}
}
const inView=(x,m=40)=>x>cam.x-vw/2+m&&x<cam.x+vw/2-m;

/* — behaviour — */
const other=c=>cats[0]===c?cats[1]:cats[0];
function go(c,x,run,then,dur=7){set(c,'go','walk',dur); c.tgt=clamp(x,60,W-60); c.run=run; c.then=then||null}
function jump(c,x,y,after){ // ballistic jump to an exact point
  if(y===null||y===undefined){y=surfAt(x)} const wasOn=c.on; c.jx=x; c.jy=y; c.ft=x>c.rx?1:-1; c.after=after||null;
  if(wasOn)set(c,'prejump','crouch',.2); else leap(c);
}
function leap(c){
  const dy=c.jy-c.ry,ap=Math.max(58,-dy+56),vy=Math.sqrt(2*G*ap),t=vy/G+Math.sqrt(2*(ap+dy)/G); set(c,'air','air',4); c.vy=-vy; c.vx=clamp((c.jx-c.rx)/t,-620,620); c.on=false;
  if(c.box){boxDig(c.box,c.rx,24,8); if(!c.box.wall)c.box.om+=clamp(-c.vx*.0007,-.4,.4)} else dig(c.rx,16,5); burst(c.rx,c.ry,10,130,{up:50}); snd.crunch(.8); c.box=null;
}
function think(c){
  const o=other(c); c.then=null;
  {const d=c.rx-cam.x,lim=vw/2+420; if(abs(d)>lim&&c.on&&!c.held){const nx=clamp(cam.x+Math.sign(d)*(vw/2+130),60,W-60); if(!inView(nx,-60)&&!boxes.some(b=>abs(b.x-nx)<b.w/2+30)){const dy=surfAt(nx)-c.ry,dx=nx-c.rx; c.rx=nx;c.ry+=dy;c.box=null; for(let i=0;i<NP;i++){c.x[i]+=dx;c.px[i]+=dx;c.y[i]+=dy;c.py[i]+=dy}}}} // far off screen: quietly bring the cat closer
  if(c.mad>0){
    if(!inView(c.rx,70)){go(c,clamp(c.rx,cam.x-vw/2+120,cam.x+vw/2-120),true,null,3);return}
    c.aimCat=o.mode==='act'&&o.st!=='sunk'&&o.ride<0&&(c.grudge||rnd()<.28&&!firstShot)&&abs(o.rx-c.rx)<800&&abs(o.rx-c.rx)>90; c.grudge=0; if(c.aimCat)c.ft=o.rx>c.rx?1:-1;
    set(c,'make','dig',rnd(.75,1.15)); c.face='angry'; return}
  if(!inView(c.rx,-60)&&rnd()<.75){go(c,cam.x+rnd(-.36,.36)*vw,true);return}
  let r=rnd(100); const run=rnd()<.55;
  if((r-=20)<0)return go(c,c.rx+rnd(140,520)*(rnd()<.5?-1:1),run);
  if((r-=26)<0){ // onto a platform or a wall
    const l=boxes.filter(b=>b!==c.box&&abs(b.x-c.rx)<560&&(c.ry-b.top<228)&&(c.box?abs(b.x-c.rx)<380:c.ry-b.top<228)); if(l.length){const b=pick(l); return climb(c,b)}}
  if((r-=10)<0){set(c,'dig','dig',rnd(1.2,2.4));c.face='happy';return}
  if((r-=9)<0){set(c,'wallow','wallow',rnd(1.6,2.8));c.face='happy';return}
  if((r-=11)<0&&!c.box){set(c,'wiggle','crouch',.8);return}
  if((r-=8)<0){set(c,'flakes','hind',rnd(1.2,2));c.face='happy';return}
  if((r-=5)<0){set(c,'groom','groom',rnd(1.6,2.8));c.face='happy';return}
  if((r-=9)<0&&o.mode==='act'&&o.ride<0&&o.on&&!o.box&&!o.mad&&o.st!=='sunk'){set(c,'chase','walk',4);go(o,o.rx+(o.rx>c.rx?1:-1)*rnd(300,600),true);return}
  if((r-=6)<0){const b=balls.find(b=>!b.up&&!b.down&&!b.held&&b.r<48&&abs(b.x-c.rx)<700); if(b)return go(c,b.x+(b.x>c.rx?200:-200),true)}
  if((r-=2)<0){set(c,'nap','loaf',rnd(4,7));c.face='sleep';return}
  set(c,'sit','sit',rnd(1,2.6)); if(rnd()<.25){snd.meow(c.pitch,0); c.talk=.4}
}
function climb(c,b){
  const s=c.rx<b.x?-1:1, tx=b.x+s*(b.w/2-34);
  if(c.box&&!b.wall)return jump(c,tx,b.top-8);
  if(c.box)return jump(c,b.x,b.top-8);
  const from=b.x+s*(b.w/2+(b.wall?52:84)); go(c,from,true,()=>{support(c.rx,c.ry,c.ry-20); if(c.ry-b.top<236)jump(c,b.x+s*(b.wall?0:b.w/2-34)+0,b.top-8); else think(c)},5);
}
function toCam(c){
  const first=firstShot; firstShot=false; const p=w2s(c.x[3]+c.fs*14,c.y[3]-14),R=Math.min(sw,sh)*rnd(.3,.4); let hit=first||rnd()<(cover>.3?.12:.5),x,y;
  if(hit){x=rnd(.28,.72)*sw;y=rnd(.3,.66)*sh}else{const a=pick([-1,1]);x=a<0?-R*.8:sw+R*.8;y=rnd(.05,.6)*sh}
  zballs.push({x0:p[0],y0:p[1],x1:x,y1:y,t:0,d:rnd(.85,1.05),R,hit,a:rnd(6),w:rnd(-6,6)}); snd.whoosh(1);
}
function stepCat(c){
  if(c.cold>0&&c.mode!=='ice'&&(c.coldT-=H)<0){c.cold=Math.max(0,Math.floor(c.cold)-1);c.coldT=5}
  if(c.mode==='ice'){c.t=1;stepIce(c);return}
  if(c.mode==='inball'){const b=c.ball,v=hyp(b.vx,b.vy); c.rx=b.x;c.ry=b.y; for(let i=0;i<NP;i++){c.x[i]=c.px[i]=b.x;c.y[i]=c.py[i]=b.y} c.blink-=H;if(c.blink<-.13)c.blink=rnd(1.5,4); c.face=v>190||b.held&&v>60?'dizzy':v>40?'wide':'norm';
    if(!b.held){c.hard-=H; if(v<110||b.down)c.inT-=H; if(c.inT<1.1&&!b.down)b.x+=sin(time*55)*.7*(1.2-c.inT); if(c.inT<0||c.hard<0)smash(b,b.vx)} return}
  if(c.flung>0&&c.mode==='limp'){c.flung-=H;bonk(c)}
  c.t+=H; c.blink-=H; if(c.blink<-.13)c.blink=rnd(1.5,4.5); c.dizzy=Math.max(0,c.dizzy-H); c.talk=Math.max(0,(c.talk||0)-H); if(c.wantSled>0)c.wantSled-=H;
  let rvx=0,rvy=0;
  if(c.mode==='act'){
    c.k=Math.min(1,c.k+H*2.4);
    if(c.ride>=0){
      const s=sled,sg_=s.flip?-1:1,al=(c.ride?20:-24)*S,ux=cos(s.ang),uy=sin(s.ang),nx=uy*sg_,ny=-ux*sg_; c.rx=s.x+ux*al+nx*22; c.ry=s.y+uy*al+ny*22; c.tilt=s.flip?s.ang-Math.PI:s.ang; c.ft=sg_; rvx=s.vx; rvy=s.vy; c.vx=c.vy=0;
      if(c.st!=='pet'||c.t>1){c.anim='ride'; c.face=abs(s.vx)>380?'wide':abs(s.vx)>60?'happy':'norm'}
    } else {
      // state step
      const st=c.st,o=other(c);
      if(st==='go'||st==='chase'){
        if(st==='chase'){c.tgt=o.rx; c.run=true; if(abs(o.rx-c.rx)<62||o.mode!=='act'){if(o.mode==='act'&&o.on&&!o.box&&c.on&&rnd()<.6){jump(c,o.rx+c.fs*70,null); go(o,o.rx-c.fs*rnd(200,400),true)}else think(c)}}
        const dx=c.tgt-c.rx,dir=Math.sign(dx)||1;
        if(c.st===st){
          if(c.on){c.ft=dir; c.want=dir*(c.run?275:98);
            const tnt=c.t>c.dur; if(abs(dx)<12||tnt){const f=c.then; c.want=0; c.tries=0; if(f&&!tnt)f(); else think(c)}
            else if(c.box){const e=c.box.x+dir*c.box.w/2; if((e-c.rx)*dir<26)jump(c,e+dir*rnd(70,105),null,((t,r)=>()=>go(c,t,r))(c.tgt,c.run))}
            else for(const b of boxes)if(b.wall){const e=b.x-dir*b.w/2,d=(e-c.rx)*dir; if(d>-b.w&&d<66&&(c.tgt-e)*dir>0){if((c.tries=(c.tries||0)+1)>2){c.tries=0; go(c,c.rx-dir*rnd(160,420),true); break} const ov=rnd()<.5,cont=((t,r)=>()=>go(c,t,r))(c.tgt,c.run); jump(c,ov?b.x+dir*(b.w/2+62):b.x,ov?null:b.top-8,cont); break}}
          }
        }
      }
      else if(st==='prejump'){if(c.t>c.dur)leap(c)}
      else if(st==='wiggle'){c.face='angry'; if(c.t>c.dur){const d=c.fs*rnd(90,150); jump(c,clamp(c.rx+d,60,W-60),null,()=>{set(c,'dive','headfirst',rnd(1,1.7)); c.ry=surfAt(c.rx); c.cap=1; dig(c.rx,22,12); burst(c.rx,c.ry,34,270,{up:110,dir:-1.57,fan:1,big:6}); snd.poof(.8)})}}
      else if(st==='dive'||st==='sunk'){c.ry=lerp(c.ry,surfAt(c.rx)+2,.05); if(st==='sunk')c.face='dizzy'; if(rnd()<.03)burst(c.rx+rnd(-16,16),c.ry-4,2,90,{up:60,big:3});
        if(c.t>c.dur){burst(c.rx,c.ry-8,30,280,{up:120,dir:-1.57,fan:1.1,big:6}); snd.poof(.6); c.vy=-430; c.vx=0; c.on=false; set(c,'air','air',3); c.after=()=>{set(c,'shake','shake',.95); snd.noise(.5,1800,900,.08,1)}; if(rnd()<.6)snd.meow(c.pitch,c.mad?2:0)}}
      else if(st==='make'){c.face='angry'; c.bR=lerp(0,13,clamp(c.t/c.dur,0,1)); if(rnd()<.14)burst(c.rx+c.fs*36,c.ry-3,2,110,{dir:c.fs>0?-2.4:-.7,big:3.5}); if(((c.t*10)|0)!==c.lc){c.lc=(c.t*10)|0; if(c.lc%2)snd.crunch(.4)} if(!c.box)dig(c.rx+c.fs*36,12,.06);
        if(c.t>c.dur){set(c,'aim','hind',.42); c.face='angry'; c.cam=c.aimCat?0:1}}
      else if(st==='aim'){c.face='angry'; if(!c.aimCat)c.cam=1; if(c.t>c.dur){
          if(c.aimCat){const X=c.x[3]+c.fs*10,Y=c.y[3]-20,m=com(o),tt=clamp(abs(m.x-X)/760,.35,.95); mkBall(X,Y,12,{vx:(m.x-X)/tt+rnd(-60,60),vy:(m.y-Y)/tt-G*tt/2,thrown:1,by:c}); snd.whoosh(.6)}
          else toCam(c); const k=c.cam; c.bR=0; c.mad--; set(c,'throw','hind',.4); c.cam=k; c.face='happy'}}
      else if(st==='air'){}
      else if(c.on){ // standing activities
        if(st==='dig'){if(rnd()<.3)burst(c.rx+c.fs*34,c.ry-3,2,210,{dir:c.fs>0?-2.3:-.85,fan:.35,big:4}); if(!c.box)dig(c.rx+c.fs*38,14,.09); else boxDig(c.box,c.rx+c.fs*34,14,.08); if(((c.t*7)|0)!==c.lc){c.lc=(c.t*7)|0; if(inView(c.rx))snd.crunch(.35)}}
        if(st==='wallow'){if(rnd()<.16)burst(c.rx+rnd(-34,34),c.ry-6,2,130,{up:40,big:3.5}); if(!c.box)dig(c.rx+rnd(-34,34),16,.018)}
        if(st==='shake'&&c.t<.7){c.cap=Math.max(0,c.cap-H*2.2); if(rnd()<.6)burst(c.rx+rnd(-30,30),c.ry-40*S,2,240,{big:3.6})}
        if(st==='nap'&&((c.zz=(c.zz||0)+H)>1)){c.zz=0; floats.push({x:c.x[3]+14,y:c.y[3]-24,s:'z',c:'#fff',t:0,l:1.6,v:26})}
        if(st==='flakes'&&c.t>c.dur*.5&&!c.hp){c.hp=1; c.vy=-330; c.on=false; const d=c.dur-c.t; c.after=()=>{set(c,'sit','sit',.8)}; c.st='air'}
        if(c.t>c.dur){c.hp=0; think(c)}
      } else if(c.t>4)think(c);
      // root physics
      const py=c.ry;
      if(c.on){
        if(c.box&&!c.box.wall){c.rx+=c.box.vx*H; c.ry+=c.box.vy*H}
        c.vx+=clamp(c.want-c.vx,-1700*H,1700*H); c.rx=clamp(c.rx+c.vx*H,44,W-44);
        if(st!=='sunk'&&st!=='dive'){support(c.rx,c.ry,c.ry-20); if(SUP.y>c.ry+18){c.on=false; c.box=null; c.vy=0; if(c.st!=='go')set(c,'air','air',4); else c.anim='air'} else {if(SUP.b!==c.box){c.box=SUP.b} c.ry=lerp(c.ry,SUP.y,.3)}}
        const m=c.box||c.st==='sunk'||c.st==='dive'?0:Math.atan(slopeAt(c.rx))*(c.anim==='walk'||c.anim==='dig'||c.anim==='crouch'?.95:.35); c.tilt=lerp(c.tilt,m,.09);
        if(c.anim==='walk'&&abs(c.vx)>30){const h=(c.ph/Math.PI)|0; if(h!==c.lh){c.lh=h; const f=c.rx+c.fs*(h%2?26:-24)*S; if(c.box)boxDig(c.box,f,8,1.4); else dig(f,7,2.2); if(abs(c.vx)>180)burst(f,surfAt(f)-1,3,110,{dir:c.fs>0?-2.5:-.64,big:3.2}); if(inView(c.rx)&&abs(c.vx)>150)snd.crunch(.22)}}
      } else {
        c.vy+=G*H; c.ry+=c.vy*H; c.rx=clamp(c.rx+c.vx*H,44,W-44); c.tilt=lerp(c.tilt,0,.05); if(c.st==='go')c.anim='air';
        for(const b of boxes)if(b.wall&&abs(c.rx-b.x)<b.w/2+10&&c.ry>b.top+26){const s=c.rx<b.x?-1:1; c.rx=b.x+s*(b.w/2+10); if(c.vx*s<0)c.vx=0}
        support(c.rx,c.ry,py);
        if(c.vy>=0&&c.ry>=SUP.y){const v=c.vy; c.ry=SUP.y; c.on=true; c.box=SUP.b; c.vy=0; c.vx*=.4; burst(c.rx,c.ry,6+v*.02,90+v*.15,{up:40}); if(c.box){boxDig(c.box,c.rx,30,7); if(!c.box.wall)c.box.om+=clamp((c.rx-c.box.x)*.003+c.vx*.0012,-.5,.5)} else dig(c.rx,20,clamp(v*.014,2,10)); snd.crunch(.8);
          for(const i of[0,1,2,3])c.py[i]-=clamp(v,0,700)*H*.5;
          const f=c.after; c.after=null; if(f)f(); else if(c.st==='go')c.anim='walk'; else set(c,'land','crouch',.16)}
      }
      rvx=c.vx+(c.box?c.box.vx:0); rvy=c.on?0:c.vy;
      // nudges loose snowballs
      if(c.on&&abs(c.vx)>40)for(const b of balls)if(!b.held&&!b.up&&!b.down&&b.r<46&&abs(b.y+b.r-c.ry)<26&&(b.x-c.rx)*c.fs>0&&abs(b.x-c.rx)<b.r+34){b.vx=lerp(b.vx,c.vx*1.25,.12); if(b.r<18&&rnd()<.02)b.vy-=190}
    }
    c.f=clamp(c.f+(c.ft-c.f)*.09,-1,1); if(abs(c.f)<.12)c.f=c.ft*.12; c.fs=c.f<0?-1:1;
    pose(c);
    if(c.st==='pet'&&c.t<1)c.face='happy';
  }
  // point integration
  const act=c.mode==='act', D=act?lerp(.997,.82,c.k):.9985, sx=rvx*H, sy=rvy*H, gr=G*H*H*(act?1-c.k*.92:1);
  for(let i=0;i<NP;i++){
    let vx=c.x[i]-c.px[i],vy=c.y[i]-c.py[i]; vx=sx*(act?c.k:0)+(vx-sx*(act?c.k:0))*D; vy=sy*(act?c.k:0)+(vy-sy*(act?c.k:0))*D;
    const v=hyp(vx,vy); if(v>16){vx*=16/v;vy*=16/v}
    c.px[i]=c.x[i]; c.py[i]=c.y[i]; c.x[i]+=vx; c.y[i]+=vy+gr*(i>17?.6:1);
    if(act){const k=KM(i)*c.k*(c.st==='sunk'?.5:1); c.x[i]+=(c.tx[i]-c.x[i])*k; c.y[i]+=(c.ty[i]-c.y[i])*k}
  }
  if(c.mode==='held'){const p=c.held,i=c.gi,ty=Math.min(p.wy-8,surfAt(p.wx)-RAD[i]); let dx=(p.wx-c.x[i])*.3,dy=(ty-c.y[i])*.3; const d=hyp(dx,dy); if(d>14){dx*=14/d;dy*=14/d} c.x[i]=c.px[i]+dx; c.y[i]=c.py[i]+dy;
    if(rnd()<.05){const k=6+2*(rnd(4)|0); c.px[k]-=rnd(-2.4,2.4); c.py[k]-=rnd(-2,2)} if(rnd()<.02)c.px[17]-=rnd(-3,3)}
  // links
  const its=act?2:5;
  for(let n=0;n<its;n++)for(let j=0;j<LINK.length;j++){const l=LINK[j],a=l[0],b=l[1],dx=c.x[b]-c.x[a],dy=c.y[b]-c.y[a],d=hyp(dx,dy)||.01; if(l[3]&&d>=l[2])continue;
    let wa=IM[a],wb=IM[b]; if(c.mode==='held'){if(a===c.gi)wa=0;if(b===c.gi)wb=0} const e=(d-l[2])/d/(wa+wb||1)*(l[3]?.5:1)*(act?.6:1); c.x[a]+=dx*e*wa; c.y[a]+=dy*e*wa; c.x[b]-=dx*e*wb; c.y[b]-=dy*e*wb}
  // point collisions while the muscles are limp
  if(!act){
    let ground=0;
    for(let i=0;i<18;i++){const vx=c.x[i]-c.px[i],vy=c.y[i]-c.py[i]; if(coll(c.x[i],c.y[i],RAD[i],i<4?7:5)){c.x[i]=C.x; c.y[i]=C.y; const vn=vx*C.nx+vy*C.ny; if(i<4)ground|=C.b?2:1;
        if(i<4&&vn<-2.6&&c.mode==='limp'){burst(C.x,C.y+RAD[i],5,-vn*40,{up:40}); if(!C.b)dig(C.x,16,4); else if(!C.b.wall)C.b.om+=clamp(vx*.05,-.3,.3); if(vn<-4)snd.crunch(1)}
        let tx=vx-vn*C.nx,ty=vy-vn*C.ny; const f=.955,bn=vn<-2.5?-vn*.22:0; c.px[i]=c.x[i]-(tx*f+C.nx*bn); c.py[i]=c.y[i]-(ty*f+C.ny*bn); if(C.b&&!C.b.wall)c.px[i]-=C.b.vx*H*.05}}
    if(c.mode==='held'){let t=0;for(let i=0;i<4;i++)if(c.y[i]+RAD[i]>surfAt(c.x[i])-10)t=1; const m=abs(c.x[1]-c.px[1]);
      if(t&&m>.25){c.coat+=Math.min(m,12)/430; if(rnd()<.22)burst(c.x[1],surfAt(c.x[1])-4,2,120,{up:50,big:4}); dig(c.x[1],20,Math.min(m*.12,.5)); c.cr=(c.cr||0)+m; if(c.cr>26){c.cr=0;snd.crunch(.8)}} else c.coat=Math.max(0,c.coat-H*.12); if(c.coat>=1){intoBall(c);return}}
    else c.coat=0;
    if(c.mode==='limp'){
      c.limpT+=H; const m=com(c),v=hyp(m.vx,m.vy); if(c.x[4]-c.x[3]>3)c.fs=c.f=c.ft=1; else if(c.x[4]-c.x[3]<-3)c.fs=c.f=c.ft=-1;
      const near=mount(c,m);
      if(!near){
        if(c.sink&&ground&1&&c.limpT>.18)sinkIn(c);
        else if(!c.sink&&c.soft&&c.limpT>.12&&!ground&&v<560){wake(c,'air','air',4); c.vx=m.vx; c.vy=m.vy; c.on=false; c.box=null; c.soft=0; c.after=()=>set(c,'land','crouch',.25)}
        else if(ground&&v<85){c.rest+=H; if(c.rest>.28){if(c.sink&&ground&2){c.sink=false; wake(c,'dazed','wallow',1.6); c.face='dizzy'; c.dizzy=1.6}else{wake(c,'shake','shake',.95); c.cap=Math.max(c.cap,.6)}}}
        else c.rest=0;
        if(c.limpT>4.5)wake(c,'shake','shake',.95);
      }
    }
  } else for(let i=13;i<20;i++){const s=surfAt(c.x[i])+3; if(c.y[i]>s&&c.st!=='sunk'&&c.st!=='dive')c.y[i]=s}
}
function mount(c,m){
  if(!(c.wantSled>0)||sled.cool>0||sled.held)return false; if(abs(m.x-sled.x)>86||m.y>sled.y+20||m.y<sled.y-130||hyp(m.vx-sled.vx,m.vy-sled.vy)>900)return false;
  let i=(m.x-sled.x)*(sled.flip?-1:1)>0?1:0; if(sled.riders[i])i^=1; if(sled.riders[i])return false;
  sled.riders[i]=c; c.ride=i; c.mode='act'; c.k=.1; c.wantSled=0; c.sink=false; c.box=null; c.on=true; set(c,'ride','ride',99); c.mad=0; sled.peak=0; sled.wow=0; sled.rest=-1; snd.thud(); snd.meow(c.pitch,0); hearts.push({x:c.x[3],y:c.y[3]-30,t:0,l:1}); return true;
}
function ballsVsCats(){
  for(const b of balls){if(b.held||b.down||b.up)continue; if(b.cool>0){b.cool-=H;continue} const v=hyp(b.vx,b.vy); if(v<240||(!b.thrown&&b.r<26))continue;
    for(const c of cats){if(c===b.by&&b.age<.6||c.mode==='held'||c.mode==='inball'||c.mode==='act'&&c.st==='dive')continue;
      const act=c.mode==='act',sunk=act&&c.st==='sunk';
      if(b.thrown&&!b.seen&&act&&!sunk&&c.st!=='air'&&c.on&&c.ride<0&&abs(c.rx-b.x)<170&&(c.rx-b.x)*b.vx>0){b.seen=1; if(rnd()<.12&&!c.mad&&!c.cold){jump(c,c.rx+pick([-60,60]),null); leap(c)}}
      let h=false; if(sunk)h=abs(b.x-c.rx)<b.r+40&&b.y+b.r>c.ry-86; else if(c.mode==='ice')h=hyp(b.x-c.rx,b.y-c.ry+18)<b.r+58; else for(let i=0;i<4;i++)if(hyp(c.x[i]-b.x,c.y[i]-b.y)<b.r+17*S){h=true;break}
      if(!h)continue; const mine=!b.by; shake=Math.max(shake,calm?0:3);
      if(c.mode==='ice'){c.ice.vx+=b.vx*clamp(b.r/70,.12,.7);c.ice.vy-=70;pop(b.x,b.y,5);snd.bell(2349)}
      else{const fz=!b.cat&&chill(c); if(sunk){pop(c.rx,c.ry-40,6);c.t=Math.min(c.t,c.dur*.45);snd.meow(c.pitch,1);if(mine)done(1)} else hitCat(c,b.vx,b.vy,b.r,mine); if(fz)freeze(c,b.vx)}
      if(b.r<34)smash(b,b.vx); else{b.vx*=.6;b.thrown=.5;b.cool=.6} return}}
}

/* ───────── snow on the screen ───────── */
const zballs=[],drips=[]; let firstShot=true,cover=0,CW=1,CH=1,cell=18,mask=new Uint8Array(1),peak=0,fade=0,cleared=0;
function markC(x,y,r,v){const a=Math.max(0,((x-r)/cell)|0),b=Math.min(CW-1,((x+r)/cell)|0),c=Math.max(0,((y-r)/cell)|0),d=Math.min(CH-1,((y+r)/cell)|0); for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)if(hyp((i+.5)*cell-x,(j+.5)*cell-y)<r)mask[j*CW+i]=v}
function recount(){let n=0; for(const m of mask)n+=m; cover=n/mask.length; return n}
const wetAt=(x,y)=>mask[clamp((y/cell)|0,0,CH-1)*CW+clamp((x/cell)|0,0,CW-1)];
const wet=(x,y,m=0)=>cover>0&&!fade&&(wetAt(x,y)||m&&(wetAt(x-m,y)||wetAt(x+m,y)||wetAt(x,y-m)||wetAt(x,y+m)));
function splat(x,y,R){
  if(fade){sg.clearRect(0,0,sw,sh);mask.fill(0);fade=0} const l=[[x,y,R*.6]]; const n=15;
  for(let i=0;i<n;i++){const a=i/n*TAU+rnd(-.16,.16),q=rnd(.75,1.25),br=rnd(.15,.27)*R; for(let s=0;s<4;s++){const d=R*(.45+s*.17)*q; l.push([x+cos(a)*d,y+sin(a)*d*.95,br*(1-s*.2)])}}
  for(let i=0;i<16;i++){const a=rnd(TAU),d=R*rnd(1.05,1.6); l.push([x+cos(a)*d,y+sin(a)*d,R*rnd(.02,.075)])}
  const dr=(ox,oy,k,f)=>{sg.fillStyle=f;sg.beginPath();for(const[a,b,r]of l){sg.moveTo(a+ox+r*k,b+oy);sg.arc(a+ox,b+oy,r*k,0,TAU)}sg.fill()};
  dr(R*.02,R*.05,1.03,'rgba(120,140,205,.55)'); dr(0,0,1,'#dfe7fb'); dr(-R*.018,-R*.028,.93,'#f8faff'); dr(-R*.03,-R*.05,.7,'#fff');
  sg.fillStyle='rgba(176,192,236,.5)'; for(let i=0;i<34;i++){const a=rnd(TAU),d=R*.62*Math.sqrt(rnd()),r=R*rnd(.012,.045); sg.beginPath(); sg.ellipse(x+cos(a)*d,y+sin(a)*d,r*1.5,r,rnd(3),0,TAU); sg.fill()}
  for(const[a,b,r]of l)markC(a,b,r,1); for(let i=0;i<5;i++)drips.push({x:x+rnd(-.5,.5)*R,y:y+R*rnd(.3,.6),r:R*rnd(.05,.1),v:rnd(20,60),t:0,l:rnd(1.4,3)});
  recount(); peak=Math.max(peak,cover); snd.splat(); shake=calm?0:13;
}
function wipe(x0,y0,x1,y1){
  const w=Math.max(66,Math.min(sw,sh)*.17); sg.save(); sg.globalCompositeOperation='destination-out'; sg.lineCap='round'; sg.beginPath(); sg.moveTo(x0,y0); sg.lineTo(x1+.01,y1);
  sg.lineWidth=w*1.22; sg.globalAlpha=.35; sg.stroke(); sg.lineWidth=w; sg.globalAlpha=1; sg.stroke(); sg.restore();
  const n=Math.ceil(hyp(x1-x0,y1-y0)/10)+1; for(let i=0;i<=n;i++)markC(lerp(x0,x1,i/n),lerp(y0,y1,i/n),w*.56,0);
  for(const d of drips)if(hyp(d.x-x1,d.y-y1)<w*.7)d.t=9;
  if(rnd()<.5){const p=s2w(x1,y1); burst(p[0],p[1],3,150,{big:7})} snd.wipe(); recount(); if(cover<Math.max(.012,peak*.13)&&!fade){fade=1; drips.length=0; cleared++; done(2); snd.bell(1319); snd.bell(1760,.1)}
}
function stepSplat(dt){
  for(let i=zballs.length-1;i>=0;i--){const z=zballs[i]; z.t+=dt; if(z.t>=z.d){zballs.splice(i,1); if(z.hit)splat(z.x1,z.y1,z.R)}}
  for(let i=drips.length-1;i>=0;i--){const d=drips[i]; d.t+=dt; if(d.t>d.l){drips.splice(i,1);continue} d.y+=d.v*dt*(1-d.t/d.l); const r=d.r*(1-d.t/d.l*.6); sg.fillStyle='#f8faff'; sg.beginPath(); sg.arc(d.x,d.y,r,0,TAU); sg.fill(); markC(d.x,d.y,r,1)}
  if(fade){sg.save(); sg.globalCompositeOperation='destination-out'; sg.fillStyle='rgba(0,0,0,.16)'; sg.fillRect(0,0,sw,sh); sg.restore(); fade+=dt; if(fade>1.5){fade=0; cover=peak=0; mask.fill(0); sg.clearRect(0,0,sw,sh)}}
}
const zpos=z=>{const p=clamp(z.t/z.d,0,1),e=p*p; return[lerp(z.x0,z.x1,p),lerp(z.y0,z.y1,p)-sin(p*Math.PI)*sh*.16,lerp(9,z.R*.62,e)]};

/* ───────── wordless hints: a hand demonstrates the next gesture ───────── */
// 0 roll, 1 throw at a cat, 2 wipe the screen, 3 snowman, 4 sled, 5 pan, 6 rub a cat in the snow, 7 throw a cat at a cat
let got=[0,0,0,0,0,0,0,0],idle=0,demo=null; try{const v=JSON.parse(localStorage.getItem('snowcats-2'));if(Array.isArray(v)&&v.length<=8)got=got.map((_,i)=>v[i]?1:0)}catch(e){}
if(got[2])firstShot=false;
function done(i){if(got[i])return; got[i]=1; demo=null; idle=-1.5; try{localStorage.setItem('snowcats-2',JSON.stringify(got))}catch(e){} if(i!==5)[1047,1319,1568].forEach((n,k)=>snd.bell(n,k*.08))}
const seen=o=>o.x>cam.x-vw/2+50&&o.x<cam.x+vw/2-50, catAt=c=>({x:c.x[2],y:c.y[2]});
const loose=(a,b)=>balls.filter(q=>!q.up&&!q.down&&!q.held&&q.r>=a&&q.r<=b&&seen(q));
const freeCat=()=>cats.filter(c=>c.mode==='act'&&c.ride<0&&c.st!=='sunk'&&c.st!=='air'&&seen({x:c.x[2]})).sort((a,b)=>abs(a.x[2]-cam.x)-abs(b.x[2]-cam.x))[0];
const rollDemo=(d,r)=>{const x=cam.x-d/2;return{k:'roll',a:{x,y:surfAt(x)+6},b:{x:x+d,y:surfAt(x+d)+6},r}};
function nextDemo(){
  if(cover>0&&!fade){let x=0,y=0,n=0;for(let j=0;j<CH;j++)for(let i=0;i<CW;i++)if(mask[j*CW+i]){x+=i;y+=j;n++} return n?{k:'wipe',x:(x/n+.5)*cell,y:(y/n+.5)*cell}:null}
  if(!got[0])return rollDemo(vw*.34,26);
  const c=freeCat();
  if(!got[1]){const b=loose(9,46)[0]; if(!b)return rollDemo(vw*.2,16); if(!c)return null; return{k:'throw',a:b,c}}
  if(!got[4]){if(!inView(sled.x,60))return got[5]?null:{k:'pan',d:sled.x<cam.x?1:-1}; if(sled.riders[0]||sled.riders[1]||!c)return null; return{k:'carry',c,b:{x:sled.x,y:sled.y-58}}}
  if(!got[3]){const l=loose(20,64).sort((a,b)=>b.r-a.r),st=balls.find(q=>q.down&&!q.up&&count(q)===2&&seen(q)); if(st&&l[0]){const m=l[l.length-1];return{k:'stack',a:m,q:st}} if(l.length>1)return{k:'stack',a:l[l.length-1],q:l[0]}; return rollDemo(vw*.5,40)}
  if(!got[6]&&c)return{k:'rub',c};
  if(!got[7]){const l=cats.filter(q=>q.mode==='act'&&q.ride<0&&q.on&&seen({x:q.x[2]})); if(l.length>1&&abs(l[0].rx-l[1].rx)>150)return{k:'throw',a:{x:l[0].x[1],y:l[0].y[1],r:20,cat:l[0]},c:l[1]}}
  if(!got[5])return{k:'pan',d:cam.x<W/2?1:-1};
  return null;
}
const glove=new Path2D('M-8 6C-8-5 8-5 8 6L8 30C10 25 20 25 21 31C24 27 32 29 32 35C36 32 42 35 42 41L42 58C42 74 34 82 18 82C4 82-3 76-10 66L-24 47C-29 39-20 32-13 38L-8 43Z');
function hand(x,y,press,al){ // white glove, fingertip at x,y
  g.save(); g.globalAlpha=al; if(press){g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=3.5;g.beginPath();g.arc(x,y,17+3*sin(time*9),0,TAU);g.stroke()}
  g.translate(x,y); g.rotate(-.32); const z=press?.95:1.06; g.scale(z,z); g.lineJoin='round'; g.lineCap='round';
  g.fillStyle='#e5484d';g.strokeStyle='#2e3773';g.lineWidth=3.5;g.beginPath();g.rect(-3,76,42,18);g.fill();g.stroke();
  g.lineWidth=7;g.stroke(glove);g.fillStyle='#fff';g.fill(glove);g.strokeStyle='#a9b8ea';g.lineWidth=2.6;g.beginPath();g.moveTo(8,31);g.lineTo(8,44);g.moveTo(21,33);g.lineTo(21,45);g.moveTo(32,37);g.lineTo(32,47);g.stroke(); g.restore();
}
function drawDemo(dt){
  if(ptr.size){idle=Math.min(idle,0);demo=null;return} idle+=dt; if(idle<(got[0]?4:1.2)&&!demo)return;
  if(!demo){demo=nextDemo(); if(!demo){idle=2.5;return} demo.t=0}
  const d=demo; d.t+=dt; const D=d.k==='rub'?3:d.k==='roll'?2.4:d.k==='wipe'?2.2:2.1,p=d.t/D; if(p>=1){demo=null;idle=got[0]?1.5:.3;return}
  const al=Math.min(1,p*7,(1-p)*6),m=ease((p-.16)/.62),press=p>.13&&p<.82; let x,y;
  const ghost=(X,Y,R,a=.8)=>{g.save();g.globalAlpha=al*a;drawBall({x:X,y:Y,r:R*sc,a:X*.03});g.restore()};
  const trail=f=>{g.save();g.globalAlpha=al*.9;g.strokeStyle='#fff';g.lineWidth=4;g.lineCap='round';g.setLineDash([1,11]);g.beginPath();for(let i=0;i<=20;i++){const q=f(i/20);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}g.stroke();g.restore()};
  if(d.k==='roll'){const wx=lerp(d.a.x,d.b.x,m),R=lerp(6,d.r,m),q=w2s(wx,surfAt(wx)+4); if(p>.13)ghost(q[0],q[1]-R*sc,R,1); x=q[0];y=q[1]-R*sc*.4}
  else if(d.k==='wipe'){const w=Math.min(sw,sh)*.2; x=d.x+sin(m*TAU*2)*w; y=d.y+(m-.5)*w*1.6}
  else if(d.k==='rub'){if(d.c.mode!=='act'){demo=null;return} if(p<.16||!d.p0)d.p0=catAt(d.c); const e=clamp((p-.16)/.62,0,1),wx=d.p0.x+sin(e*TAU*2)*95,w=clamp(e*6,0,1),q=w2s(wx,lerp(d.p0.y,surfAt(wx)-12,w)); if(e>.12)ghost(q[0],q[1]-16*sc,lerp(8,46,e),.85); x=q[0];y=q[1]}
  else if(d.k==='pan'){const w=d.d*Math.min(sw*.42,300); x=sw*.5+(m-.5)*w;y=sh*.3; trail(t=>[sw*.5+(t-.5)*w,sh*.3])}
  else if(d.k==='throw'){if(d.a.dead||d.c.mode!=='act'){demo=null;return} const A=w2s(d.a.x,d.a.y),T=catAt(d.c),B=w2s(T.x,T.y),up=Math.max(50,abs(B[0]-A[0])*.32),f=t=>[lerp(A[0],B[0],t),lerp(A[1],B[1],t)-4*up*t*(1-t)];
    const e=ease((p-.16)/.34)*.3,q=f(e); x=q[0];y=q[1]; trail(f); const b=f(p<.5?e:lerp(.3,1,clamp((p-.5)/.32,0,1))); if(p<.84){if(d.a.cat){g.save();g.globalAlpha=al*.85;drawHead(d.a.cat,b[0],b[1],sc*1.1,sc*1.1,p*9);g.restore()}else ghost(b[0],b[1],Math.min(d.a.r,20))} if(p>.5){hand(x,y,false,al*(1-clamp((p-.5)*5,0,1)));return}}
  else{let A,B; if(d.k==='carry'){if(d.c.mode!=='act'){demo=null;return} if(p<.16||!d.p0)d.p0=catAt(d.c); A=w2s(d.p0.x,d.p0.y);B=w2s(d.b.x,d.b.y)}
    else{if(d.a.dead||d.q.dead){demo=null;return} A=w2s(d.a.x,d.a.y);B=w2s(d.q.x,d.q.y-(d.q.r+d.a.r)*.84)}
    const up=Math.max(40,abs(B[0]-A[0])*.18),f=t=>[lerp(A[0],B[0],t),lerp(A[1],B[1],t)-4*up*t*(1-t)],q=f(m); trail(f); if(d.k==='stack')ghost(q[0],q[1],d.a.r); x=q[0];y=q[1]}
  hand(x,y,press,al);
}

/* ───────── camera and touch ───────── */
const cam={x:MAP.start,y:0,oy:0,v:0,to:null}; let sw=1,sh=1,sc=1,vw=1,vh=1,top0=0,dpr=1,shake=0;
const vt=()=>top0+cam.y; // top of the visible area in world space
const w2s=(x,y)=>[(x-cam.x+vw/2)*sc,(y-vt())*sc], s2w=(x,y)=>[x/sc+cam.x-vw/2,y/sc+vt()];
const camT=x=>Math.min(0,(land(clamp(x-vw*.2,0,W))+2*land(x)+land(clamp(x+vw*.2,0,W)))/4+10);
const camClamp=x=>vw>=W?W/2:clamp(x,vw/2,W-vw/2);
const ptr=new Map();
const arrow=()=>got[0]&&got[1]&&!got[4]&&!inView(sled.x,30)?(sled.x<cam.x?38:sw-38):0; // arrow to the sled
function down(e){
  e.preventDefault(); snd.init(); const x=e.clientX,y=e.clientY; try{cv.setPointerCapture(e.pointerId)}catch(_){}
  const q0=arrow(); if(q0&&hyp(x-q0,y-sh*.5)<48){cam.to='sled';cam.v=0;return}
  const[wx,wy]=s2w(x,y),p={id:e.pointerId,x,y,sx:x,sy:y,wx,wy,t0:performance.now(),h:[[performance.now(),x,y]],mode:'none',o:null,mv:0}; ptr.set(e.pointerId,p); cam.to=null;
  for(let i=zballs.length-1;i>=0;i--){const q=zpos(zballs[i]); if(hyp(q[0]-x,q[1]-y)<q[2]+44){zballs.splice(i,1); const w=s2w(q[0],q[1]); burst(w[0],w[1],40,300,{big:8}); snd.poof(1); pop(w[0],w[1],8); return}}
  if(wet(x,y,34)){p.mode='wipe'; wipe(x,y,x,y); return}
  let best=1,o=null,k=0; const slop=Math.max(12,14/sc);
  for(const c of cats)if(c.mode==='ice'){const d=hyp(c.rx-wx,(c.ry-20-wy)*.85)/(58+slop*.5);if(d<best){best=d;o=c;k=1;p.mode='cat'}}else if(c.mode!=='inball')for(let i=0;i<18;i++){const d=hyp(c.x[i]-wx,c.y[i]-wy)/(RAD[i]+slop); if(d<best){best=d;o=c;k=i;p.mode='cat'}}
  for(const b of balls){const d=hyp(b.x-wx,b.y-wy)/(b.r+slop); if(d<best*(b.r<20?1.1:.95)){best=d;o=b;p.mode='ball'}}
  if(!o){const d=hyp(sled.x-wx,(sled.y-12-wy)*1.5); if(d<74){o=sled;p.mode='sled'}}
  if(o){p.o=o; p.k=k; if(p.mode==='ball')p.lift=1; return}
  for(const b of boxes)if(!b.wall&&abs(wx-b.x)<b.w/2+10&&wy>b.top-26&&wy<b.top+b.h+16){p.mode='swing';p.o=b;return}
  let s=surfAt(wx); for(const b of boxes)if(b.wall&&abs(wx-b.x)<b.w/2&&wy>b.top-30&&wy<b.top+30){boxDig(b,wx,22,9); s=b.top-6}
  if(wy>s-30){const b=mkBall(wx,s-8,7); b.y=Math.min(wy,s-6); p.mode='ball'; p.o=b; p.fresh=1; b.held=p; dig(wx,14,7); burst(wx,s,8,120,{up:60}); snd.crunch(1); return}
  p.mode='pan'; p.cx=cam.x; cam.v=0;
}
function grab(p){
  if(p.on||!p.o)return; p.on=1; const o=p.o;
  if(p.mode==='cat'){if(o.held||o.mode==='held'||o.mode==='inball'){p.mode='none';return} if(o.mode==='ice'){o.held=p;snd.bell(1976);return} goLimp(o); o.coat=0; o.mode='held'; o.held=p; o.gi=[0,1,2,3,3,2,2,0,0,2,2,0,0,0,14,15,16,17][p.k]; if(p.k%4<3&&p.k>4&&p.k<13&&p.k%2===0)o.gi=p.k; o.sink=false; o.face='wide'; o.dizzy=0; snd.meow(o.pitch,1); burst(o.x[1],o.y[1]+20,8,100)}
  else if(p.mode==='ball'){if(o.held){p.mode='none';return} if(o.down){o.down.up=null;o.down=null} o.held=p; o.thrown=0; snd.crunch(.8)}
  else if(p.mode==='sled')sled.held=p;
}
function move(e){
  const p=ptr.get(e.pointerId); if(!p)return; e.preventDefault(); const x=e.clientX,y=e.clientY,ox=p.x,oy=p.y; p.x=x;p.y=y; p.mv=Math.max(p.mv,hyp(x-p.sx,y-p.sy)); [p.wx,p.wy]=s2w(x,y);
  const n=performance.now(); p.h.push([n,x,y]); while(p.h.length>2&&n-p.h[0][0]>90)p.h.shift();
  if(p.mode==='pan'&&wet(x,y,20))p.mode='wipe'; if(p.mode==='wipe')wipe(ox,oy,x,y); else if(p.mode==='pan'){const d=(ox-x)/sc; cam.x=camClamp(cam.x+d); cam.oy=clamp(cam.oy+(oy-y)/sc,-340,150); cam.v=lerp(cam.v,d*60,.3); if(p.mv>90)done(5)} else if(p.mv>7&&!p.fresh)grab(p);
}
function vel(p){const a=p.h[0],b=p.h[p.h.length-1],n=performance.now(); if(n-b[0]>110)return[0,0]; const d=Math.max(16,b[0]-a[0])/1000; return[(b[1]-a[1])/d/sc,(b[2]-a[2])/d/sc]}
function drop(e){
  const p=ptr.get(e.pointerId); if(!p)return; ptr.delete(e.pointerId); const o=p.o; let[vx,vy]=vel(p); const tap=p.mv<9&&performance.now()-p.t0<320;
  if(p.mode==='cat'){
    if(o.held===p&&o.mode==='ice'){o.held=null;const v=hyp(vx,vy),k=v>1000?1000/v:1;o.ice.vx=vx*k*.8;o.ice.vy=vy*k*.8;return}
    if(tap&&o.mode==='ice'){o.ice.t-=1.7;o.ice.sh=6;snd.tone(2200,1500,.07,.2);return}
    if(o.held===p){o.held=null; goLimp(o); o.wantSled=.9; const v=hyp(vx,vy),k=(v>1250?1250/v:1)*.9; let fvx=vx*k,fvy=vy*k; if(v>430){const m=com(o),q={x:m.x,y:m.y,r:38};aim(q,fvx,fvy,o);fvx=q.vx;fvy=q.vy;o.flung=1.6;o.by=1} for(let i=0;i<NP;i++){o.px[i]=o.x[i]-fvx*H; o.py[i]=o.y[i]-fvy*H} o.soft=v<430?1:0; if(v>650)snd.meow(o.pitch,1)}
    else if(tap&&o.mode==='act'&&o.st!=='sunk'&&o.st!=='dive'){hearts.push({x:o.x[3],y:o.y[3]-34,t:0,l:1.2},{x:o.x[3]+16,y:o.y[3]-26,t:-.15,l:1.2}); snd.purr(); if(rnd()<.6)snd.meow(o.pitch,0); if(o.ride<0&&o.on&&!o.mad)set(o,'pet','sit',1.5); o.face='happy'}
    else if(tap&&(o.st==='sunk'||o.st==='dive'))o.t=o.dur;
  }
  else if(p.mode==='ball'){
    if(o.held===p){o.held=null; const v=hyp(vx,vy);
      if(p.fresh&&tap){o.r=Math.max(o.r,13); o.vy=-210; o.vx=rnd(-30,30); o.drop=0; return}
      if(v>380){let k=Math.min(1.12,1500/v); vx*=k; vy*=k; aim(o,vx,vy); vx=o.vx; vy=o.vy; if(o.y+o.r>surfAt(o.x)-4&&vy>-60)o.thrown=0; else{o.thrown=1; o.by=null; o.seen=0; o.age=0; snd.whoosh(.8)}} else{o.vx=vx*.8;o.vy=vy*.8}
      o.drop=o.thrown?0:.5; if(!o.thrown){const q=stackSpot(o); if(q)join(o,q)}}
    else if(tap&&o.cat){smash(o)}
    else if(tap&&!o.held){const r=root(o); if(count(o)>1){const t=tip(o); t.hat=(t.hat+1)%4; r.wv+=2; snd.bell(1175); snd.bell(1568,.07); burst(t.x,t.y-t.r,8,120)} else {o.vy-=230; snd.crunch(.8)}}
  }
  else if(p.mode==='sled'&&sled.held===p){sled.held=null; sled.cool=.15; const v=hyp(vx,vy),k=v>700?700/v:1; for(const q of[sled.a,sled.b]){q.px=q.x-vx*k*.7*H;q.py=q.y-vy*k*.7*H} sled.peak=0;sled.wow=0}
}
const tgt=c=>c.mode==='ice'?{x:c.rx,y:c.ry-20}:c.mode==='act'&&c.st==='sunk'?{x:c.rx,y:c.ry-36}:com(c);
function aim(b,vx,vy,me){ // gentle aim assist
  let bd=.62,bc=null; for(const c of cats){if(c===me||c.held||c.mode==='inball')continue; const m=tgt(c),dx=m.x-b.x,dy=m.y-b.y,d=hyp(dx,dy); if(d<40||d>1300)continue; const t=d/hyp(vx,vy)*1.05,wx=dx/t,wy=dy/t-G*t/2; for(const[ax,ay]of[[dx,dy],[wx,wy]]){let a=abs(Math.atan2(ay,ax)-Math.atan2(vy,vx)); if(a>Math.PI)a=TAU-a; if(vy/hyp(vx,vy)<ay/hyp(ax,ay)&&vx*dx>0&&abs(vx)>abs(vy)*.45)a*=.55; if(a<bd){bd=a;bc=c}}}
  if(bc){const m=tgt(bc),dx=m.x-b.x,dy=m.y-b.y,lead=bc.mode==='act'&&bc.on&&bc.st!=='sunk'?bc.vx*.8:0; let t=clamp(hyp(dx,dy)/hyp(vx,vy)*1.05,.12,.95);
    const clear=t=>{const ux=dx/t+lead,uy=dy/t-G*t/2; for(let i=1;i<15;i++){const q=t*i/16,X=b.x+ux*q,Y=b.y+uy*q+G*q*q/2; for(const w of boxes)if(abs(X-w.x)<w.w/2+b.r+4&&Y+b.r+4>w.top-10&&Y-b.r<w.top+w.h)return false; if(Y+b.r*.5>surfAt(X)+8)return false} return true};
    const c0=[t]; for(let u=.08;u<1.2;u+=.08)c0.push(t+u,t-u*.5); t=c0.find(u=>u>.12&&u<1.3&&clear(u))||t; vx=dx/t+lead; vy=dy/t-G*t/2} /* lob over walls */
  b.vx=vx;b.vy=vy;
}
cv.addEventListener('pointerdown',down); cv.addEventListener('pointermove',move); for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,drop);
for(const n of['touchstart','touchmove','touchend','gesturestart','gesturechange','dblclick','contextmenu','selectstart'])document.addEventListener(n,e=>{if(!e.target.closest||!e.target.closest('button'))e.cancelable&&e.preventDefault()},{passive:false});
let full=false; const wakeUp=()=>{snd.init(); if(full)return; full=true; // first tap: sound, fullscreen, wake lock
  if(matchMedia('(pointer:coarse)').matches){const e=document.documentElement,f=e.requestFullscreen||e.webkitRequestFullscreen; try{const r=f&&f.call(e);r&&r.catch&&r.catch(()=>{})}catch(_){}}
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').catch(()=>{})}catch(_){}};
document.addEventListener('touchend',wakeUp,{passive:true}); document.addEventListener('mouseup',wakeUp);
function focus(){ // what the camera follows: sled, cat ball, frozen cat
  if((sled.riders[0]||sled.riders[1])&&abs(sled.vx)>130)return sled;
  const b=balls.find(b=>b.cat&&!b.held&&abs(b.vx)>150&&inView(b.x,-150)); if(b)return b;
  const c=cats.find(c=>c.mode==='ice'&&!c.held&&abs(c.ice.vx)>170&&inView(c.rx,-150)); return c?{x:c.rx,vx:c.ice.vx}:null;
}
function stepCam(dt){
  let hold=false,foc; for(const p of ptr.values()){
    if(!p.on&&!p.fresh&&(p.mode==='cat'||p.mode==='ball'||p.mode==='sled')&&performance.now()-p.t0>190)grab(p);
    if(p.mode==='pan')hold=true;
    if(p.on||p.fresh){const m=Math.min(90,sw*.14),k=p.x<m?p.x/m-1:p.x>sw-m?1-(sw-p.x)/m:0; if(k)cam.x=camClamp(cam.x+k*820*dt); if(p.y<sh*.1)cam.oy=Math.max(-340,cam.oy-420*dt)}
    [p.wx,p.wy]=s2w(p.x,p.y); if(p.mode==='swing'){const b=p.o,w=clamp((p.wx-b.ax)/b.L,-.5,.5); b.om+=(w-b.th)*24*dt; b.om*=.95}
  }
  if(cam.to==='sled'){cam.x=lerp(cam.x,camClamp(sled.x+vw*.12),1-Math.exp(-5*dt)); if(abs(cam.x-camClamp(sled.x+vw*.12))<3)cam.to=null}
  else if(!hold&&(foc=focus())){cam.x=lerp(cam.x,camClamp(foc.x+clamp(foc.vx*.3,-vw*.25,vw*.25)),1-Math.exp(-4*dt)); cam.oy*=Math.exp(-3*dt)}
  else if(!hold){cam.x=camClamp(cam.x+cam.v*dt); cam.v*=Math.exp(-4*dt)}
  if(cam.to)cam.oy*=Math.exp(-4*dt); cam.y=lerp(cam.y,camT(cam.x)+cam.oy,1-Math.exp(-12*dt));
}

/* ───────── drawing: background ───────── */
let layers=[],fir=[],skyG,flakes=[],stars=[],snowG;
function canvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
function firPath(q,x,y,h,cols,capc){ // tiered fir: shade at lower right, snow on top
  const w=h*.44; q.fillStyle=cols[2]; q.fillRect(x-h*.028,y-h*.12,h*.056,h*.13);
  for(let i=0;i<4;i++){const ty=y-h*(1-i*.02)+h*i*.2,by=ty+h*(.27+i*.035),hw=w*(.26+i*.16)*.72;
    const tier=(k,f)=>{q.fillStyle=f;q.beginPath();q.moveTo(x,ty);q.quadraticCurveTo(x+hw*.35*k,ty+(by-ty)*.6,x+hw*k,by);q.quadraticCurveTo(x+hw*.4*k,by+h*.035,x,by+h*.02);q.closePath();q.fill()};
    tier(-1,cols[1]);tier(1,cols[0]);
    if(capc){q.fillStyle=capc;q.beginPath();q.moveTo(x,ty-h*.012);q.quadraticCurveTo(x+hw*.36,ty+(by-ty)*.55,x+hw*1.02,by);q.quadraticCurveTo(x+hw*.55,by-h*.055,x+hw*.3,by-h*.03);q.quadraticCurveTo(x+hw*.1,by-h*.1,x-hw*.12,by-h*.06);q.quadraticCurveTo(x-hw*.45,by-h*.05,x-hw*.98,by);q.quadraticCurveTo(x-hw*.32,ty+(by-ty)*.55,x,ty-h*.012);q.fill()}}
}
function hills(q,LW,y,amp,f,ph,fill){q.fillStyle=fill;q.beginPath();q.moveTo(0,400);for(let x=0;x<=LW+20;x+=12)q.lineTo(x,y-amp*(.5+.5*sin(x*f+ph))-amp*.35*sin(x*f*2.3+ph*2));q.lineTo(LW+20,400);q.fill()}
const hillY=(x,y,amp,f,ph)=>y-amp*(.5+.5*sin(x*f+ph))-amp*.35*sin(x*f*2.3+ph*2);
function build(){
  const mk=(par,fn)=>{const LW=vw+(W-vw)*par+4,k=Math.min(sc*dpr,1.6,4000/LW,Math.sqrt(5e6/(LW*vh))),c=canvas(LW*k,vh*k),q=c.getContext('2d');q.setTransform(k,0,0,k,0,-top0*k);fn(q,LW);return{par,c,LW}};
  const lin=(q,a,b,...s)=>{const l=q.createLinearGradient(0,a,0,b);s.forEach((c,i)=>l.addColorStop(i/(s.length-1),c));return l};
  layers=[mk(.1,(q,LW)=>{const r=rng(77);
      for(let j=0;j<2;j++){let x=-120-j*90; while(x<LW+200){const h=(j?200:300)*(.65+r()*.6),w=h*(1.05+r()*.35),px=x+w*.5,y0=10,ty=y0-h-(j?0:60);
        q.fillStyle=lin(q,ty,y0,j?'#8d86cc':'#a99bd6',j?'#b3a3d8':'#d3b3d4'); q.beginPath();q.moveTo(px-w*.7,y0);q.lineTo(px-w*.2,ty+h*.36);q.lineTo(px,ty);q.lineTo(px+w*.26,ty+h*.42);q.lineTo(px+w*.72,y0);q.fill();
        q.fillStyle=j?'#a59fdd':'#c4b5e2'; q.beginPath();q.moveTo(px,ty);q.lineTo(px+w*.26,ty+h*.42);q.lineTo(px+w*.72,y0);q.lineTo(px+w*.12,y0);q.lineTo(px+w*.05,ty+h*.45);q.fill();
        q.fillStyle='#fff3ee'; q.beginPath();q.moveTo(px,ty);q.lineTo(px+w*.17,ty+h*.28);q.lineTo(px+w*.09,ty+h*.25);q.lineTo(px+w*.04,ty+h*.36);q.lineTo(px-w*.02,ty+h*.24);q.lineTo(px-w*.1,ty+h*.3);q.lineTo(px-w*.12,ty+h*.22);q.fill();
        x+=w*(.55+r()*.35)}}
      q.fillStyle='#b9a5d6';q.fillRect(0,8,LW,500)}),
    mk(.28,(q,LW)=>{hills(q,LW,-46,70,.006,1,'#8f8fd0'); const r=rng(5); for(let x=8;x<LW;x+=16+r()*22){const h=46+r()*44; firPath(q,x,hillY(x,-46,70,.006,1)+8,h,['#6d74bb','#6169b0','#5a5f9f'],null)}
      hills(q,LW,-8,56,.0047,3,'#b3b8e6');
      const hx=LW*.56,hy=hillY(hx,-8,56,.0047,3)+6; q.fillStyle='#5a4a78';q.fillRect(hx-34,hy-42,68,44);q.fillStyle='#4a3d68';q.fillRect(hx+10,hy-42,24,44);
      q.fillStyle='#ffd27a';q.fillRect(hx-22,hy-30,17,16);q.fillRect(hx+15,hy-30,12,16);q.fillStyle='#5a4a78';q.fillRect(hx-15,hy-30,2.4,16);q.fillRect(hx-22,hy-23,17,2.4);
      q.fillStyle='#6d5a8c';q.fillRect(hx+12,hy-84,11,28);q.fillStyle='#fdfcff';q.beginPath();q.moveTo(hx-50,hy-34);q.quadraticCurveTo(hx-20,hy-78,hx,hy-80);q.quadraticCurveTo(hx+22,hy-78,hx+50,hy-34);q.quadraticCurveTo(hx,hy-46,hx-50,hy-34);q.fill();q.fillRect(hx+10,hy-88,15,6);
      q.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<6;i++){q.beginPath();q.arc(hx+18+i*i*1.6,hy-98-i*17,6+i*3.2,0,TAU);q.fill()}
      q.fillStyle=lin(q,-60,60,'rgba(255,214,190,0)','rgba(231,205,230,.65)');q.fillRect(0,-60,LW,160)}),
    mk(.55,(q,LW)=>{const r=rng(31); hills(q,LW,4,58,.0042,.6,'#c7cdf2'); for(let x=20;x<LW;x+=70+r()*150){const h=130+r()*110; firPath(q,x,hillY(x,4,58,.0042,.6)+14,h,['#7f89c9','#727cbf','#6a69a5'],'#d3d9f5')}
      q.fillStyle=lin(q,-70,70,'rgba(215,220,248,0)','rgba(215,220,248,.9)');q.fillRect(0,-70,LW,140);hills(q,LW,26,30,.006,2,'#dbe0f8')})];
  fir=[230,290,180].map(h=>{const k=sc*dpr,c=canvas(h*.7*k,h*1.05*k),q=c.getContext('2d');q.scale(k,k);firPath(q,h*.35,h*1.01,h,['#44508f','#38427f','#4b3a62'],'#fbfbff');return{c,w:h*.7,h:h*1.05}});
  skyG=g.createLinearGradient(0,0,0,(30-top0)*sc); [['0','#26306e'],['.35','#4a4c98'],['.68','#9a7fc0'],['.88','#eaa7b4'],['1','#ffd2a8']].forEach(a=>skyG.addColorStop(+a[0],a[1]));
  const r=rng(9); stars=[...Array(70)].map(()=>[r(),r()**1.6*.55,.6+r()*1.3,r()*6]);
  flakes=[...Array(Math.round(clamp(vw*vh/7200,90,230)))].map((_,i)=>{const z=i%7===0?2:i%2;return{z,x:rnd(4000),y:rnd(2000),r:[1.5,2.7,5.2][z]*rnd(.75,1.25),v:[34,56,84][z]*rnd(.8,1.2),p:rnd(6),a:rnd(8,26)}});
}
let lastDpr=0;
function resize(){
  sw=innerWidth||1; sh=innerHeight||1; dpr=Math.min(devicePixelRatio||1,lastDpr||2); cv.width=Math.round(sw*dpr); cv.height=Math.round(sh*dpr);
  if(sw>sh*1.05){sc=sh/660; let below=138; if(sw/sc>1700)sc=sw/1700; vw=sw/sc; vh=sh/sc; top0=Math.min(below,vh*.24)-vh}
  else{sc=sw/Math.min(640,560+sw*.05); vw=sw/sc; vh=sh/sc; top0=Math.min(vh*.27,340)-vh}
  const keep=scv.width>1&&cover>0; scv.width=Math.round(sw*Math.min(dpr,1.5)); scv.height=Math.round(sh*Math.min(dpr,1.5)); sg.setTransform(scv.width/sw,0,0,scv.height/sh,0,0); CW=Math.ceil(sw/cell);CH=Math.ceil(sh/cell);mask=new Uint8Array(CW*CH);cover=peak=0;fade=0;drips.length=0;
  cam.x=camClamp(cam.x); cam.y=camT(cam.x); build();
}

/* ───────── drawing: objects ───────── */
const circ=(x,y,r)=>{g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)};
const dot=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
function drawBall(b){
  const{x,y,r}=b; dot(x,y,r,'#b9c7f0'); dot(x-r*.07,y-r*.09,r*.9,'#dfe6fb'); dot(x-r*.15,y-r*.18,r*.74,'#fbfcff');
  g.strokeStyle='rgba(160,178,228,.6)';g.lineWidth=Math.max(1,r*.06);g.lineCap='round';g.beginPath();for(let i=0;i<4;i++){const a=b.a+i*1.7,d=r*(.35+.12*(i%3)),px=x+cos(a)*d,py=y+sin(a)*d,l=r*.2;g.moveTo(px-cos(a+1.3)*l,py-sin(a+1.3)*l);g.quadraticCurveTo(px+cos(a)*l*.5,py+sin(a)*l*.5,px+cos(a+1.3)*l,py+sin(a+1.3)*l)}g.stroke();
}
function drawFace(b){ // snowman face and outfit
  const n=count(b),r=b.r,{x,y}=b,q=b.down,rt=root(b);
  if(n===3){g.strokeStyle='#6b4a3a';g.lineWidth=5;g.lineCap='round';for(const s of[-1,1]){const ax=q.x+s*q.r*.8,ay=q.y-q.r*.15,wv=sin(time*2+s)*4;g.beginPath();g.moveTo(ax,ay);g.lineTo(ax+s*q.r*.75,ay-q.r*.5+wv);g.lineTo(ax+s*q.r*1.05,ay-q.r*.95+wv);g.moveTo(ax+s*q.r*.75,ay-q.r*.5+wv);g.lineTo(ax+s*q.r*1.2,ay-q.r*.5+wv);g.stroke()}
    for(let i=0;i<3;i++)dot(q.x-q.r*.05,q.y-q.r*.35+i*q.r*.38,q.r*.085,'#2e3563');}
  g.save();g.translate(x,y);g.rotate(rt.wob*.6);
  if(n===3){g.fillStyle='#e5484d';g.beginPath();g.ellipse(0,r*.86,r*.78,r*.24,0,0,TAU);g.fill();g.beginPath();g.roundRect?g.roundRect(r*.2,r*.8,r*.34,r*.95,r*.1):g.rect(r*.2,r*.8,r*.34,r*.95);g.fill();g.fillStyle='#fff';g.fillRect(r*.2,r*1.42,r*.34,r*.12)}
  if(!b.cat){for(const s of[-.34,.3]){g.fillStyle='#2e3563';g.beginPath();g.arc(r*s,-r*.18,r*.11,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(r*(s-.03),-r*.22,r*.035,0,TAU);g.fill()}
  g.fillStyle='#f0812e';g.beginPath();g.moveTo(-r*.04,-r*.06);g.quadraticCurveTo(r*.5,0,r*.86,r*.14);g.quadraticCurveTo(r*.4,r*.24,-r*.04,r*.18);g.fill();
  g.fillStyle='#2e3563';for(let i=-2;i<=2;i++){g.beginPath();g.arc(i*r*.15-r*.02,r*(.5-.05*i*i),r*.05,0,TAU);g.fill()}}
  if(n===3){g.translate(0,-r*.72);g.rotate(-.1);const h=b.hat;
    if(h===0){g.fillStyle='#39407a';g.fillRect(-r*.85,-r*.08,r*1.7,r*.17);g.fillRect(-r*.52,-r*.85,r*1.04,r*.82);g.fillStyle='#e5484d';g.fillRect(-r*.52,-r*.27,r*1.04,r*.2)}
    else if(h===1){g.fillStyle='#2fa7a0';g.beginPath();g.moveTo(-r*.76,r*.06);g.quadraticCurveTo(-r*.7,-r*.85,0,-r*.88);g.quadraticCurveTo(r*.7,-r*.85,r*.76,r*.06);g.fill();g.fillStyle='#fff';g.beginPath();g.roundRect?g.roundRect(-r*.84,-r*.08,r*1.68,r*.26,r*.12):g.rect(-r*.84,-r*.08,r*1.68,r*.26);g.fill();g.beginPath();g.arc(0,-r*.95,r*.21,0,TAU);g.fill()}
    else if(h===2){g.fillStyle='#8b93ad';g.beginPath();g.moveTo(-r*.68,r*.08);g.lineTo(-r*.46,-r*.72);g.lineTo(r*.46,-r*.72);g.lineTo(r*.68,r*.08);g.fill();g.fillStyle='#b3bacf';g.beginPath();g.moveTo(-r*.68,r*.08);g.lineTo(-r*.46,-r*.72);g.lineTo(-r*.16,-r*.72);g.lineTo(-r*.28,r*.08);g.fill();g.strokeStyle='#5c6383';g.lineWidth=r*.05;g.beginPath();g.arc(0,-r*.1,r*.62,.3,Math.PI-.3);g.stroke()}
    else{g.fillStyle='#ffc63d';g.beginPath();g.moveTo(-r*.7,r*.08);g.lineTo(-r*.78,-r*.62);g.lineTo(-r*.36,-r*.24);g.lineTo(0,-r*.8);g.lineTo(r*.36,-r*.24);g.lineTo(r*.78,-r*.62);g.lineTo(r*.7,r*.08);g.fill();g.fillStyle='#e5484d';g.beginPath();g.arc(0,-r*.14,r*.1,0,TAU);g.fill()}}
  g.restore();
}
function drawSled(back){
  const s=sled,f=s.flip?-1:1; g.save();g.translate(s.x,s.y);g.rotate(s.flip?s.ang-Math.PI:s.ang);g.scale(f,1); g.lineCap='round';g.lineJoin='round';
  if(back){g.strokeStyle='#8d2433';g.lineWidth=5;g.beginPath();g.moveTo(-54,1);g.lineTo(44,1);g.quadraticCurveTo(72,0,70,-24);g.stroke();
    if(s.glow>0){g.strokeStyle=`rgba(255,211,107,${s.glow*.9})`;g.lineWidth=5;g.setLineDash([9,10]);g.beginPath();g.ellipse(0,-34,62,34,0,Math.PI,TAU);g.stroke();g.setLineDash([])}}
  else{g.strokeStyle='#7a4a35';g.lineWidth=6;g.beginPath();for(const x of[-38,0,36]){g.moveTo(x,4);g.lineTo(x,-15)}g.stroke();
    g.fillStyle='#d99a5b';g.beginPath();g.roundRect?g.roundRect(-56,-23,112,10,5):g.rect(-56,-23,112,10);g.fill();g.fillStyle='#f0bb7d';g.fillRect(-52,-23,104,4);
    g.strokeStyle='#e5484d';g.lineWidth=6;g.beginPath();g.moveTo(-58,5);g.lineTo(46,5);g.quadraticCurveTo(76,4,73,-24);g.quadraticCurveTo(71,-34,62,-28);g.stroke();
    g.strokeStyle='#ffe9b8';g.lineWidth=2.4;g.beginPath();g.moveTo(66,-26);g.quadraticCurveTo(48,-2,28,-18);g.stroke()}
  g.restore();
}
function drawBoxes(){
  // pylons, cable, garland
  for(const[x,y]of MAP.pylons){if(!inView(x,-60))continue;const b=surfAt(x)+30;g.fillStyle='#4a4f8c';g.fillRect(x-8,y-14,16,b-y+14);g.fillStyle='#646bb0';g.fillRect(x-8,y-14,6,b-y+14);g.fillStyle='#4a4f8c';g.fillRect(x-34,y-10,68,9);g.fillStyle='#fbfcff';g.beginPath();g.ellipse(x,y-14,14,6,0,Math.PI,TAU);g.fill();g.beginPath();g.ellipse(x-24,y-10,11,4,0,Math.PI,TAU);g.ellipse(x+24,y-10,11,4,0,Math.PI,TAU);g.fill()}
  g.strokeStyle='#3c4180';g.lineWidth=3.5;g.beginPath();for(const p of MAP.spans){if(p[2]<cam.x-vw/2||p[0]>cam.x+vw/2)continue;for(let i=0;i<=24;i++){const x=lerp(p[0],p[2],i/24);i?g.lineTo(x,cableY(x)):g.moveTo(x,cableY(x))}}g.stroke();
  const cl=['#ffd36b','#ff8d7a','#8be0d4','#ffd36b','#c9b2ff'];for(const p of MAP.spans)for(let i=0,x=p[0]+26;x<p[2]-14;x+=42,i++){if(!inView(x,-40))continue;const y=cableY(x)+13+3*sin(time*1.3+i),tw=.75+.25*sin(time*2.2+i*1.9);g.globalAlpha=.22*tw;dot(x,y,17,cl[i%5]);g.globalAlpha=1;g.fillStyle='#3c4180';g.fillRect(x-2.5,y-12,5,7);g.fillStyle=cl[i%5];g.beginPath();g.ellipse(x,y,5.4,7.4,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(x-1.6,y-2,1.8,0,TAU);g.fill()}
  for(const b of boxes){if(!inView(b.x,-150))continue;const l=b.x-b.w/2;
    if(b.wall){ // ice bricks
      const H_=surfAt(b.x)+46-b.top;g.fillStyle='#7f9fe0';g.fillRect(l,b.top,b.w,H_);g.save();g.beginPath();g.rect(l,b.top,b.w,H_);g.clip();
      for(let j=0,y=b.top+2;y<b.top+H_;y+=29,j++)for(let i=-1,x=l+(j%2?-16:0);x<l+b.w;x+=33,i++){g.fillStyle=(i+j)%3?'#a9c4f3':'#bcd3f8';g.fillRect(x+2,y,29,26);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(x+4,y+2,25,3.4);g.fillRect(x+4,y+2,3.4,15);g.fillStyle='rgba(95,125,205,.28)';g.fillRect(x+2,y+20,29,6)}
      g.fillStyle='rgba(70,90,170,.2)';g.fillRect(b.x+b.w*.2,b.top,b.w*.3,H_);
      for(let i=b.marks.length-1;i>=0;i--){const m=b.marks[i];m.t+=1/60;if(m.t>25){b.marks.splice(i,1);continue}g.globalAlpha=clamp((25-m.t)/6,0,1);g.fillStyle='#fbfcff';g.beginPath();for(let k=0;k<7;k++)circ(b.x+m.x+cos(k*2.4+m.r)*m.r*.75*(k>0),b.top+m.y+sin(k*2.4+m.r)*m.r*.75*(k>0),m.r*(k?.36:.8));g.fill();g.globalAlpha=1}
      g.restore()}
    else{g.strokeStyle='#d9c3a0';g.lineWidth=4;g.beginPath();for(const s of[-1,1]){g.moveTo(b.ax+s*(b.w/2-18),cableY(b.ax+s*(b.w/2-18)));g.lineTo(b.x+s*(b.w/2-18),b.top+4)}g.stroke();
      g.fillStyle='#8a5a44';g.fillRect(l,b.top,b.w,b.h);g.fillStyle='#b87a56';g.fillRect(l,b.top,b.w,b.h-8);g.fillStyle='#d1946a';g.fillRect(l,b.top,b.w,5);g.fillStyle='rgba(90,50,45,.4)';for(let x=l+b.w/4;x<l+b.w-4;x+=b.w/4)g.fillRect(x-1.5,b.top,3,b.h);
      g.fillStyle='#dfe9ff';g.beginPath();for(let i=0;i<7;i++){const x=l+10+i*(b.w-20)/6,h=9+((i*7)%5)*4;g.moveTo(x-4,b.top+b.h-1);g.lineTo(x,b.top+b.h+h);g.lineTo(x+4,b.top+b.h-1)}g.fill()}}
}
function drawCaps(front){for(const b of boxes){if(!inView(b.x,-150))continue;if(front===balls.some(q=>(q.up||q.down)&&abs(q.x-b.x)<q.r+b.w/2&&q.y+q.r>b.top&&q.y-q.r<b.top+b.h))continue; const l=b.x-b.w/2,path=(o)=>{g.beginPath();g.moveTo(l-5,b.top+6);g.quadraticCurveTo(l-7,b.top-b.sn[0]*.7+o,l+3,b.top-b.sn[0]+o);for(let i=1;i<b.n-1;i++)g.lineTo(l+i*6,b.top-b.sn[i]+o);const r=l+b.w;g.quadraticCurveTo(r+7,b.top-b.sn[b.n-1]*.7+o,r+5,b.top+6);for(let i=5;i>=0;i--){const x=l+(i+.5)*b.w/6;g.quadraticCurveTo(x+b.w/24,b.top+(i%2?13:8),x-b.w/12,b.top+4)}g.closePath()};path(0);g.fillStyle='#fbfcff';g.fill();path(b.cap*.55);g.fillStyle='#dde5fb';g.fill()}}
function drawSnow(){
  const x0=Math.max(0,((cam.x-vw/2-20)/DX)|0),x1=Math.min(N-1,((cam.x+vw/2+20)/DX+1)|0),bot=vt()+vh+20;
  const band=(o,f,amp,step)=>{g.fillStyle=f;g.beginPath();g.moveTo(x0*DX-20,bot);g.lineTo(x0*DX-20,base[x0]-snow[x0]+o);const s0=step>1?x0-x0%step:x0;for(let i=s0;i<=x1+step;i+=step){const k=Math.min(i,N-1);const q=1-Math.min(1,o/60);g.lineTo(i*DX,base[k]-DEEP+(DEEP-snow[k])*q+o+(amp?amp*sin(i*.055)+amp*.6*sin(i*.021+2):0))}g.lineTo(x1*DX+40,bot);g.fill()};
  band(0,'#ffffff',0,1);band(9,'#eff2ff',2,2);band(30,'#dfe6fc',7,3);band(66,'#ccd6f7',12,4);band(118,'#b5c2ef',18,5);band(190,'#9cabe2',24,6);
  band(280,'#8494d2',28,6);
  for(let i=Math.max(1,x0/11|0);i*11<x1;i++){const k=(i*11)%N,h=(i*7919)%97/97,x=k*DX,y=base[k]-snow[k]+8+h*70,a=sin(time*(1.5+h*2)+i*3);if(a>.55){g.globalAlpha=(a-.55)*2;g.fillStyle='#fff';const r=2+h*3.4;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.25,y);g.lineTo(x,y+r);g.lineTo(x-r*.25,y);g.moveTo(x-r,y);g.lineTo(x,y+r*.25);g.lineTo(x+r,y);g.lineTo(x,y-r*.25);g.fill();g.globalAlpha=1}}
}
const mixHex=(a,b,t)=>{const f=h=>{h=h.slice(1);if(h.length===3)h=[...h].map(q=>q+q).join('');return[0,2,4].map(i=>parseInt(h.substr(i,2),16))},A=f(a),B=f(b);return'#'+A.map((v,i)=>Math.round(lerp(v,B[i],t)).toString(16).padStart(2,'0')).join('')};
function tint(c){ // every snowball turns the cat bluer
  const n=c.mode==='ice'?3:Math.min(2,Math.ceil(c.cold||0)); if(!n)return c.col; const T=c.tints||(c.tints=[]); if(!T[n]){const K={...c.col};for(const k of['main','shade','far','dark','belly','sock','sockF','tip','ear'])K[k]=mixHex(K[k],k==='shade'||k==='far'||k==='dark'?'#7db9f0':'#c4e8ff',[0,.3,.55,.6][n]);T[n]=K} return T[n]}
function drawHead(c,x_,y_,sx,sy,ang){
  const K=tint(c); g.save();g.translate(x_,y_);g.scale(sx,sy);g.rotate(ang);
  c.cs=lerp(c.cs||0,c.cam,.12);const o=lerp(6.5,.5,c.cs),fc=c.face,ear=c.mode!=='act'?-.35:fc==='angry'?-.3:0;
  for(const[s,x]of[[-1,-12+o*.3],[1,11+o*.3]]){g.save();g.translate(x,-12);g.rotate(s*(.22-ear));g.fillStyle=K.main;g.beginPath();g.moveTo(-9.5,5);g.quadraticCurveTo(-6,-12,s*2,-18);g.quadraticCurveTo(8,-10,9.5,5);if(K.out){g.strokeStyle=K.out;g.lineWidth=4.4;g.stroke()}g.fill();g.fillStyle=K.ear;g.beginPath();g.moveTo(-4.8,3);g.quadraticCurveTo(-3,-7,s*1.4,-11);g.quadraticCurveTo(4.6,-5,5,3);g.fill();g.restore()}
  if(K.out){g.fillStyle=K.out;g.beginPath();g.ellipse(0,.8,26.4,22.4,0,0,TAU);g.fill()}g.fillStyle=K.shade;g.beginPath();g.ellipse(0,1.2,24.5,20.5,0,0,TAU);g.fill();g.fillStyle=K.main;g.beginPath();g.ellipse(-.4,-.6,24,19.6,0,0,TAU);g.fill();
  if(K.stripe){g.strokeStyle=K.dark;g.lineWidth=3.4;g.beginPath();for(const s of[-6,0,6]){g.moveTo(o+s,-18.4+abs(s)*.14);g.lineTo(o+s*.8,-11.5+abs(s)*.1)}g.moveTo(-22,1);g.lineTo(-15.5,1.6);g.moveTo(-21,7);g.lineTo(-15.5,6);g.stroke()}
  else{g.fillStyle=K.belly;g.beginPath();g.moveTo(o,-9);g.quadraticCurveTo(o+5,2,o+10,8);g.lineTo(o-10,8);g.quadraticCurveTo(o-5,2,o,-9);g.fill()}
  g.fillStyle=K.belly;g.beginPath();g.ellipse(o-5,8.4,7.6,6.4,0,0,TAU);g.ellipse(o+5,8.4,7.6,6.4,0,0,TAU);g.fill();
  g.fillStyle='rgba(255,120,120,.35)';g.beginPath();g.ellipse(o-15,7,4,2.6,0,0,TAU);g.ellipse(o+15,7,3.6,2.6,0,0,TAU);g.fill();
  const ex=[o-9.5,o+9.5],ey=-2.4,cl=c.blink<0&&fc!=='wide'&&fc!=='dizzy';
  for(let i=0;i<2;i++){const x=ex[i];
    if(fc==='happy'||fc==='sleep'||cl){g.strokeStyle=K.line;g.lineWidth=2.5;g.beginPath();if(fc==='happy')g.arc(x,ey+2.4,4.2,Math.PI*1.12,Math.PI*1.88);else g.arc(x,ey-1.4,4.2,Math.PI*.14,Math.PI*.86);g.stroke()}
    else if(fc==='dizzy'){g.strokeStyle=K.line;g.lineWidth=1.9;g.beginPath();for(let a=0;a<11;a+=.5){const r=.4+a*.48,q=a+time*6*(i?-1:1);a?g.lineTo(x+cos(q)*r,ey+sin(q)*r):g.moveTo(x+cos(q)*r,ey+sin(q)*r)}g.stroke()}
    else{const R=fc==='wide'?7:5.8;g.fillStyle='#fff';g.beginPath();g.ellipse(x,ey,R,R*1.08,0,0,TAU);g.fill();g.fillStyle=K.eye;g.beginPath();g.arc(x+.4*(1-c.cs),ey,R*.88,0,TAU);g.fill();g.fillStyle='#20233f';g.beginPath();g.ellipse(x+.8*(1-c.cs),ey,(fc==='wide'?2.2:3.5)*(K.pup||1),(fc==='wide'?3:4.5)*(K.pup||1),0,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x-1.4,ey-2,1.6,0,TAU);g.fill();
      if(fc==='angry'){g.strokeStyle=K.main;g.lineWidth=5;g.beginPath();const s=i?1:-1;g.moveTo(x-s*6.5,ey-2.6);g.lineTo(x+s*7,ey-7.6);g.stroke();g.strokeStyle=K.line;g.lineWidth=2;g.beginPath();g.moveTo(x-s*5.5,ey-1.4);g.lineTo(x+s*5.6,ey-5.4);g.stroke()}}}
  g.fillStyle='#f58a97';g.beginPath();g.moveTo(o-3,4);g.quadraticCurveTo(o,3,o+3,4);g.quadraticCurveTo(o+1.4,7,o,7.2);g.quadraticCurveTo(o-1.4,7,o-3,4);g.fill();
  if(fc==='wide'||c.talk>0){g.fillStyle='#8d2f48';g.beginPath();g.ellipse(o,11.4,3.4,3.8,0,0,TAU);g.fill();g.fillStyle='#f58a97';g.beginPath();g.ellipse(o,13.2,2.2,1.6,0,0,TAU);g.fill()}
  else{g.strokeStyle=K.line2;g.lineWidth=1.7;g.beginPath();g.moveTo(o,7);g.quadraticCurveTo(o-.6,10.6,o-4,10);g.moveTo(o,7);g.quadraticCurveTo(o+.6,10.6,o+4,10);g.stroke()}
  g.strokeStyle=K.whi;g.lineWidth=1.1;g.beginPath();for(const s of[-1,1])for(const j of[0,1]){g.moveTo(o+s*10,7+j*3.4);g.lineTo(o+s*25,4.5+j*6.4)}g.stroke();
  if(c.cap>.05){g.globalAlpha=Math.min(1,c.cap*1.6);g.fillStyle='#fbfcff';g.beginPath();g.ellipse(0,-17,13,6.5*Math.min(1,c.cap+.3),0,0,TAU);g.ellipse(-7,-15.4,8,5,0,0,TAU);g.ellipse(8,-15.6,7,4.6,0,0,TAU);g.fill();g.globalAlpha=1}
  g.restore();
}
function drawCatBall(b,al=1){ // ball: tail and paws stick out, the head spins with it
  const c=b.cat,K=tint(c),r=b.r,a=b.a,at=(q,d)=>[b.x+cos(a+q)*d,b.y+sin(a+q)*d]; g.lineCap='round';
  const limb=(q,l,w,col,tipc,wv)=>{const p=at(q,r*.7),m=at(q+wv*.4,r*l*.86),e=at(q+wv,r*l);for(const[cc,ww]of K.out?[[K.out,w+5],[col,w]]:[[col,w]]){g.strokeStyle=cc;g.lineWidth=ww;g.beginPath();g.moveTo(...p);g.quadraticCurveTo(...m,...e);g.stroke()}g.strokeStyle=tipc;g.lineWidth=w;const f=at(q+wv*.8,r*l*.96);g.beginPath();g.moveTo(...f);g.lineTo(...e);g.stroke()};
  const w=sin(time*14)*.12; limb(2.55,1.62,12,K.main,K.tip,.3+w*2);limb(.75,1.24,13,K.main,K.sock,w);limb(1.35,1.24,13,K.main,K.sock,-w);limb(-.15,1.22,12,K.main,K.sock,w);limb(3.35,1.22,12,K.main,K.sock,-w);
  drawBall(b); const p=at(-1.57,r*.12),z=clamp(r/31,.9,1.65); drawHead(c,p[0],p[1],z,z,a);
}
const drawB=b=>b.cat?drawCatBall(b):drawBall(b);
function drawIce(c){const I=c.ice,j=I.sh>.2?sin(time*90)*I.sh*.5:0; g.save();g.translate(c.rx+j,c.ry);g.rotate(I.a);
  const box=new Path2D('M-46 46Q-56 46-56 36L-54-76Q-53-90-40-91L38-93Q52-93 53-78L57 34Q57 46 46 46Z'); g.fillStyle='rgba(130,200,255,.42)';g.fill(box);g.save();g.clip(box);g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.moveTo(-60,10);g.lineTo(20,-100);g.lineTo(44,-100);g.lineTo(-60,44);g.fill();g.beginPath();g.moveTo(-10,50);g.lineTo(60,-46);g.lineTo(60,-28);g.lineTo(6,50);g.fill();g.fillStyle='rgba(70,140,220,.25)';g.fillRect(-60,30,120,20);g.restore();
  g.strokeStyle='#e9f7ff';g.lineWidth=4;g.lineJoin='round';g.stroke(box);g.strokeStyle='rgba(80,140,215,.7)';g.lineWidth=1.6;g.stroke(box);
  g.fillStyle='#fbfcff';g.beginPath();g.ellipse(-22,-90,22,7,0,0,TAU);g.ellipse(14,-92,26,8,0,0,TAU);g.fill();
  if(I.cr){g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();const L_=[[-54,-20,-26,-30,-14,-8,6,-18],[54,8,30,2,16,20,-8,12],[6,-92,0,-62,16,-46,4,-24]];for(let i=0;i<I.cr;i++){const l=L_[i];g.moveTo(l[0],l[1]);for(let k=2;k<8;k+=2)g.lineTo(l[k],l[k+1])}g.stroke()} g.restore()}
function drawCat(c){
  const X=c.x,Y=c.y,K=tint(c),fs=c.fs; g.lineCap='round';g.lineJoin='round';
  const legp=(k,col,sock,w)=>{const a=k%2?0:2,ax=X[a]+(k%2?-1:2)*fs,ay=Y[a]+3,kx=X[5+2*k],ky=Y[5+2*k],fx=X[6+2*k],fy=Y[6+2*k];
    g.strokeStyle=col;g.lineWidth=(k%2?15:12.5)*S*w;g.beginPath();g.moveTo(ax,ay);g.lineTo(lerp(ax,kx,.75),lerp(ay,ky,.75));g.stroke();g.lineWidth=10.5*S*w;g.beginPath();g.moveTo(lerp(ax,kx,.4),lerp(ay,ky,.4));g.quadraticCurveTo(kx,ky,fx,fy);g.stroke();
    g.strokeStyle=sock;g.beginPath();g.moveTo(lerp(kx,fx,.62),lerp(ky,fy,.62));g.lineTo(fx,fy);g.stroke();g.lineWidth=11*S*w;g.beginPath();g.moveTo(fx,fy);g.lineTo(fx+3.4*fs*(c.anim==='wallow'||c.anim==='onback'?0:1),fy);g.stroke()};
  if(K.out){ // outline keeps the white cat readable on snow
    const o=5; g.strokeStyle=K.out; for(let k=0;k<4;k++){const a=k%2?0:2,ax=X[a]+(k%2?-1:2)*fs,ay=Y[a]+3,kx=X[5+2*k],ky=Y[5+2*k],fx=X[6+2*k],fy=Y[6+2*k];g.lineWidth=(k%2?15:12.5)*S+o;g.beginPath();g.moveTo(ax,ay);g.lineTo(lerp(ax,kx,.75),lerp(ay,ky,.75));g.stroke();g.lineWidth=10.5*S+o;g.beginPath();g.moveTo(lerp(ax,kx,.4),lerp(ay,ky,.4));g.quadraticCurveTo(kx,ky,fx,fy);g.lineTo(fx+3.4*fs*(c.anim==='wallow'||c.anim==='onback'?0:1),fy);g.stroke()}
    g.lineWidth=10.5*S+o;g.beginPath();g.moveTo(X[0],Y[0]);for(let i=13;i<17;i++)g.quadraticCurveTo(X[i],Y[i],(X[i]+X[i+1])/2,(Y[i]+Y[i+1])/2);g.lineTo(X[17],Y[17]);g.stroke();
    g.lineWidth=31*S+o;g.beginPath();g.moveTo(X[0],Y[0]);g.quadraticCurveTo(X[1]*1.5-(X[0]+X[2])*.25,Y[1]*1.5-(Y[0]+Y[2])*.25,X[2],Y[2]);g.stroke()}
  legp(2,K.far,K.sockF,.95);legp(3,K.far,K.sockF,.95);
  g.strokeStyle=K.main;g.lineWidth=10.5*S;g.beginPath();g.moveTo(X[0],Y[0]);for(let i=13;i<17;i++)g.quadraticCurveTo(X[i],Y[i],(X[i]+X[i+1])/2,(Y[i]+Y[i+1])/2);g.lineTo(X[17],Y[17]);g.stroke();
  if(K.stripe){g.strokeStyle=K.dark;g.lineWidth=10.5*S;g.lineCap='butt';for(let i=14;i<17;i++){const a=.35,b=.62;g.beginPath();g.moveTo(lerp(X[i],X[i+1],a),lerp(Y[i],Y[i+1],a));g.lineTo(lerp(X[i],X[i+1],b),lerp(Y[i],Y[i+1],b));g.stroke()}g.lineCap='round'}
  g.strokeStyle=K.tip;g.lineWidth=10.5*S;g.beginPath();g.moveTo((X[16]+X[17])/2,(Y[16]+Y[17])/2);g.lineTo(X[17],Y[17]);g.stroke();
  // body
  const spine=(o,w,col)=>{const dx=X[2]-X[0],dy=Y[2]-Y[0],d=hyp(dx,dy)||1,nx=dy/d*fs*o,ny=-dx/d*fs*o;g.strokeStyle=col;g.lineWidth=w*S;g.beginPath();g.moveTo(X[0]+nx,Y[0]+ny);g.quadraticCurveTo(X[1]*1.5-(X[0]+X[2])*.25+nx,Y[1]*1.5-(Y[0]+Y[2])*.25+ny,X[2]+nx,Y[2]+ny);g.stroke();return[nx/o,ny/o]};
  spine(-1,31,K.shade);const nn=spine(1.6,27,K.main);
  g.strokeStyle=K.main;g.lineWidth=22*S;g.beginPath();g.moveTo(X[2],Y[2]);g.lineTo(X[3],Y[3]);g.stroke();
  if(K.stripe){g.strokeStyle=K.dark;g.lineWidth=4.2*S;for(let i=0;i<5;i++){const t=.02+i*.2,ax=t<.5?lerp(X[0],X[1],t*2):lerp(X[1],X[2],t*2-1),ay=t<.5?lerp(Y[0],Y[1],t*2):lerp(Y[1],Y[2],t*2-1),l=i%2?1:4;g.beginPath();g.moveTo(ax+nn[0]*13*S,ay+nn[1]*13*S);g.lineTo(ax+nn[0]*l*S-2*fs,ay+nn[1]*l*S);g.stroke()}}
  g.strokeStyle=K.belly;g.lineWidth=13*S;g.beginPath();g.moveTo(X[2]-nn[0]*5*S+4*fs*S,Y[2]-nn[1]*5*S);g.lineTo(lerp(X[2],X[3],.35)+5*fs*S,lerp(Y[2],Y[3],.35));g.stroke();
  legp(1,K.main,K.sock,1);legp(0,K.main,K.sock,1);
  // scarf
  g.strokeStyle=K.sc2;g.lineWidth=8*S;g.beginPath();const nkx=lerp(X[2],X[3],.42),nky=lerp(Y[2],Y[3],.42);g.moveTo(nkx,nky);g.quadraticCurveTo(X[18],Y[18],X[19],Y[19]);g.stroke();
  {const dx=X[3]-X[2],dy=Y[3]-Y[2],d=hyp(dx,dy)||1,px=-dy/d,py=dx/d;g.strokeStyle=K.scarf;g.lineWidth=9.5*S;g.beginPath();g.moveTo(nkx-px*11*S,nky-py*11*S);g.quadraticCurveTo(nkx-dx/d*5,nky-dy/d*5,nkx+px*11*S,nky+py*11*S);g.stroke()}
  drawHead(c,X[3],Y[3],fs*S,S,Math.atan2(Y[4]-Y[3],(X[4]-X[3])*fs)-.3);
  if(c.coat>.12){g.fillStyle='#fbfcff';g.beginPath();for(const[k,o,w]of[[0,0,15],[1,5,17],[2,-3,16],[1,-9,13],[0,9,12],[3,12,12]]){const R=w*S*clamp((c.coat-.12)*1.25,0,1);circ(X[k]+(k===3?-8*fs:0),Y[k]+o,R)}g.fill();g.fillStyle='rgba(190,203,240,.55)';g.beginPath();for(const k of[0,1,2])circ(X[k]+4,Y[k]+7,7*S*c.coat);g.fill()}
  if(c.bR>0){const a=c.anim==='hind'?[X[3]+2*fs,Y[3]-32*S]:[c.rx+fs*42*S,c.ry-c.bR+2];drawBall({x:a[0],y:a[1],r:c.bR*S,a:c.t*9})}
}
function drawDizzy(c){if(c.dizzy<=0||c.mode==='inball'||c.mode==='ice')return;let x=c.x[3],y=c.y[3]-34*S;if(c.st==='sunk'){x=c.rx;y=c.ry-(c.anim==='headfirst'?72:c.anim==='peek'?62:46)*S}g.globalAlpha=Math.min(1,c.dizzy*2);for(let i=0;i<4;i++){const a=time*4.5+i*TAU/4,px=x+cos(a)*26,py=y+sin(a)*7;star(px,py,6+sin(a)*1.6,'#ffd36b')}g.globalAlpha=1}
function star(x,y,r,f){g.fillStyle=f;g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-1.57,q=i%2?r*.45:r;g.lineTo(x+cos(a)*q,y+sin(a)*q)}g.fill()}
function drawFlakes(z){
  const par=[.45,1,1.45][z],w=vw+60,h=vh+40;g.fillStyle=['rgba(255,255,255,.62)','rgba(255,255,255,.92)','rgba(255,255,255,.5)'][z];g.beginPath();
  for(const f of flakes)if(f.z===z){let x=(f.x+sin(time*.7+f.p)*f.a-time*13*(z+1)-cam.x*par)%w;if(x<0)x+=w;let y=(f.y+time*f.v-vt()*par)%h;if(y<0)y+=h;circ(x-30+cam.x-vw/2,y-20+vt(),f.r)}g.fill();
}
function draw(){
  const k=sc*dpr;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=skyG;g.fillRect(0,0,sw,sh);
  for(const s of stars){g.globalAlpha=(.35+.4*abs(sin(time*.8+s[3])))*(1-s[1]*1.5);dot(s[0]*sw,s[1]*sh,s[2],'#fff')}g.globalAlpha=1;
  {const mx=sw*.82-cam.x*.012,my=sh*(sw>sh?.27:.2),r=Math.min(sw,sh)*.055;g.globalAlpha=.12;dot(mx,my,r*2.1,'#fff');dot(mx,my,r*1.5,'#fff');g.globalAlpha=1;dot(mx,my,r,'#fff4dc');dot(mx-r*.3,my-r*.2,r*.2,'#f1dcc0');dot(mx+r*.35,my+r*.3,r*.27,'#f1dcc0');dot(mx+r*.15,my-r*.5,r*.13,'#f1dcc0')}
  for(const l of layers)g.drawImage(l.c,-(cam.x-vw/2)*l.par*sc,-cam.y*l.par*sc,l.LW*sc,sh);
  const shx=shake>.3?rnd(-shake,shake):0,shy=shake>.3?rnd(-shake,shake):0;
  g.setTransform(k,0,0,k,(vw/2-cam.x)*k+shx*dpr,-vt()*k+shy*dpr);
  drawFlakes(0);
  for(const[x,i]of MAP.firs){const f=fir[i];if(f&&inView(x,-160))g.drawImage(f.c,x-f.w/2,surfAt(x)+16-f.h,f.w,f.h)}
  drawBoxes(); drawCaps(false); drawSled(true);
  for(const b of balls)if(b.r>=26&&!b.held&&inView(b.x,-120))drawB(b); for(const b of balls)if(b.r>=26&&!b.held&&b.down&&!b.up)drawFace(b);
  const show=c=>{if(c.mode==='inball')return; const j=c.cold>=1&&c.mode==='act'?sin(time*70)*Math.ceil(c.cold)*1.1:0; if(j){g.save();g.translate(j,0)} drawCat(c); if(j)g.restore(); if(c.mode==='ice')drawIce(c)};
  for(const c of cats)if(!c.held)show(c);
  drawSled(false);
  for(const b of balls)if(b.r<26&&!b.held)drawB(b); for(const b of balls)if(b.r<26&&!b.held&&b.down&&!b.up)drawFace(b);
  drawCaps(true); drawSnow();
  for(const c of cats)if(c.held)show(c);
  for(const b of balls)if(b.held){const q=stackSpot(b);if(q){g.strokeStyle='rgba(229,72,77,.85)';g.lineWidth=3.5;g.setLineDash([9,9]);g.lineDashOffset=-time*30;g.beginPath();g.arc(q.x,q.y-(q.r+b.r)*.84,b.r+3,0,TAU);g.stroke();g.setLineDash([])}for(let z=b;z;z=z.up)drawB(z);if(b.up)drawFace(tip(b))}
  g.fillStyle='#fff';g.beginPath();for(const p of puffs){const q=p.r*(1-p.t/p.l*.6);circ(p.x,p.y,q)}g.fill(); g.fillStyle='rgba(190,203,240,.55)';g.beginPath();for(const p of puffs)if(p.r>3.4)circ(p.x+p.r*.2,p.y+p.r*.3,p.r*.5*(1-p.t/p.l*.6));g.fill();
  for(const c of cats)drawDizzy(c);
  drawFlakes(1);drawFlakes(2);
  for(const h of hearts){if(h.t<0)continue;g.globalAlpha=clamp((h.l-h.t)*2.4,0,1);if(h.k===2){g.fillStyle='#bfe6ff';g.strokeStyle='#fff';g.lineWidth=1.5;g.save();g.translate(h.x,h.y);g.rotate(h.t*7+h.s);g.beginPath();g.moveTo(0,-h.s);g.lineTo(h.s*.55,0);g.lineTo(0,h.s*.8);g.lineTo(-h.s*.5,.1*h.s);g.closePath();g.fill();g.stroke();g.restore()}else if(h.k)star(h.x,h.y,8,'#ffd36b');else{const s=8+4*sin(Math.min(1,h.t*5)*1.57),x=h.x+sin(h.t*5)*5,y=h.y;g.fillStyle='#ff5a78';g.beginPath();g.moveTo(x,y+s);g.bezierCurveTo(x-s*1.8,y-s*.3,x-s*.8,y-s*1.4,x,y-s*.4);g.bezierCurveTo(x+s*.8,y-s*1.4,x+s*1.8,y-s*.3,x,y+s);g.fill()}}g.globalAlpha=1;
  g.textAlign='center';g.lineJoin='round';for(const f of floats){const q=Math.min(1,f.t*7),z=(f.s==='z'?20:34)*(.5+.5*q+.18*sin(q*3.14));g.font=`700 ${z}px ui-rounded,'Arial Rounded MT Bold',system-ui,sans-serif`;g.globalAlpha=clamp((f.l-f.t)*3,0,1);g.strokeStyle='#2e3773';g.lineWidth=7;g.strokeText(f.s,f.x,f.y);g.fillStyle=f.c;g.fillText(f.s,f.x,f.y)}g.globalAlpha=1;
  // snowballs flying at the screen and the sled arrow
  g.setTransform(dpr,0,0,dpr,0,0);for(const z of zballs){const q=zpos(z);drawBall({x:q[0],y:q[1],r:q[2],a:z.a+z.t*z.w})}
  if(arrow()){const l=sled.x<cam.x,x=arrow(),y=sh*.5,b=sin(time*5)*5*(l?-1:1);g.fillStyle='#e5484d';g.beginPath();g.arc(x+b,y,23,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=5;g.lineCap='round';g.lineJoin='round';const d=l?-1:1;g.beginPath();g.moveTo(x+b-5*d,y-9);g.lineTo(x+b+6*d,y);g.lineTo(x+b-5*d,y+9);g.stroke()}
}

/* ───────── boot ───────── */
const cats=[];
cats.push(mkCat(freeX(MAP.start-150),{name:'Ginger',pitch:1.12,ph0:0,col:{main:'#f59a42',shade:'#dd7a2c',far:'#c96a26',dark:'#cf6620',belly:'#fff1dd',sock:'#fff6ea',sockF:'#e6cfb8',tip:'#fff1dd',ear:'#ffb7a8',eye:'#6fc46a',line:'#5a2a18',line2:'#8a4a30',whi:'rgba(255,255,255,.85)',scarf:'#2fa7a0',sc2:'#23847f',stripe:1}}));
cats.push(mkCat(freeX(MAP.start+150),{name:'Snowy',pitch:.88,ph0:3,ft:-1,f:-1,fs:-1,col:{out:'#6d76b8',main:'#fdfcff',shade:'#bfc6ec',far:'#c3c9ec',dark:'#d5d9f2',belly:'#fff',sock:'#fff',sockF:'#d3d8f2',tip:'#fff',ear:'#ff9fb2',eye:'#ffc400',pup:.74,line:'#3b4176',line2:'#6d76b8',whi:'#8d96cc',scarf:'#e5484d',sc2:'#b93440',stripe:0}}));
let veil=-1; // snow veil while the map changes
function newMap(seed){
  for(const p of ptr.values())p.mode='none'; for(const b of balls)b.cat=null; balls.length=0; puffs.length=0; zballs.length=0; sled.riders[0]=sled.riders[1]=sled.held=null;
  gen(seed||1+(Math.random()*2147483000|0)); putSled(MAP.home); stepSled(); cam.x=camClamp(MAP.start); cam.oy=cam.v=0; cam.to=null; cam.y=camT(cam.x); demo=null;
  cats.forEach((c,i)=>{Object.assign(c,{mode:'act',k:1,ride:-1,held:null,ball:null,ice:null,cold:0,coat:0,mad:0,cap:0,dizzy:0,bR:0,sink:false,after:null,box:null,on:true,vx:0,vy:0,tilt:0,rx:freeX(MAP.start+(i?150:-150))}); c.ry=surfAt(c.rx); set(c,'sit','sit',rnd(.4,1.4)); pose(c); snap(c)});
}
let last=0,acc=0,slow=0,fr=0;
function tick(dt){time+=dt;stepBoxes();stepBalls();stepSled();for(const c of cats)stepCat(c);ballsVsCats()}
function frame(t){
  requestAnimationFrame(frame); let dt=(t-last)/1000; last=t; if(!(dt>0))return; if(dt>.25)dt=.016; fr++;
  if(fr>90&&fr<400){slow+=dt>.024?1:-.35; if(slow<0)slow=0; if(slow>50&&dpr>1.3){lastDpr=1.3;slow=0;resize()}}
  dt=Math.min(dt,.05); acc+=dt; let n=0; while(acc>=H&&n++<6){tick(H);acc-=H} if(acc>H)acc=0;
  stepSnow(); stepPuffs(dt); stepSplat(dt); stepCam(dt); shake*=Math.exp(-9*dt);
  sled.glow=0; for(const c of cats)if(c.mode==='held'&&abs(c.x[1]-sled.x)<110&&abs(c.y[1]-sled.y+40)<110)sled.glow=.7+.3*sin(time*9);
  if(veil>=0){const o=veil; veil+=dt*2.4; if(o<1&&veil>=1)newMap(); if(veil>=2)veil=-1}
  draw(); if(veil>=0){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1-abs(veil-1);g.fillStyle='#f4f6ff';g.fillRect(0,0,cv.width,cv.height);g.globalAlpha=1;g.setTransform(dpr,0,0,dpr,0,0)} if(cover>0||fade){g.setTransform(1,0,0,1,0,0);g.drawImage(scv,0,0,cv.width,cv.height);g.setTransform(dpr,0,0,dpr,0,0)} drawDemo(dt);
}
$('bMap').addEventListener('click',()=>{snd.init();if(veil<0){veil=0;snd.noise(.8,400,2600,.3,.8);[784,988,1319].forEach((n,i)=>snd.bell(n,.25+i*.09))}});
$('bSnd').addEventListener('click',()=>{snd.set(!snd.on);snd.init();$('bSnd').setAttribute('aria-pressed',snd.on);$('wv').setAttribute('visibility',snd.on?'visible':'hidden');$('xx').setAttribute('visibility',snd.on?'hidden':'visible')});
$('bSled').addEventListener('click',()=>{snd.init();if(!sled.riders[0]&&!sled.riders[1]&&!sled.held){burst(sled.x,sled.y-20,20,200);putSled(MAP.home,surfAt(MAP.home)-60);stepSled();snd.poof(.5)}cam.to='sled';cam.v=0});
addEventListener('resize',resize); addEventListener('orientationchange',()=>setTimeout(resize,250));
document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const id of[...ptr.keys()])drop({pointerId:id});snd.ac&&snd.ac.suspend&&snd.ac.suspend()}else{last=performance.now();snd.ac&&snd.init()}});
resize(); requestAnimationFrame(frame);
if(location.hash==='#debug')window.dbg={cats,balls,sled,cam,boxes,puffs,got,hitCat,splat,mkBall,toCam,think,set,go,jump,climb,surfAt,w2s,tick,mount,goLimp,sinkIn,zballs,stepSnow,stepPuffs,get cover(){return cover},get sc(){return sc},join,get demo(){return demo},aim,MAP,gen,newMap,freeze,chill,intoBall,other,land,camT,com,get veil(){return veil}};
}
