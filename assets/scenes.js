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
  x.fillStyle='rgb('+INK+')';
  for(let j=0;j<M;j++){const z=j/M,py=hor+Math.pow(z,1.3)*PH;for(let i=0;i<N;i++){const u=(i/(N-1)-.5)*(.5+z*1.6);const px=cxp+u*W*1.1;if(px<-3||px>W)continue;const dx=u*3.4,dz=(z-zc)*3.4;const r=Math.sqrt(dx*dx+dz*dz);
   let h=Math.sin(r*4.2-t*.72)*5,b=0;
   if(tr>0){const front=tr*.9;const w=Math.cos((r-front)*9)*Math.exp(-Math.pow((r-front)*2.4,2))*Math.exp(-tr*.5);h+=w*ease(Math.min(1,tr*6))*34*(.5+z);b=Math.max(0,w)*1.35+Math.abs(w)*.35}
   const key=1/(1+r*r*.86);
   const shade=mob?.62:.28+.72*ease(cl((px/W-.26)/.34,0,1));
   x.globalAlpha=cl((.1+z*.52+key*.48+h*.009+b)*shade,0,1)*ease(Math.min(1,z*5));
   const s=.68+z*1.65+key*.32;
   x.fillRect(px,py-h,s,s)
  }}
  x.globalAlpha=1},
 /* PRICING — #3: a warped grid with a pinch point that travels a slow path; 10 s loop. */
 warp(c,x,W,H,t){const n=26,cx=W*.68,cy=H*.5,S0=Math.min(W,H)*.75,ph=t/14*TAU;
  const light=x.createRadialGradient(cx+S0*.23*Math.sin(ph),cy-S0*.12,0,cx,cy,S0*.76);
  light.addColorStop(0,`rgba(${INK},.68)`);
  light.addColorStop(.45,`rgba(${INK},.34)`);
  light.addColorStop(1,`rgba(${INK},.025)`);
  x.strokeStyle=light;x.lineWidth=.68;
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
  for(const[a0,k,j,s]of st.r){const a=a0+t*TAU/78+.035*Math.sin(t*.65+s*6);const w=.5+.5*Math.sin(TAU*t/6+s*30);const L=R*(.3+k*.55+w*.15);const ex=cx+Math.cos(a)*L,ey=cy+Math.sin(a)*L*.9;
   x.strokeStyle=`rgba(${INK},${(.025+k*.16)*(.35+w*.7)*(.55+j*.6)})`;x.lineWidth=.6;x.beginPath();x.moveTo(cx,cy);x.lineTo(ex,ey);x.stroke();x.fillStyle=`rgba(${INK},${.12+j*.25+k*.55*w})`;x.beginPath();x.arc(ex,ey,.8+j*1.6,0,7);x.fill()}
  x.fillStyle=`rgba(${INK},.9)`;x.beginPath();x.arc(cx,cy,1.6,0,7);x.fill()},
 /* W.01 QUOTING — #7: plates step down a stair onto the stack, one step every 0.9 s. */
 plates(c,x,W,H,t){const st=W*.26,h=st*.32,cx=W*.6,cy=H*.74;const q=(t%.9)/.9,e=ease(q);x.lineWidth=.8;
  const plate=(px,py,a,wd)=>{x.globalAlpha=a;x.fillStyle='#000';x.strokeStyle=`rgb(${INK})`;x.beginPath();x.moveTo(px-wd,py);x.lineTo(px,py-wd*.32);x.lineTo(px+wd,py);x.lineTo(px,py+wd*.32);x.closePath();x.fill();x.stroke();x.beginPath();x.moveTo(px-wd,py);x.lineTo(px-wd,py+3);x.lineTo(px,py+wd*.32+3);x.lineTo(px+wd,py+3);x.lineTo(px+wd,py);x.stroke();x.globalAlpha=1};
  for(let i=0;i<8;i++)plate(cx,cy-i*7,.24+i*.09,st*.62);
  const top=cy-8*7;for(let k=5;k>=0;k--){const s=k-e;const px=cx-s*W*.085,py=top-s*H*.11;const a=(k===5?1-e:1)*(.98-s*.12);if(s>=-0.01)plate(px,py,a*(s<.2?ease(cl(s/.2,0,1))*.6+.4:1),st*(.62-.04*s))}},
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
  const out=ph>8?1-(ph-8):1;x.globalAlpha=ease(Math.min(out,ph*2,1));
  for(let i=0;i<=48;i++){const px=x0+(x1-x0)*i/48;x.fillStyle=`rgba(${INK},.14)`;x.fillRect(px-.5,y-.5,1,1)}
  x.strokeStyle=`rgba(${INK},.16)`;x.lineWidth=.8;x.beginPath();x.moveTo(x0,y);x.lineTo(x1,y);x.stroke();
  const p=cl((ph-.5)/(tt(N-1)-.5+.2),0,1),px=x0+(x1-x0)*ease(p)*1;const head=Math.min(px,x1);
  x.strokeStyle=`rgba(${INK},.75)`;x.lineWidth=1.2;x.beginPath();x.moveTo(x0,y);x.lineTo(head,y);x.stroke();
  for(let i=0;i<N;i++){const a=cl((ph-tt(i)+.1)/.4,0,1),nx=xs[i];
   x.strokeStyle=`rgba(${INK},.35)`;x.lineWidth=.7;x.beginPath();x.moveTo(nx,y+10);x.lineTo(nx,y+10+(i%2?14:22));x.stroke();
   if(i===0){x.fillStyle=`rgb(${INK})`;x.beginPath();x.arc(nx,y,4.5,0,7);x.fill();const q=(t%2.2)/2.2;x.strokeStyle=`rgba(${INK},${.4*(1-q)})`;x.beginPath();x.arc(nx,y,5+q*16,0,7);x.stroke()}
   else if(i<N-1){x.fillStyle='#000';x.strokeStyle=`rgba(${INK},${.3+.6*a})`;x.lineWidth=1;x.beginPath();x.arc(nx,y,5,0,7);x.fill();x.stroke();if(a>0){x.fillStyle=`rgba(${INK},${a})`;x.beginPath();x.arc(nx,y,2.4,0,7);x.fill();const q=cl((ph-tt(i))/1.2,0,1);x.strokeStyle=`rgba(${INK},${.5*(1-q)})`;x.beginPath();x.arc(nx,y,6+q*20,0,7);x.stroke()}}
   else{const s2=10,pu=a>=1?.55+.35*Math.sin((ph-tt(i))*2.4):.3+.25*a;x.strokeStyle=`rgba(${INK},${pu})`;x.lineWidth=1.1;x.strokeRect(nx-s2,y-s2,s2*2,s2*2);x.fillStyle=`rgba(${INK},${pu*.7})`;x.beginPath();x.arc(nx,y,2,0,7);x.fill()}}
  if(p<1){const g=x.createRadialGradient(head,y,0,head,y,14);g.addColorStop(0,`rgba(${INK},.9)`);g.addColorStop(.35,`rgba(${INK},.26)`);g.addColorStop(1,`rgba(${INK},0)`);x.fillStyle=g;x.beginPath();x.arc(head,y,14,0,7);x.fill()}
  x.globalAlpha=1},
 /* W.03 SCHEDULING HOLD — a week of dot slots; a request scans a few, then one slot is held for the reviewer. */
 calendar(c,x,W,H,t){const L=10,ph=t%L,cols=5,rows=5,cell=Math.min(W*.6/(cols-1),H*.62/(rows-1)),gx=W/2-cell*(cols-1)/2,gy=H/2-cell*(rows-1)/2+cell*.1;const pos=(i,j)=>[gx+i*cell,gy+j*cell];
  const out=ph>9?1-(ph-9):1;x.globalAlpha=ease(Math.min(out,ph*2,1));
  const way=[[3,2],[0,4],[4,3],[2,1],[0,2],[1,2]],T=[.7,1.6,2.5,3.4,4.3,5.2];
  let k=0;while(k<T.length-1&&ph>T[k+1])k++;let cur;if(ph<T[0])cur=pos(...way[0]);else if(k>=T.length-1||ph>=T[T.length-1])cur=pos(...way[way.length-1]);else{const f=ease(cl((ph-T[k])/(T[k+1]-T[k]),0,1)),a=pos(...way[k]),b=pos(...way[k+1]);cur=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
  const held=ph>5.5,hp=pos(1,2);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const[px,py]=pos(i,j);const near=Math.max(0,1-Math.hypot(px-cur[0],py-cur[1])/(cell*1.6));const hd=held&&i===1&&j===2;
   const base=(j===0?.64:.38)-.025*((i-2)**2+j);x.fillStyle=`rgba(${INK},${hd?0:Math.min(1,base+near*.5)})`;x.beginPath();x.arc(px,py,(j===0?2.1:1.6)+near*1.2,0,7);x.fill()}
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
  x.strokeStyle=`rgba(${INK},.9)`;x.beginPath();st.th.forEach((p,i)=>{const[X,Y]=pr([p[0]+Math.sin(i*7+bf)*.012,p[1],p[2]]);i?x.lineTo(X,Y):x.moveTo(X,Y)});x.stroke()},
 /* ABOUT HERO — particle man. Rebuilt as canvas from the still: crisp silhouette, procedural ground, and a sun that
    glides from the horizon to stand in front of him (plays once, then holds; reduced motion shows the end state). */
 standing(c,x,W,H,t,st){
  const sc=Math.max(W/16,H/9),fw=16*sc,fh=9*sc,al=W<900?.38:.5,ox=(W-fw)*al,oy=(H-fh)/2,u=fw/1280,mob=W<700;
  const X=v=>ox+v*fw,Y=v=>oy+v*fh;
  if(!st.g){const r=rnd(19),G=[],N=mob?44:62;
   for(let k=0;k<N;k++){const d=(k+.5)/N,yy=.69+.34*Math.pow(d,1.45),sx=(.0042+.019*d)*(mob?1.5:1),n=Math.ceil(1.5/sx);
    for(let i=0;i<n;i++){G.push([-.18+i*sx+(r()-.5)*sx*.9,yy+(r()-.5)*sx*.45,.5+1.9*d,.32+.55*d,r()])}}
   for(let i=0;i<150;i++){const a=r()*TAU,rr=Math.sqrt(r());G.push([.7015+Math.cos(a)*rr*.05,.747+Math.sin(a)*rr*.0085,.9+r()*.8,.7+.3*r(),r()])}
   st.g=G;st.f=[0.70016,0.5552,1.0,0.69847,0.55687,1.0,0.69684,0.5583,1.0,0.69515,0.55969,1.0,0.69524,0.56157,1.0,0.69455,0.56384,1.0,0.69373,0.56518,1.0,0.69367,0.568,1.0,0.69301,0.5708,1.0,0.69304,0.57358,1.0,0.69375,0.5766,1.0,0.69379,0.5791,1.0,0.69452,0.58202,1.0,0.69468,0.5833,1.0,0.69295,0.58625,1.0,0.69212,0.58746,1.0,0.69069,0.58897,1.0,0.68985,0.59037,1.0,0.68806,0.59181,1.0,0.68664,0.59282,1.0,0.68596,0.59454,1.0,0.68512,0.59707,1.0,0.68516,0.5986,1.0,0.68527,0.60149,1.0,0.68439,0.60432,1.0,0.68436,0.60682,1.0,0.68442,0.6098,1.0,0.68358,0.61239,1.0,0.68361,0.61493,1.0,0.68365,0.61812,1.0,0.68347,0.62084,1.0,0.68352,0.62372,1.0,0.68343,0.62626,1.0,0.68287,0.62794,1.0,0.68264,0.63049,1.0,0.68284,0.63325,1.0,0.68294,0.63595,1.0,0.68284,0.63874,1.0,0.68292,0.64166,1.0,0.68278,0.64421,1.0,0.68216,0.64733,1.0,0.68209,0.65016,1.0,0.68206,0.65269,1.0,0.68197,0.65544,1.0,0.68214,0.65813,1.0,0.68198,0.66107,1.0,0.68205,0.66397,1.0,0.68271,0.66504,1.0,0.68281,0.66822,1.0,0.68287,0.67086,1.0,0.68435,0.67365,1.0,0.68514,0.67511,1.0,0.68666,0.6778,1.0,0.68749,0.67924,1.0,0.6883,0.68091,1.0,0.68918,0.68354,1.0,0.68812,0.68606,1.0,0.68823,0.68896,1.0,0.68888,0.69183,1.0,0.68915,0.69287,1.0,0.68899,0.69572,1.0,0.68907,0.6987,1.0,0.68922,0.70136,1.0,0.68912,0.70419,1.0,0.6892,0.70705,1.0,0.68917,0.70957,1.0,0.68905,0.71239,1.0,0.68996,0.71537,1.0,0.68982,0.71799,1.0,0.68988,0.72074,1.0,0.68977,0.72368,1.0,0.69004,0.72635,1.0,0.6898,0.729,1.0,0.69052,0.73202,1.0,0.69069,0.73333,1.0,0.69065,0.73613,1.0,0.69064,0.73868,1.0,0.68981,0.74168,1.0,0.68978,0.74438,1.0,0.69134,0.7444,1.0,0.69304,0.74439,1.0,0.69452,0.74456,1.0,0.69614,0.74468,1.0,0.69749,0.74456,1.0,0.69918,0.74446,1.0,0.70007,0.74321,1.0,0.70008,0.7403,1.0,0.70013,0.73746,1.0,0.69999,0.73483,1.0,0.69996,0.73224,1.0,0.70008,0.72947,1.0,0.7,0.72634,1.0,0.70001,0.72371,1.0,0.69995,0.72089,1.0,0.7,0.71828,1.0,0.69995,0.71542,1.0,0.69995,0.71237,1.0,0.69994,0.70956,1.0,0.70001,0.70709,1.0,0.70001,0.70425,1.0,0.70013,0.70143,1.0,0.70002,0.69857,1.0,0.69987,0.69594,1.0,0.69986,0.69315,1.0,0.7,0.69043,1.0,0.69999,0.68739,1.0,0.70003,0.68464,1.0,0.70077,0.68195,1.0,0.70233,0.68192,1.0,0.70306,0.68331,1.0,0.70296,0.68609,1.0,0.70303,0.68904,1.0,0.70322,0.6914,1.0,0.70314,0.69443,1.0,0.70304,0.6973,1.0,0.70309,0.69975,1.0,0.7031,0.70276,1.0,0.70313,0.70538,1.0,0.70317,0.70844,1.0,0.70304,0.71102,1.0,0.70312,0.71381,1.0,0.70326,0.7167,1.0,0.70305,0.71933,1.0,0.70312,0.72254,1.0,0.70311,0.72502,1.0,0.70317,0.72777,1.0,0.7033,0.73048,1.0,0.70318,0.73336,1.0,0.70317,0.73595,1.0,0.70326,0.73887,1.0,0.70313,0.74154,1.0,0.70307,0.74452,1.0,0.70476,0.74455,1.0,0.70634,0.74454,1.0,0.70781,0.74456,1.0,0.70942,0.74443,1.0,0.71099,0.74462,1.0,0.71252,0.74162,1.0,0.71256,0.74054,1.0,0.71248,0.73749,1.0,0.71249,0.73489,1.0,0.71236,0.732,1.0,0.71259,0.72905,1.0,0.71262,0.72646,1.0,0.71246,0.72364,1.0,0.71238,0.72075,1.0,0.71186,0.71793,1.0,0.71264,0.71527,1.0,0.71258,0.71251,1.0,0.71232,0.70964,1.0,0.71251,0.70678,1.0,0.71239,0.70422,1.0,0.71245,0.70115,1.0,0.71245,0.69873,1.0,0.71246,0.69596,1.0,0.7134,0.69445,1.0,0.71319,0.69149,1.0,0.71328,0.68901,1.0,0.71252,0.68619,1.0,0.71325,0.68476,1.0,0.71324,0.6819,1.0,0.71396,0.67895,1.0,0.71481,0.67762,1.0,0.71633,0.67509,1.0,0.71718,0.67402,1.0,0.71882,0.67075,1.0,0.71959,0.66949,1.0,0.71948,0.66682,1.0,0.71947,0.66346,1.0,0.71959,0.66103,1.0,0.72043,0.65824,1.0,0.72022,0.65577,1.0,0.72023,0.65281,1.0,0.72043,0.65002,1.0,0.72031,0.64724,1.0,0.72038,0.64433,1.0,0.72036,0.64175,1.0,0.72049,0.63884,1.0,0.72024,0.63621,1.0,0.72028,0.63337,1.0,0.72032,0.63072,1.0,0.71948,0.62776,1.0,0.71933,0.62627,1.0,0.71965,0.62352,1.0,0.71948,0.62066,1.0,0.71958,0.61808,1.0,0.71866,0.61537,1.0,0.71877,0.6126,1.0,0.7187,0.60996,1.0,0.718,0.60832,1.0,0.71793,0.60552,1.0,0.71804,0.60274,1.0,0.71805,0.60008,1.0,0.71729,0.59734,1.0,0.7164,0.59557,1.0,0.71487,0.59317,1.0,0.71408,0.59174,1.0,0.71246,0.59022,1.0,0.71086,0.58908,1.0,0.71017,0.58743,1.0,0.70849,0.5847,1.0,0.70871,0.5834,1.0,0.70854,0.58075,1.0,0.70949,0.57791,1.0,0.70944,0.57516,1.0,0.70942,0.57233,1.0,0.70931,0.56965,1.0,0.70939,0.56695,1.0,0.70843,0.56538,1.0,0.70789,0.56245,1.0,0.70707,0.55983,1.0,0.7063,0.55826,1.0,0.70468,0.55709,1.0,0.70322,0.55557,1.0,0.70235,0.55558,1.0,0.70086,0.55541,1.0,0.6999,0.55974,0.7,0.69679,0.56242,0.7,0.6961,0.56673,0.7,0.69523,0.57233,0.7,0.69596,0.57646,0.7,0.69675,0.58177,0.7,0.69536,0.58605,0.7,0.69291,0.59022,0.7,0.69066,0.59305,0.7,0.68828,0.59598,0.7,0.68744,0.60132,0.7,0.68668,0.60572,0.7,0.6868,0.61129,0.7,0.68593,0.61664,0.7,0.686,0.62217,0.7,0.68522,0.62788,0.7,0.6851,0.63332,0.7,0.68515,0.63913,0.7,0.68536,0.64443,0.7,0.68438,0.64829,0.7,0.68439,0.65417,0.7,0.68429,0.65983,0.7,0.68503,0.66525,0.7,0.68517,0.67066,0.7,0.68757,0.67515,0.7,0.68974,0.67897,0.7,0.69145,0.68194,0.7,0.69053,0.68746,0.7,0.6914,0.69304,0.7,0.69147,0.69866,0.7,0.69154,0.70436,0.7,0.69146,0.70987,0.7,0.69229,0.71538,0.7,0.69209,0.71956,0.7,0.69219,0.72522,0.7,0.69219,0.73063,0.7,0.69299,0.73634,0.7,0.6922,0.74024,0.7,0.69534,0.74022,0.7,0.69767,0.73889,0.7,0.69768,0.7336,0.7,0.69762,0.72778,0.7,0.69764,0.72232,0.7,0.69756,0.71657,0.7,0.69765,0.71119,0.7,0.69765,0.70549,0.7,0.69759,0.70007,0.7,0.69777,0.69449,0.7,0.69767,0.68895,0.7,0.69758,0.68329,0.7,0.69998,0.67921,0.7,0.70312,0.679,0.7,0.70556,0.68357,0.7,0.70545,0.68756,0.7,0.70549,0.69316,0.7,0.70535,0.69884,0.7,0.70543,0.70434,0.7,0.70548,0.70967,0.7,0.70546,0.7154,0.7,0.7054,0.72078,0.7,0.70543,0.72615,0.7,0.70557,0.73202,0.7,0.70547,0.73766,0.7,0.70696,0.74027,0.7,0.71029,0.74041,0.7,0.70998,0.73426,0.7,0.71008,0.72931,0.7,0.71012,0.72358,0.7,0.70942,0.71793,0.7,0.71017,0.714,0.7,0.71019,0.70839,0.7,0.71011,0.70285,0.7,0.71012,0.6974,0.7,0.71114,0.69156,0.7,0.70999,0.68744,0.7,0.71097,0.68209,0.7,0.71258,0.67767,0.7,0.71478,0.67379,0.7,0.7171,0.6696,0.7,0.71717,0.664,0.7,0.71802,0.65844,0.7,0.71803,0.65403,0.7,0.71799,0.64861,0.7,0.71799,0.64323,0.7,0.71795,0.6374,0.7,0.71791,0.6319,0.7,0.71725,0.62628,0.7,0.71728,0.62087,0.7,0.71639,0.61509,0.7,0.71643,0.61121,0.7,0.71549,0.60572,0.7,0.71575,0.60005,0.7,0.7141,0.59617,0.7,0.71103,0.59293,0.7,0.70859,0.58887,0.7,0.70702,0.58578,0.7,0.70631,0.58047,0.7,0.70704,0.57498,0.7,0.7071,0.5694,0.7,0.70619,0.56535,0.7,0.7048,0.56107,0.7,0.70167,0.55976,0.7,0.69503,0.68278,0.45,0.70352,0.62788,0.45,0.69383,0.68423,0.45,0.70798,0.71169,0.45,0.70597,0.65917,0.45,0.70566,0.59482,0.45,0.69542,0.72453,0.45,0.70134,0.58352,0.45,0.69709,0.67104,0.45,0.71376,0.61986,0.45,0.70068,0.66843,0.45,0.7091,0.61199,0.45,0.69761,0.68156,0.45,0.69682,0.68137,0.45,0.69688,0.63934,0.45,0.6998,0.6727,0.45,0.70208,0.60711,0.45,0.70519,0.57692,0.45,0.70152,0.61954,0.45,0.70966,0.67051,0.45,0.70968,0.60481,0.45,0.70495,0.59319,0.45,0.69869,0.63733,0.45,0.69435,0.63793,0.45,0.70833,0.60527,0.45,0.69203,0.61813,0.45,0.69544,0.64716,0.45,0.70256,0.61497,0.45,0.70049,0.64288,0.45,0.70475,0.59713,0.45,0.68975,0.65866,0.45,0.71071,0.66668,0.45,0.7163,0.63113,0.45,0.69745,0.6386,0.45,0.70002,0.60817,0.45,0.70711,0.63077,0.45,0.69723,0.60174,0.45,0.69191,0.67665,0.45,0.69971,0.61356,0.45,0.70935,0.66861,0.45,0.71116,0.59941,0.45,0.69504,0.60545,0.45,0.70671,0.60478,0.45,0.71508,0.63017,0.45,0.69815,0.65288,0.45,0.6893,0.63773,0.45,0.69023,0.63803,0.45,0.71341,0.64796,0.45,0.70989,0.59908,0.45]}
  if(c._t0===undefined)c._t0=t;
  let p=RM?1:cl((t-c._t0-.9)/8.5,0,1);p=p*p*p*(p*(p*6-15)+10);
  const sxp=.498+(.652-.498)*p,syp=.682+.011*p-.005*Math.sin(p*Math.PI),pulse=1+.06*Math.sin(t*TAU/4),
        sX=X(sxp),sY=Y(syp),R=.075*fw;
  const near=(px,py)=>{const dx=px-sX,dy=(py-sY)*1.8,d2=dx*dx+dy*dy;return d2<R*R?1-Math.sqrt(d2)/R:0};
  // ground
  const bins=[[],[],[],[],[],[]],warm=[];
  for(const[gx,gy,s,a,q]of st.g){const px=X(gx),py=Y(gy);if(px<-4||px>W+4||py<-4||py>H+4)continue;const g=near(px,py)*p;
   if(g>.02)warm.push(px,py,s*u,Math.min(1,a+g*.9),g);else bins[Math.min(5,a*6|0)].push(px,py,s*u)}
  for(let i=0;i<6;i++){const b=bins[i];if(!b.length)continue;x.fillStyle=`rgba(${INK},${(.34+i*.13).toFixed(2)})`;x.beginPath();for(let j=0;j<b.length;j+=3){const s=Math.max(1,b[j+2]*1.25);x.rect(b[j]-s/2,b[j+1]-s/2,s,s)}x.fill()}
  for(let j=0;j<warm.length;j+=5){const s=Math.max(.9,warm[j+2]),g=warm[j+4];x.fillStyle=`rgba(${255},${Math.round(237-g*60)},${Math.round(232-g*140)},${warm[j+3]})`;x.fillRect(warm[j]-s/2,warm[j+1]-s/2,s,s)}
  // figure: crisp silhouette
  const F=st.f,fs=Math.max(1.5,1.55*u);
  for(let i=0;i<F.length;i+=3){const px=X(F[i]),py=Y(F[i+1]),w=F[i+2],g=near(px,py)*p;
   x.fillStyle=g>.02?`rgba(255,${Math.round(236-g*70)},${Math.round(225-g*150)},${Math.min(1,.8+.2*w)})`:`rgba(${INK},${(.5+.5*w).toFixed(2)})`;x.fillRect(px-fs/2,py-fs/2,fs,fs)}
  // sun
  const sr=Math.max(3,3.4*u*pulse);
  const gl=x.createRadialGradient(sX,sY,0,sX,sY,sr*9);gl.addColorStop(0,'rgba(237,170,59,.42)');gl.addColorStop(.35,'rgba(237,150,59,.12)');gl.addColorStop(1,'rgba(237,150,59,0)');
  x.fillStyle=gl;x.beginPath();x.arc(sX,sY,sr*9,0,7);x.fill();
  x.fillStyle=`rgba(${SUN},.28)`;x.beginPath();x.arc(sX,sY,sr*2.1,0,7);x.fill();
  x.fillStyle='rgb(255,200,70)';x.beginPath();x.arc(sX,sY,sr,0,7);x.fill()},
 /* PRICING HERO — gravity well. Wireframe plane bending into an oval hole; slow inward ripple, a faint drift, and a
    soft light pulse travelling in. Pure canvas, ~5k segments; reduced motion shows one still frame. */
 funnel(c,x,W,H,t){
  const mob=W<700,n=mob?20:28,m=mob?44:72,s=Math.min(W,H*1.7)*(mob?.36:.27),cx=W*(mob?.58:.7),cy=H*(mob?.32:.27);
  const a=.95,ca=Math.cos(a),sa=Math.sin(a),D=7,rot=.035*Math.sin(t*TAU/40),cr=Math.cos(rot),sr=Math.sin(rot);
  const Pt=(gx,gy)=>{ // gx,gy: world grid coords; well at origin
   let X=gx*cr-gy*sr,Y=gx*sr+gy*cr;const r=Math.hypot(X,Y);
   let Z=-1.25/Math.sqrt(r*r+.12)+.18+.05*Math.sin(r*3.2+t*TAU/9)*Math.exp(-r*.5);
   const up=Z*ca+Y*sa,dep=D+Y*ca-Z*sa,f=7/dep;return[cx+X*s*f*.5,cy-up*s*f*.5,r]};
  x.lineWidth=.7;
  const L=3.1;
  for(let pass=0;pass<2;pass++)for(let i=0;i<=n;i++){const k=(i/n*2-1)*L*1.0;let pm=null;
   for(let j=0;j<=m;j++){const v=(j/m*2-1)*L*1.5-0;const p=pass?Pt(v,k*.8):Pt(k*1.25,v*.8);
    if(j){const al=(.14+.5*Math.exp(-p[2]*.3))*(.9+.1*Math.sin(p[2]*2.4+t*TAU/9));x.strokeStyle=`rgba(${INK},${al.toFixed(3)})`;x.beginPath();x.moveTo(pm[0],pm[1]);x.lineTo(p[0],p[1]);x.stroke()}
    pm=p}}
  // soft light pulse falling inward along a ring of the well
  const ph=(t%7)/7,rr=2.2*(1-ph)+.12;x.strokeStyle=`rgba(${INK},${(.28*Math.sin(ph*Math.PI)).toFixed(3)})`;x.lineWidth=1;x.beginPath();
  for(let j=0;j<=90;j++){const th=j/90*TAU,p=Pt(Math.cos(th)*rr,Math.sin(th)*rr);j?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}x.stroke()}
};
const items=[];
document.querySelectorAll('canvas[data-scene]').forEach(c=>{const f=S[c.dataset.scene];if(!f)return;const x=c.getContext('2d');const it={c,x,f,st:{},vis:true,r:null};items.push(it);
 new IntersectionObserver(e=>{it.vis=e[0].isIntersecting}).observe(c);
 // CSS size is read from ResizeObserver, not from getBoundingClientRect() on every frame (that read forces layout)
 new ResizeObserver(es=>{const b=es[0].contentRect;it.r=[b.width,b.height];if(RM)requestAnimationFrame(frame)}).observe(c)}); // reduced motion draws once: redraw after layout has the new size
