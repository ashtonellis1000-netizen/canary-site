/* Canary — generative monochrome scenes, re-timed to the board's real GIF loops (see style-analysis.md).
   White only; the sun dot is the only yellow. Time t is in seconds. */
(function(){
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const REC=/[?&]rec=1/.test(location.search);
const INK='237,237,232',SUN='237,214,59',TAU=Math.PI*2;
const mouse={x:0,y:0};addEventListener('pointermove',e=>{mouse.x=e.clientX/innerWidth-.5;mouse.y=e.clientY/innerHeight-.5});
const ease=x=>x*x*(3-2*x),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
function fib(n){const p=[],g=Math.PI*(3-Math.sqrt(5));for(let i=0;i<n;i++){const y=1-(i/(n-1))*2,r=Math.sqrt(1-y*y),t=g*i;p.push([Math.cos(t)*r,y,Math.sin(t)*r])}return p}
function rnd(s){return()=>{s=(s*16807)%2147483647;return s/2147483647}}
const boil=t=>Math.floor(t*25)%12; // 12-frame, 480 ms boil (pins #18-20)
const S={
 /* HERO — #36 dotted sphere spinning on its vertical axis; #14 dissolve-and-reform; #24/#25 rays that
    flicker on a 6 s loop and turn with the sphere in 3D. */
 sphere(c,x,W,H,t,st){
  if(!st.p){const r=rnd(7);st.p=fib(W<700?1100:2200).map(p=>[...p,r(),r(),r()]);st.rays=fib(110).map(p=>[...p,r(),r()])}
  const mob=W<700,cx=mob?W*.5:W*.66,cy=mob?H*.185:H*.46,R=Math.min(W,H)*(mob?.23:.34);
  const a=t*TAU/14+mouse.x*.5,b=.32+mouse.y*.25,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  const rot=(X,Y,Z)=>{let x1=X*ca-Z*sa,z1=X*sa+Z*ca,y1=Y*cb-z1*sb;z1=Y*sb+z1*cb;return[x1,y1,z1]};
  // #14: scatter pulse once per 9.06 s (2 x the 4.53 s GIF loop), ~1.8 s long
  const ph=(t%9.06)/9.06,sc=ph<.2?Math.sin(ph/.2*Math.PI):0,scat=sc*sc;
  const fl=Math.floor(t*25/2);
  for(const[X,Y,Z,s1,ang,ln]of st.rays){const[x1,y1,z1]=rot(X,Y,Z);const d=(z1+1.4)/2.4;
   // #24: lengths re-randomize smoothly on a 6 s loop
   const L=R*(1.05+.55*(.5+.5*Math.sin(TAU*t/6+s1*40))*(.6+.4*ang));const s0=R*1.02;
   x.strokeStyle=`rgba(${INK},${(.03+d*.12)*(.85+.15*Math.sin(fl+s1*90))})`;x.lineWidth=.6;x.beginPath();x.moveTo(cx+x1*s0,cy+y1*s0);x.lineTo(cx+x1*L,cy+y1*L);x.stroke();
   x.fillStyle=`rgba(${INK},${.15+d*.6})`;x.fillRect(cx+x1*L-.8,cy+y1*L-.8,1.6,1.6)}
  const bf=boil(t),B=14;if(!st.bk)st.bk=[...Array(B)].map((_,i)=>`rgba(${INK},${((i+.5)/B).toFixed(3)})`);
  const bins=[...Array(B)].map(()=>[]);
  for(const[X,Y,Z,r1,r2,r3]of st.p){let[x1,y1,z1]=rot(X,Y,Z);
   if(scat>0){const k=scat*(.06+r1*.22);x1+=(r2-.5)*k*2+x1*k*.6;y1+=(r3-.5)*k*2+y1*k*.6}
   const d=(z1+1.4)/2.4;const fk=.8+.2*(((r1*977+bf*13)%1));const al=(.1+d*.85)*(1-scat*.45*r2)*fk;const s=.7+d*1.4;
   bins[Math.min(B-1,al*B|0)].push(cx+x1*R-s/2,cy+y1*R-s/2,s)}
  for(let i=0;i<B;i++){const q=bins[i];if(!q.length)continue;x.fillStyle=st.bk[i];x.beginPath();for(let j=0;j<q.length;j+=3)x.rect(q[j],q[j+1],q[j+2],q[j+2]);x.fill()}
  const sr=Math.max(3.5,R*.024),pu=1+.08*Math.sin(t*TAU/4);x.fillStyle=`rgba(${SUN},.2)`;x.beginPath();x.arc(cx,cy,sr*2.2*pu,0,7);x.fill();
  x.fillStyle=`rgb(${SUN})`;x.beginPath();x.arc(cx,cy,sr,0,7);x.fill();
 },
 /* SERVICES — #16: a drop falls for 3 s, strikes the centre, rings spread for 3 s. 6 s loop. #15 swirl tilt. */
 ripple(c,x,W,H,t){const mob=W<700,N=mob?60:120,M=56,L=6,ph=t%L,cxp=mob?W*.5:W*.64;
  const hor=H*.4,PH=H*.58,zc=.45,impY=hor+Math.pow(zc,1.3)*PH;
  if(ph<3){const q=ph/3,yy=H*.06+(impY-H*.06)*q*q;x.fillStyle=`rgba(${INK},${.45+.5*q})`;x.beginPath();x.arc(cxp,yy,2,0,7);x.fill();
   x.strokeStyle=`rgba(${INK},${.25*q})`;x.lineWidth=.6;x.beginPath();x.moveTo(cxp,yy-18*q);x.lineTo(cxp,yy);x.stroke()}
  const tr=ph-3;
  for(let j=0;j<M;j++){const z=j/M,py=hor+Math.pow(z,1.3)*PH;for(let i=0;i<N;i++){const u=(i/(N-1)-.5)*(.5+z*1.6);const px=cxp+u*W*1.1;const dx=u*3.4,dz=(z-zc)*3.4;const r=Math.sqrt(dx*dx+dz*dz);
   let h=Math.sin(r*2.4-t*.9)*2,b=0;
   if(tr>0){const front=tr*.9;const w=Math.cos((r-front)*9)*Math.exp(-Math.pow((r-front)*2.4,2))*Math.exp(-tr*.5);h+=w*30*(.5+z);b=Math.abs(w)*1.1}
   x.fillStyle=`rgba(${INK},${Math.min(1,.14+z*.6+b)})`;const s=.6+z*1.6;x.fillRect(px,py-h,s,s)}}},
 /* PRICING — #3: a warped grid with a pinch point that travels a slow path; 10 s loop. */
 warp(c,x,W,H,t){const n=26,cx=W*.68,cy=H*.5,S0=Math.min(W,H)*.75,ph=t/10*TAU;x.strokeStyle=`rgba(${INK},.28)`;x.lineWidth=.6;
  const px=Math.sin(ph)*.55,py=Math.sin(ph*2+.6)*.45,tw=.35*Math.sin(ph);
  const P=(u,v)=>{const dx=u-px,dy=v-py,g=Math.exp(-(dx*dx+dy*dy)*5);u-=dx*g*.45;v-=dy*g*.45;const r=Math.hypot(u,v),an=tw*(1-r*.5);const cu=Math.cos(an),su=Math.sin(an);const U=u*cu-v*su,V=u*su+v*cu;const f=1+.22*Math.cos(Math.atan2(V,U)*4+ph)*r;return[cx+U*S0*.5*f+mouse.x*16,cy+V*S0*.5*f+mouse.y*16]};
  for(let i=0;i<=n;i++){x.beginPath();for(let j=0;j<=n;j++){const p=P(i/n*2-1,j/n*2-1);j?x.lineTo(...p):x.moveTo(...p)}x.stroke();x.beginPath();for(let j=0;j<=n;j++){const p=P(j/n*2-1,i/n*2-1);j?x.lineTo(...p):x.moveTo(...p)}x.stroke()}
  const d=P(px,py);x.fillStyle=`rgba(${INK},.95)`;x.beginPath();x.arc(d[0],d[1],2.4,0,7);x.fill()},
 /* INSIGHTS — #17: needles aim at the centre; a length pulse travels inward on a 2.4 s loop. */
 needles(c,x,W,H,t){const g=W<700?24:34;const cx=W*(.62+mouse.x*.08),cy=H*(.5+mouse.y*.08),ph=t/2.4*TAU;x.lineWidth=1;
  for(let X=g/2;X<W;X+=g)for(let Y=g/2;Y<H;Y+=g){const dx=cx-X,dy=cy-Y,r=Math.hypot(dx,dy)+1;const w=.5+.5*Math.sin(ph+r*.018);const l=(3+w*11)*Math.min(1,r/60);
   x.strokeStyle=`rgba(${INK},${.08+w*.5*Math.min(1,500/r)})`;x.beginPath();x.moveTo(X,Y);x.lineTo(X+dx/r*l,Y+dy/r*l);x.stroke()}},
 /* CONTACT + CTA — #24: radial rays whose lengths flicker on a 6 s loop; #25 node ends. */
 burst(c,x,W,H,t,st){if(!st.r){const r=rnd(3);st.r=[...Array(120)].map(()=>[r()*TAU,r(),r(),r()])}const cx=W*(+c.dataset.cx||.5),cy=H/2,R=Math.min(W,H)*.42;
  for(const[a0,k,j,s]of st.r){const a=a0+t*TAU/60;const w=.5+.5*Math.sin(TAU*t/6+s*30);const L=R*(.3+k*.55+w*.15);const ex=cx+Math.cos(a)*L,ey=cy+Math.sin(a)*L*.9;
   x.strokeStyle=`rgba(${INK},${(.03+k*.1)*(.6+w*.6)})`;x.lineWidth=.6;x.beginPath();x.moveTo(cx,cy);x.lineTo(ex,ey);x.stroke();x.fillStyle=`rgba(${INK},${.25+k*.6*w})`;x.beginPath();x.arc(ex,ey,.8+j*1.6,0,7);x.fill()}
  x.fillStyle=`rgba(${INK},.9)`;x.beginPath();x.arc(cx,cy,1.6,0,7);x.fill()},
 /* W.01 QUOTING — #7: plates step down a stair onto the stack, one step every 0.9 s. */
 plates(c,x,W,H,t){const st=W*.26,h=st*.32,cx=W*.6,cy=H*.74;const q=(t%.9)/.9,e=ease(q);x.lineWidth=.8;
  const plate=(px,py,a,wd)=>{x.globalAlpha=a;x.fillStyle='#000';x.strokeStyle=`rgb(${INK})`;x.beginPath();x.moveTo(px-wd,py);x.lineTo(px,py-wd*.32);x.lineTo(px+wd,py);x.lineTo(px,py+wd*.32);x.closePath();x.fill();x.stroke();x.beginPath();x.moveTo(px-wd,py);x.lineTo(px-wd,py+3);x.lineTo(px,py+wd*.32+3);x.lineTo(px+wd,py+3);x.lineTo(px+wd,py);x.stroke();x.globalAlpha=1};
  for(let i=0;i<8;i++)plate(cx,cy-i*7,.8,st*.62);
  const top=cy-8*7;for(let k=5;k>=0;k--){const s=k-e;const px=cx-s*W*.085,py=top-s*H*.11;const a=s<0?0:(k==5?1-e:1)*.9;if(s>=-0.01)plate(px,py,a*(s<.2?ease(cl(s/.2,0,1))*.6+.4:1),st*.5)}},
 /* W.02 FOLLOW-UP — #25: radial lines with end nodes turning in 3D; half turn per 4.84 s. */
 orbit(c,x,W,H,t,st){if(!st.v){const r=rnd(5);st.v=fib(70).map(p=>[...p,.55+r()*.45,r()])}const cx=W/2,cy=H/2,R=Math.min(W,H)*.4,a=t*Math.PI/4.84,ca=Math.cos(a),sa=Math.sin(a),b=.5,cb=Math.cos(b),sb=Math.sin(b);
  for(const[X,Y,Z,k,s]of st.v){let x1=X*ca-Z*sa,z1=X*sa+Z*ca,y1=Y*cb-z1*sb;z1=Y*sb+z1*cb;const d=(z1+1.3)/2.3,ex=cx+x1*R*k,ey=cy+y1*R*k;
   x.strokeStyle=`rgba(${INK},${.06+d*.2})`;x.lineWidth=.6;x.beginPath();x.moveTo(cx,cy);x.lineTo(ex,ey);x.stroke();x.fillStyle=`rgba(${INK},${.3+d*.65})`;x.beginPath();x.arc(ex,ey,.8+d*1.4,0,7);x.fill()}
  x.fillStyle=`rgb(${INK})`;x.beginPath();x.arc(cx,cy,2,0,7);x.fill()},
 /* W.03 SCHEDULING — #4: a dot grid with inward needles tumbling in 3D; half turn per 5 s. */
 gridrays(c,x,W,H,t){const cx=W/2,cy=H/2,n=13,S0=Math.min(W,H)*.36,a=t*Math.PI/5;const ax=[.7071,.7071,0];const co=Math.cos(a),si=Math.sin(a);
  const R=(p)=>{const[ux,uy,uz]=ax,[X,Y,Z]=p;const d=ux*X+uy*Y+uz*Z;const cr=[uy*Z-uz*Y,uz*X-ux*Z,ux*Y-uy*X];return[X*co+cr[0]*si+ux*d*(1-co),Y*co+cr[1]*si+uy*d*(1-co),Z*co+cr[2]*si+uz*d*(1-co)]};
  const pr=p=>{const[X,Y,Z]=R(p),f=3/(3+Z);return[cx+X*S0*f,cy+Y*S0*f,Z]};
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const u=i/(n-1)*2-1,v=j/(n-1)*2-1;const A=pr([u,v,0]),B=pr([u*.86,v*.86,0]);x.strokeStyle=`rgba(${INK},${.18+(1-A[2])*.2})`;x.lineWidth=.7;x.beginPath();x.moveTo(A[0],A[1]);x.lineTo(B[0],B[1]);x.stroke()}
  for(const[u,v]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const A=pr([u*1.08,v*1.08,0]);x.fillStyle=`rgba(${INK},.9)`;x.beginPath();x.arc(A[0],A[1],2.6,0,7);x.fill()}},
 /* FOUNDER — #12 is a still pin: slow 24 s turn, thread boils at 25 fps like #18-20. */
 /* W.02 FOLLOW-UP — a lead dot, timed touchpoints along a line, ending at a person who is still pending. */
 followup(c,x,W,H,t){const L=9,ph=t%L,y=H*.52,x0=W*.14,x1=W*.86,N=4,T0=.9,TS=1.5;const xs=[...Array(N)].map((_,i)=>x0+(x1-x0)*i/(N-1));const tt=i=>T0+TS*i;
  const out=ph>8?1-(ph-8):1;x.globalAlpha=cl(out,0,1);
  for(let i=0;i<=48;i++){const px=x0+(x1-x0)*i/48;x.fillStyle=`rgba(${INK},.14)`;x.fillRect(px-.5,y-.5,1,1)}
  x.strokeStyle=`rgba(${INK},.16)`;x.lineWidth=.8;x.beginPath();x.moveTo(x0,y);x.lineTo(x1,y);x.stroke();
  const p=cl((ph-.5)/(tt(N-1)-.5+.2),0,1),px=x0+(x1-x0)*ease(p)*1;const head=Math.min(px,x1);
  x.strokeStyle=`rgba(${INK},.75)`;x.lineWidth=1.2;x.beginPath();x.moveTo(x0,y);x.lineTo(head,y);x.stroke();
  for(let i=0;i<N;i++){const a=cl((ph-tt(i)+.1)/.4,0,1),nx=xs[i];
   x.strokeStyle=`rgba(${INK},.35)`;x.lineWidth=.7;x.beginPath();x.moveTo(nx,y+10);x.lineTo(nx,y+10+(i%2?14:22));x.stroke();
   if(i===0){x.fillStyle=`rgb(${INK})`;x.beginPath();x.arc(nx,y,4.5,0,7);x.fill();const q=(t%2.2)/2.2;x.strokeStyle=`rgba(${INK},${.4*(1-q)})`;x.beginPath();x.arc(nx,y,5+q*16,0,7);x.stroke()}
   else if(i<N-1){x.fillStyle='#000';x.strokeStyle=`rgba(${INK},${.3+.6*a})`;x.lineWidth=1;x.beginPath();x.arc(nx,y,5,0,7);x.fill();x.stroke();if(a>0){x.fillStyle=`rgba(${INK},${a})`;x.beginPath();x.arc(nx,y,2.4,0,7);x.fill();const q=cl((ph-tt(i))/1.2,0,1);x.strokeStyle=`rgba(${INK},${.5*(1-q)})`;x.beginPath();x.arc(nx,y,6+q*20,0,7);x.stroke()}}
   else{const s2=10,pu=a>=1?.55+.35*Math.sin((ph-tt(i))*2.4):.3+.25*a;x.strokeStyle=`rgba(${INK},${pu})`;x.lineWidth=1.1;x.strokeRect(nx-s2,y-s2,s2*2,s2*2);x.fillStyle=`rgba(${INK},${pu*.7})`;x.beginPath();x.arc(nx,y,2,0,7);x.fill()}}
  if(p<1){const g=x.createRadialGradient(head,y,0,head,y,14);g.addColorStop(0,`rgba(${INK},.9)`);g.addColorStop(1,`rgba(${INK},0)`);x.fillStyle=g;x.beginPath();x.arc(head,y,14,0,7);x.fill()}
  x.globalAlpha=1},
 /* W.03 SCHEDULING HOLD — a week of dot slots; a request scans a few, then one slot is held for the reviewer. */
 calendar(c,x,W,H,t){const L=10,ph=t%L,cols=5,rows=5,cell=Math.min(W*.6/(cols-1),H*.62/(rows-1)),gx=W/2-cell*(cols-1)/2,gy=H/2-cell*(rows-1)/2+cell*.1;const pos=(i,j)=>[gx+i*cell,gy+j*cell];
  const out=ph>9?1-(ph-9):1;x.globalAlpha=cl(out,0,1);
  const way=[[3,2],[0,4],[4,3],[2,1],[0,2],[1,2]],T=[.7,1.6,2.5,3.4,4.3,5.2];
  let k=0;while(k<T.length-1&&ph>T[k+1])k++;let cur;if(ph<T[0])cur=pos(...way[0]);else if(k>=T.length-1||ph>=T[T.length-1])cur=pos(...way[way.length-1]);else{const f=ease(cl((ph-T[k])/(T[k+1]-T[k]),0,1)),a=pos(...way[k]),b=pos(...way[k+1]);cur=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
  const held=ph>5.5,hp=pos(1,2);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const[px,py]=pos(i,j);const near=Math.max(0,1-Math.hypot(px-cur[0],py-cur[1])/(cell*.9));const hd=held&&i===1&&j===2;
   const base=j===0?.55:.24;x.fillStyle=`rgba(${INK},${hd?0:Math.min(1,base+near*.5)})`;x.beginPath();x.arc(px,py,(j===0?2.1:1.6)+near*1.2,0,7);x.fill()}
  x.strokeStyle=`rgba(${INK},.2)`;x.lineWidth=.7;x.beginPath();x.moveTo(gx-cell*.4,gy+cell*.5);x.lineTo(gx+cell*(cols-1)+cell*.4,gy+cell*.5);x.stroke();
  if(ph<5.6){x.strokeStyle=`rgba(${INK},.8)`;x.lineWidth=1;x.beginPath();x.arc(cur[0],cur[1],8,0,7);x.stroke()}
  if(held){const q=cl((ph-5.5)/.7,0,1),e=ease(q),sz=cell*.36*(1.5-.5*e),pu=.55+.3*Math.sin((ph-5.5)*2.2);x.strokeStyle=`rgba(${INK},${.18+.0*e})`;x.setLineDash([2,4]);x.beginPath();x.moveTo(hp[0],gy);x.lineTo(hp[0],hp[1]-sz);x.moveTo(gx-cell*.4,hp[1]);x.lineTo(hp[0]-sz,hp[1]);x.stroke();
   x.setLineDash([4,3]);x.strokeStyle=`rgba(${INK},${e*pu})`;x.lineWidth=1.1;x.strokeRect(hp[0]-sz,hp[1]-sz,sz*2,sz*2);x.setLineDash([]);x.fillStyle=`rgba(${INK},${e})`;x.beginPath();x.arc(hp[0],hp[1],3,0,7);x.fill()}
  x.globalAlpha=1},
 cube(c,x,W,H,t,st){if(!st.q){const r=rnd(11);st.q=[...Array(700)].map(()=>[r()*2-1,r()*2-1,r()*2-1]);st.th=[...Array(90)].map((_,i)=>[Math.sin(i*.4)*.08+(r()-.5)*.05,i/45-1,Math.cos(i*.3)*.08])}
  const a=t*TAU/24+mouse.x*.4,b=-.35,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),R=Math.min(W,H)*.22,cx=W/2,cy=H/2,bf=boil(t);
  const pr=([X,Y,Z])=>{let x1=X*ca-Z*sa,z1=X*sa+Z*ca,y1=Y*cb-z1*sb;z1=Y*sb+z1*cb;const f=4/(4+z1);return[cx+x1*R*f,cy+y1*R*f,z1]};
  const V=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(pr);x.strokeStyle=`rgba(${INK},.5)`;x.lineWidth=.7;
  for(const[i,j]of[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]){x.beginPath();x.moveTo(V[i][0],V[i][1]);x.lineTo(V[j][0],V[j][1]);x.stroke()}
  for(const p of st.q){const[X,Y,Z]=pr(p);x.fillStyle=`rgba(${INK},${.05+(1-Z)*.12})`;x.fillRect(X,Y,1,1)}
  x.strokeStyle=`rgba(${INK},.9)`;x.beginPath();st.th.forEach((p,i)=>{const[X,Y]=pr([p[0]+Math.sin(i*7+bf)*.012,p[1],p[2]]);i?x.lineTo(X,Y):x.moveTo(X,Y)});x.stroke()}
};
const items=[];
document.querySelectorAll('canvas[data-scene]').forEach(c=>{const f=S[c.dataset.scene];if(!f)return;const x=c.getContext('2d');const it={c,x,f,st:{},vis:true};items.push(it);
 new IntersectionObserver(e=>{it.vis=e[0].isIntersecting}).observe(c)});
