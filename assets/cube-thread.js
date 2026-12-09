/* Canary — "one thread" cube (About, next to Ashton's profile).
   A single glass cube turns slowly. One thread winds ring by ring into a sphere, holds, then lets go and
   settles on the floor. Own code, own file. White on black; the thread's tip is the only yellow.
   Reduced motion: one static frame (sphere complete). */
(function(){
const cv=document.querySelector('canvas[data-cube-thread]');if(!cv)return;
const x=cv.getContext('2d'),RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK='237,237,232',SUN='237,214,59',TAU=Math.PI*2,LOOP=15;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=v=>v*v*(3-2*v);
const mouse={x:0};addEventListener('pointermove',e=>{mouse.x=e.clientX/innerWidth-.5},{passive:true});
let vis=true,mob=false,N=26,M=84,pts=[],W=0,H=0,dpr=1;
function build(){ // the thread: one continuous spiral of N rings, each ring slightly ragged
 mob=W<420;N=mob?26:36;M=mob?64:96;pts=[];
 for(let k=0;k<=N*M;k++){const i=k/M,ph=Math.PI*(.05+.9*i/N),th=TAU*i+Math.sin(i*2.1)*.5;
  const rag=1+.045*Math.sin(i*5.3+th*2)+.03*Math.sin(i*11.7+1.3);
  pts.push({y:Math.cos(ph)*.66,r:Math.sin(ph)*.66*rag,th,i:i/N,j:Math.sin(k*12.9898)*.5+.5})}}
function size(){const r=cv.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}W=r.width;H=r.height;if(!pts.length||(W<420)!==mob)build()}
function draw(t){
 size();if(!W)return;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
 const a=t*TAU/32+mouse.x*.5+.5,b=-.3,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),R=Math.min(W,H)*.215,cx=W/2,cy=H*.5;
 const pr=(X,Y,Z)=>{const x1=X*ca-Z*sa,z1=X*sa+Z*ca,y1=Y*cb-z1*sb,z2=Y*sb+z1*cb,f=5/(5+z2);return[cx+x1*R*f,cy-y1*R*f,z2]};
 const ph=t%LOOP, FL=-.97;
 // timeline: wind 0.4–6.4 · hold to 9.8 · let go to 13.2 · clear to 15
 const wind=RM?1:ease(cl((ph-.4)/6,0,1)),n=Math.floor(wind*pts.length),tc=RM?-1:ph-9.8,fade=RM?1:1-cl((ph-13)/1.8,0,1)*cl((ph-13)/1.8,0,1);
 const grow=RM?1:cl(ph/.6,0,1);
 // cube: twelve edges, the bottom ones carry a floor glow
 const V=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(v=>pr(v[0],v[1],v[2]));
 const gl=RM?.12:.05+.16*cl(tc/1.6,0,1)*fade+.04*Math.sin(t*.9);
 const fc=pr(0,-1,0),g=x.createRadialGradient(fc[0],fc[1],0,fc[0],fc[1],R*1.25);g.addColorStop(0,`rgba(${INK},${gl*1.3})`);g.addColorStop(1,`rgba(${INK},0)`);
 x.save();x.beginPath();[0,1,5,4].forEach((q,i)=>i?x.lineTo(V[q][0],V[q][1]):x.moveTo(V[q][0],V[q][1]));x.closePath();x.clip();x.fillStyle=g;x.fillRect(0,0,W,H);x.restore();
 x.lineWidth=.8;
 for(const[i,j]of[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]){
  const d=(V[i][2]+V[j][2])/2,al=cl(.5-d*.14,.14,.6),bot=[0,1,4,5].includes(i)&&[0,1,4,5].includes(j)&&(i<4)===(j<4);
  x.strokeStyle=`rgba(${INK},${bot?Math.min(.8,al+.22):al*.8})`;x.beginPath();x.moveTo(V[i][0],V[i][1]);x.lineTo(V[j][0],V[j][1]);x.stroke()}
 // thread
 const B=6,bins=[...Array(B)].map(()=>[]);let head=null;
 const P=(k,second)=>{const p=pts[k];let y=p.y,r=p.r,th=p.th;
  const wob=.012*Math.sin(t*1.4+k*.045)+.01*Math.sin(t*.7+p.i*9);
  if(tc>0){const c=cl((tc-(1-p.i)*1.3)/1.7,0,1),g2=c*c;y=y+(FL+.02*p.j-y)*g2;r=r*(1+.42*g2);th+=g2*.6}
  r=r*(1+wob);y+=second*.012;
  return pr(Math.cos(th)*r,y,Math.sin(th)*r)};
 const cnt=Math.min(n,pts.length-1);
 for(let s=0;s<2;s++){let prev=null;
  for(let k=0;k<=cnt;k+=1){const q=P(k,s?1:0);
   if(prev&&k%(mob?1:1)===0){const d=1-cl((q[2]+1.6)/3.2,0,1),al=(.12+.78*d)*(s?.45:1)*fade*grow;bins[Math.min(B-1,Math.floor(al*B))].push(prev[0],prev[1],q[0],q[1])}
   prev=q;if(k===cnt&&!s)head=q}}
 x.lineWidth=1;x.lineCap='round';
 for(let i=0;i<B;i++){const q=bins[i];if(!q.length)continue;x.strokeStyle=`rgba(${INK},${(.1+(i+.5)/B*.85).toFixed(3)})`;x.beginPath();for(let j=0;j<q.length;j+=4){x.moveTo(q[j],q[j+1]);x.lineTo(q[j+2],q[j+3])}x.stroke()}
 // loose end while winding: the unspun thread hangs from the top corner, wavering
 if(!RM&&cnt<pts.length-1&&head){const top=pr(-.5,.98,-.25);x.strokeStyle=`rgba(${INK},.55)`;x.lineWidth=.8;x.beginPath();x.moveTo(head[0],head[1]);
  for(let u=1;u<=24;u++){const e=u/24,wx=Math.sin(e*14+t*3)*(1-e)*.05*R*.4;x.lineTo(head[0]+(top[0]-head[0])*e+wx*(1-e),head[1]+(top[1]-head[1])*e)}x.stroke()}
 // the tip — the only yellow
 const tip=RM?P(pts.length-1,0):head;
 if(tip&&fade>.02&&(RM||ph<13)){const pu=1+.15*Math.sin(t*4),sr=Math.max(2.2,R*.02);x.fillStyle=`rgba(${SUN},.2)`;x.beginPath();x.arc(tip[0],tip[1],sr*2.4*pu,0,7);x.fill();x.fillStyle=`rgb(${SUN})`;x.beginPath();x.arc(tip[0],tip[1],sr,0,7);x.fill()}
}
const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting});io.observe(cv);
if(RM){draw(8);addEventListener('resize',()=>draw(8));return}
window.__cubeThreadDraw=draw; // frame stepping for screenshots
if(/[?&]rec=1/.test(location.search))return;
const t0=performance.now();(function f(n){if(vis)draw((n-t0)/1000);requestAnimationFrame(f)})(t0);
})();