function size(it){if(!it.r){const r=it.c.getBoundingClientRect();it.r=[r.width,r.height]}const d=Math.min(devicePixelRatio||1,2);const w=Math.round(it.r[0]*d),h=Math.round(it.r[1]*d);if(it.c.width!==w||it.c.height!==h){it.c.width=w;it.c.height=h;it.st={}}return[it.r[0],it.r[1],d]}
function render(tms,all){for(const it of items){if(!all&&!it.vis)continue;const[W,H,d]=size(it);it.x.setTransform(d,0,0,d,0,0);it.x.clearRect(0,0,W,H);it.f(it.c,it.x,W,H,tms/1000,it.st)}}
window.__canaryStep=function(tms){render(tms,true);(window.__canaryR||[]).forEach(r=>r.draw(tms))};
window.__canaryPerf={frames:0,ms:0};
function frame(t){const a=performance.now();render(RM?4000:t);const p=window.__canaryPerf;p.frames++;p.ms+=performance.now()-a;if(!RM)requestAnimationFrame(frame)}
if(!REC){requestAnimationFrame(frame);if(RM)addEventListener('resize',()=>requestAnimationFrame(frame))}
})();
/* chrome: header state, menu, reveal, HUD clock */
(function(){const h=document.querySelector('.head');
// header state comes from a 1px sentinel at y=40, not a scroll listener: reading scrollY forces a style+layout flush
// (on every scroll event, and once at script time, where it blocked first paint)
if(h){const s=document.createElement('div');s.setAttribute('aria-hidden','true');s.style.cssText='position:absolute;top:39px;left:0;width:1px;height:1px;visibility:hidden;pointer-events:none';document.body.appendChild(s);new IntersectionObserver(es=>h.classList.toggle('scrolled',!es[0].isIntersecting)).observe(s)}
const t=document.querySelector('.menu-t'),n=document.querySelector('.nav');t&&t.addEventListener('click',()=>{const o=n.classList.toggle('open');t.setAttribute('aria-expanded',o);t.textContent=o?'CLOSE':'MENU'});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.rv').forEach(el=>io.observe(el));
const ck=document.querySelectorAll('[data-clock]');const tick=()=>{const d=new Date(),p=v=>String(v).padStart(2,'0');ck.forEach(el=>el.textContent=`${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`)};tick();setInterval(tick,1000);
const f=document.querySelector('form[data-preview]');f&&f.addEventListener('submit',e=>{e.preventDefault();document.querySelector('.notice').classList.add('on')});
})();
/* contact prefill from ?service= and ?need= */
(function(){const q=new URLSearchParams(location.search),f=document.querySelector('form[data-preview]');if(!f)return;const s=f.querySelector('#s'),p=f.querySelector('#p');if(s&&q.get('service')!==null&&[...s.options].some(o=>o.value===q.get('service')))s.value=q.get('service');if(p&&q.get('need'))p.value=q.get('need')})();