function size(it){const r=it.c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);const w=Math.round(r.width*d),h=Math.round(r.height*d);if(it.c.width!==w||it.c.height!==h){it.c.width=w;it.c.height=h;it.st={}}return[r.width,r.height,d]}
function render(tms,all){for(const it of items){if(!all&&!it.vis)continue;const[W,H,d]=size(it);it.x.setTransform(d,0,0,d,0,0);it.x.clearRect(0,0,W,H);it.f(it.c,it.x,W,H,tms/1000,it.st)}}
window.__canaryStep=function(tms){render(tms,true);(window.__canaryR||[]).forEach(r=>r.draw(tms))};
window.__canaryPerf={frames:0,ms:0};
function frame(t){const a=performance.now();render(RM?4000:t);const p=window.__canaryPerf;p.frames++;p.ms+=performance.now()-a;if(!RM)requestAnimationFrame(frame)}
if(!REC){requestAnimationFrame(frame);if(RM)addEventListener('resize',()=>requestAnimationFrame(frame))}
})();
/* chrome: header state, menu, reveal, HUD clock */
(function(){const h=document.querySelector('.head');const on=()=>h&&h.classList.toggle('scrolled',scrollY>40);addEventListener('scroll',on,{passive:true});on();
const t=document.querySelector('.menu-t'),n=document.querySelector('.nav');t&&t.addEventListener('click',()=>{const o=n.classList.toggle('open');t.setAttribute('aria-expanded',o);t.textContent=o?'CLOSE':'MENU'});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.rv').forEach(el=>io.observe(el));
const ck=document.querySelectorAll('[data-clock]');const tick=()=>{const d=new Date(),p=v=>String(v).padStart(2,'0');ck.forEach(el=>el.textContent=`${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`)};tick();setInterval(tick,1000);
const f=document.querySelector('form[data-preview]');f&&f.addEventListener('submit',e=>{e.preventDefault();document.querySelector('.notice').classList.add('on')});
})();
/* contact prefill from ?service= and ?need= */
(function(){const q=new URLSearchParams(location.search),f=document.querySelector('form[data-preview]');if(!f)return;const s=f.querySelector('#s'),p=f.querySelector('#p');if(s&&q.get('service')!==null&&[...s.options].some(o=>o.value===q.get('service')))s.value=q.get('service');if(p&&q.get('need'))p.value=q.get('need')})();
