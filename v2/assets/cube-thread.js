/* Canary — "one thread" cube (About, next to Ashton's profile).
   A single glass cube turns slowly, exactly one full turn per 16 s loop. One thread drops in from the top,
   winds ring by ring into a sphere, holds, lets go and settles into a puddle on the floor, then gathers off the
   floor and rewinds back up into the dropping thread. The second half of the loop is the first half played
   backwards, so the end of the loop is exactly the start of the next one: no fade, no cut, no reset.
   Every phase uses an easing with zero speed at both ends, and every wobble completes whole cycles per loop.
   Own code, own file. White on black; the thread's tip is the only yellow.
   Reduced motion: one static frame (sphere complete). */
(function(){
const cv=document.querySelector('canvas[data-cube-thread]');if(!cv)return;
const x=cv.getContext('2d'),RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK='237,237,232',SUN='237,214,59',TAU=Math.PI*2,LOOP=16;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const sm5=u=>{u=cl(u,0,1);return u*u*u*(u*(u*6-15)+10)};              // zero speed AND zero acceleration at 0 and 1
const tr=(ph,a,b)=>sm5((ph-a)/(b-a));
const mouse={x:0};addEventListener('pointermove',e=>{mouse.x=e.clientX/innerWidth-.5},{passive:true});
let vis=true,mob=false,N=36,M=96,pts=[],W=0,H=0,dpr=1;
function build(){ // the thread: one continuous spiral of N rings, each ring slightly ragged
 mob=W<420;N=mob?26:36;M=mob?64:96;pts=[];
 for(let k=0;k<=N*M;k++){const i=k/M,ph=Math.PI*(.05+.9*i/N),th=TAU*i+Math.sin(i*2.1)*.5;
  const rag=1+.045*Math.sin(i*5.3+th*2)+.03*Math.sin(i*11.7+1.3);
  pts.push({y:Math.cos(ph)*.66,r:Math.sin(ph)*.66*rag,th,i:i/N,j:Math.sin(k*12.9898)*.5+.5})}}
function size(){const r=cv.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}W=r.width;H=r.height;if(!pts.length||(W<420)!==mob)build()}

/* Story time u runs 0 → 8 s → 0 over the 16 s loop, so the loop is a palindrome.
   u:  0.0–0.5 start (loose thread hanging, first small ring) · 0.5–4.5 wind the sphere · 4.5–5.5 hold
       5.5–7.5 collapse into the puddle · 7.5–8.0 hold the puddle · then the same in reverse.          */
function phase(t){const ph=((t%LOOP)+LOOP)%LOOP;
 if(RM)return{wind:1,col:0,s:.31};
 const u=ph<=LOOP/2?ph:LOOP-ph;
 return{wind:tr(u,.5,4.5),col:tr(u,5.5,7.5),s:ph/LOOP}}

function draw(t){
 size();if(!W)return;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
 const P0=phase(t),s=P0.s,wind=P0.wind,col=P0.col;
 // cube turns exactly once per loop
 const a=s*TAU+mouse.x*.5+.5,b=-.3,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),R=Math.min(W,H)*.215,cx=W/2,cy=H*.5;
 const pr=(X,Y,Z)=>{const x1=X*ca-Z*sa,z1=X*sa+Z*ca,y1=Y*cb-z1*sb,z2=Y*sb+z1*cb,f=5/(5+z2);return[cx+x1*R*f,cy-y1*R*f,z2]};
 const FL=-.97,L=pts.length-1;
 const nl=Math.max(M*.55,wind*L);          // length of thread drawn (fractional); start state is a small top ring
 // cube
 const V=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(v=>pr(v[0],v[1],v[2]));
 const gl=.05+.16*col+.04*Math.sin(TAU*s*2);
 const fc=pr(0,-1,0),g=x.createRadialGradient(fc[0],fc[1],0,fc[0],fc[1],R*1.25);g.addColorStop(0,`rgba(${INK},${gl*1.3})`);g.addColorStop(1,`rgba(${INK},0)`);
 x.save();x.beginPath();[0,1,5,4].forEach((q,i)=>i?x.lineTo(V[q][0],V[q][1]):x.moveTo(V[q][0],V[q][1]));x.closePath();x.clip();x.fillStyle=g;x.fillRect(0,0,W,H);x.restore();
 x.lineWidth=.8;
 for(const[i,j]of[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]){
  const dd=(V[i][2]+V[j][2])/2,al=cl(.5-dd*.14,.14,.6),bot=[0,1,4,5].includes(i)&&[0,1,4,5].includes(j)&&(i<4)===(j<4);
  x.strokeStyle=`rgba(${INK},${bot?Math.min(.8,al+.22):al*.8})`;x.beginPath();x.moveTo(V[i][0],V[i][1]);x.lineTo(V[j][0],V[j][1]);x.stroke()}
 // thread position of point k (fractional k interpolates)
 const P=(k,second)=>{k=cl(k,0,L);const k0=Math.floor(k),f=k-k0,p=pts[k0],q=pts[Math.min(L,k0+1)];
  let y=p.y+(q.y-p.y)*f,r=p.r+(q.r-p.r)*f,th=p.th+(q.th-p.th)*f;
  const wob=.012*Math.sin(TAU*s*4+k*.045)+.01*Math.sin(TAU*s*2+p.i*9);
  if(col>0){const g2=Math.pow(cl((col*3-(1-p.i)*1.3)/1.7,0,1),2);y=y+(FL+.02*p.j-y)*g2;r=r*(1+.42*g2);th+=g2*.6}
  r=r*(1+wob);y+=second*.012;
  return pr(Math.cos(th)*r,y,Math.sin(th)*r)};
 const B=6,bins=[...Array(B)].map(()=>[]);
 const nFull=Math.ceil(nl);
 for(let s2=0;s2<2;s2++){let prev=null;
  for(let k=0;k<=nFull;k++){const kk=Math.min(k,nl);const q=P(kk,s2?1:0);
   if(prev){const dz=1-cl((q[2]+1.6)/3.2,0,1),al=(.12+.78*dz)*(s2?.45:1);bins[Math.min(B-1,Math.floor(al*B))].push(prev[0],prev[1],q[0],q[1])}
   prev=q;if(kk>=nl)break}}
 x.lineWidth=1;x.lineCap='round';
 for(let i=0;i<B;i++){const q=bins[i];if(!q.length)continue;x.strokeStyle=`rgba(${INK},${(.1+(i+.5)/B*.85).toFixed(3)})`;x.beginPath();for(let j=0;j<q.length;j+=4){x.moveTo(q[j],q[j+1]);x.lineTo(q[j+2],q[j+3])}x.stroke()}
 const head=P(nl,0);
 // loose end: the unspun thread hangs from the top corner to the head
 if(!RM&&nl<L-.5){const top=pr(-.5,.98,-.25);x.strokeStyle=`rgba(${INK},.55)`;x.lineWidth=.8;x.beginPath();x.moveTo(head[0],head[1]);
  for(let u=1;u<=24;u++){const e=u/24,wx=Math.sin(e*14+TAU*s*8)*(1-e)*.05*R*.4;x.lineTo(head[0]+(top[0]-head[0])*e+wx*(1-e),head[1]+(top[1]-head[1])*e)}x.stroke()}
 // the tip — the only yellow
 const tip=RM?P(L,0):head;
 if(tip){const pu=1+.15*Math.sin(TAU*s*10),sr=Math.max(2.2,R*.02);x.fillStyle=`rgba(${SUN},.2)`;x.beginPath();x.arc(tip[0],tip[1],sr*2.4*pu,0,7);x.fill();x.fillStyle=`rgb(${SUN})`;x.beginPath();x.arc(tip[0],tip[1],sr,0,7);x.fill()}
}
const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting});io.observe(cv);
if(RM){draw(5);addEventListener('resize',()=>draw(5));return}
window.__cubeThreadDraw=draw; // frame stepping for screenshots
window.__cubeThreadLoop=LOOP;
if(/[?&]rec=1/.test(location.search))return;
const t0=performance.now();(function f(n){if(vis)draw((n-t0)/1000);requestAnimationFrame(f)})(t0);
})();
