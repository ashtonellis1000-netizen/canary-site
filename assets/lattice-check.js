/* Canary — "lattice check" cube (About, next to Jack Rissling's profile). Placeholder artwork, not a photo.
   Same glass cube, line weight, palette and floor glow as the founder's one-thread cube (assets/cube-thread.js);
   the cube turns exactly once per 16 s loop. Inside: a 3D lattice of points (7 x 7 x 7) that stands for records.
   A thin scan plane sweeps down through the lattice from top to bottom, "checking" it row by row: points the plane
   has passed settle into a brighter, verified state and a faint verified layer glows at the plane. At the bottom
   the whole lattice is verified and holds; then the plane sweeps back up and the lattice returns to its unchecked
   state. The second half of the loop is the first half played backwards, so the end is exactly the start:
   no fade, no cut, no reset. Every phase uses an easing with zero speed at both ends; the shimmer completes whole
   cycles per loop. White on black; the scanning edge carries the only yellow (one tiny dot).
   Reduced motion: one static frame (half checked). */
(function(){
const cvs=[...document.querySelectorAll('canvas[data-lattice-check]')];if(!cvs.length)return;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK='237,237,232',SUN='237,214,59',TAU=Math.PI*2,LOOP=16;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const sm5=u=>{u=cl(u,0,1);return u*u*u*(u*(u*6-15)+10)};
const tr=(ph,a,b)=>sm5((ph-a)/(b-a));
const mouse={x:0};addEventListener('pointermove',e=>{mouse.x=e.clientX/innerWidth-.5},{passive:true});

for(const cv of cvs)setup(cv);

function setup(cv){
const x=cv.getContext('2d');
let vis=true,W=0,H=0,dpr=1,G=5,lat=[];
function build(){ // lattice of G^3 points, slightly inset from the cube walls
 G=W<420?4:5;lat=[];const e=.64,st=2*e/(G-1);
 for(let i=0;i<G;i++)for(let j=0;j<G;j++)for(let k=0;k<G;k++)
  lat.push({X:-e+i*st,Y:-e+j*st,Z:-e+k*st,j:Math.sin(i*12.9+j*78.2+k*37.7)*43758.5%1});}
function size(){const r=cv.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}const old=W;W=r.width;H=r.height;if(!lat.length||(W<420)!==(old<420&&old>0))build()}

/* Story time u runs 0 → 8 s → 0 over the 16 s loop (palindrome).
   u: 0.0–0.6 hold (unchecked) · 0.6–6.4 scan top → bottom · 6.4–8.0 hold (all verified) · then reverse. */
function phase(t){const ph=((t%LOOP)+LOOP)%LOOP;
 if(RM)return{scan:.5,s:.31};
 const u=ph<=LOOP/2?ph:LOOP-ph;
 return{scan:tr(u,.6,6.4),s:ph/LOOP}}

function draw(t){
 size();if(!W)return;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
 const P0=phase(t),s=P0.s,scan=P0.scan;
 const a=s*TAU+mouse.x*.5+.5,b=-.3,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),R=Math.min(W,H)*.215,cx=W/2,cy=H*.5;
 const pr=(X,Y,Z)=>{const x1=X*ca-Z*sa,z1=X*sa+Z*ca,y1=Y*cb-z1*sb,z2=Y*sb+z1*cb,f=5/(5+z2);return[cx+x1*R*f,cy-y1*R*f,z2]};
 // cube (identical to the founder's cube)
 const V=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(v=>pr(v[0],v[1],v[2]));
 const gl=.05+.1*scan+.04*Math.sin(TAU*s*2);
 const fc=pr(0,-1,0),g=x.createRadialGradient(fc[0],fc[1],0,fc[0],fc[1],R*1.25);g.addColorStop(0,`rgba(${INK},${gl*1.3})`);g.addColorStop(1,`rgba(${INK},0)`);
 x.save();x.beginPath();[0,1,5,4].forEach((q,i)=>i?x.lineTo(V[q][0],V[q][1]):x.moveTo(V[q][0],V[q][1]));x.closePath();x.clip();x.fillStyle=g;x.fillRect(0,0,W,H);x.restore();
 const cube=()=>{x.lineWidth=.8;
  for(const[i,j]of[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]){
   const dd=(V[i][2]+V[j][2])/2,al=cl(.5-dd*.14,.14,.6),bot=[0,1,4,5].includes(i)&&[0,1,4,5].includes(j)&&(i<4)===(j<4);
   x.strokeStyle=`rgba(${INK},${bot?Math.min(.8,al+.22):al*.8})`;x.beginPath();x.moveTo(V[i][0],V[i][1]);x.lineTo(V[j][0],V[j][1]);x.stroke()}};

 // scan plane height: from just above the top row to just below the bottom row
 const TOP=.86,BOT=-.86,ys=TOP+(BOT-TOP)*scan,E=.8;
 const scanning=scan>0.001&&scan<.999;
 // scan plane: a thin glass sheet spanning the lattice, drawn in two halves (behind / in front of the lattice by depth)
 const S=[[-E,ys,-E],[E,ys,-E],[E,ys,E],[-E,ys,E]].map(v=>pr(v[0],v[1],v[2]));
 const plane=()=>{if(!scanning)return;
  x.beginPath();S.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();
  x.fillStyle=`rgba(${INK},.045)`;x.fill();x.lineWidth=.8;x.strokeStyle=`rgba(${INK},.45)`;x.stroke();
  // verified glow just above the plane
  const c=pr(0,ys,0),gg=x.createRadialGradient(c[0],c[1],0,c[0],c[1],R*.95);gg.addColorStop(0,`rgba(${INK},.12)`);gg.addColorStop(1,`rgba(${INK},0)`);
  x.fillStyle=gg;x.beginPath();S.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()};

 // points, back to front
 const P=lat.map(p=>{const q=pr(p.X,p.Y,p.Z);
  const d=(p.Y-ys)/.09;                       // >0 above the plane (checked), <0 below (unchecked)
  const ver=sm5(.5+d/2);                      // smooth verified state across a thin band at the plane
  const near=Math.exp(-d*d*.5)*Math.sin(Math.PI*scan); // glow as the plane passes (fades out at both ends of the sweep)
  const shim=.5+.5*Math.sin(TAU*s*3+p.j*TAU);
  return{q,ver,near,shim}}).sort((m,n)=>n.q[2]-m.q[2]);
 const drawPoints=back=>{const pr0=Math.max(1.3,R*.009);
  for(const p of P){const isBack=p.q[2]>0;if(isBack!==back)continue;
   const dz=1-cl((p.q[2]+1.6)/3.2,0,1);
   const al=cl(.34+.2*dz+.46*p.ver+.25*p.near+(.05*p.shim*(1-p.ver)),0,1);
   const r=pr0*1.9*(1+.45*p.near+.2*p.ver)*(0.85+.25*dz);
   if(p.near>.25){x.fillStyle=`rgba(${INK},${.16*p.near})`;x.beginPath();x.arc(p.q[0],p.q[1],r*2.8,0,7);x.fill()}
   x.fillStyle=`rgba(${INK},${al})`;x.beginPath();x.arc(p.q[0],p.q[1],r,0,7);x.fill()}};

 // painter order: back points, plane, front points, cube edges on top
 drawPoints(true);plane();drawPoints(false);cube();

 // the only yellow: a tiny dot riding the front edge of the scan plane
 if(scanning){let bi=0,bz=1e9;for(let i=0;i<4;i++){const z=(S[i][2]+S[(i+1)%4][2])/2;if(z<bz){bz=z;bi=i}} // front-most edge
  const A=S[bi],Bp=S[(bi+1)%4];const w=.5+.5*Math.sin(TAU*s*2); // slides along the front edge, whole cycles per loop
  const px=A[0]+(Bp[0]-A[0])*w,py=A[1]+(Bp[1]-A[1])*w,sr=Math.max(1.8,R*.016);
  x.fillStyle=`rgba(${SUN},.22)`;x.beginPath();x.arc(px,py,sr*2.6,0,7);x.fill();x.fillStyle=`rgb(${SUN})`;x.beginPath();x.arc(px,py,sr,0,7);x.fill()}
}
const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting});io.observe(cv);
if(RM){draw(5);addEventListener('resize',()=>draw(5));return}
window.__latticeCheckDraw=draw;window.__latticeCheckLoop=LOOP;
if(/[?&]rec=1/.test(location.search))return;
const t0=performance.now();(function f(n){if(vis)draw((n-t0)/1000);requestAnimationFrame(f)})(t0);
}
})();
