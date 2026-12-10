/* Canary — live point-cloud bands (WebGL). Particles are pre-sampled from the band's still image
   (pts-*.js) and animated entirely in the vertex shader. Motion after board pins #18–22 and #33:
   figures "boil" on a 12-frame / 480 ms loop at 25 fps; the AI figure and data streams drift and dissolve. */
(function(){
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const REC=/[?&]rec=1/.test(location.search);
window.__canaryR=window.__canaryR||[];
const VS=`
attribute vec2 a_p;attribute vec3 a_d; // d = lum, seed, type
uniform vec2 u_res;uniform vec3 u_fit;uniform float u_t,u_dpr,u_sz,u_mode;uniform vec2 u_sun;uniform vec4 u_light; // light: x,y,size,alpha
uniform vec2 u_hand;uniform vec3 u_m;uniform float u_in;
varying float v_a;varying float v_k;
float h(float n){return fract(sin(n)*43758.5453);}
void main(){
 float lum=a_d.x/255.,sd=a_d.y,ty=a_d.z;vec2 p=a_p;float a=.18+lum*.95;
 float fr=mod(floor(u_t*25.),12.); // 12-frame 480 ms boil loop (pins #18-20)
 vec2 j=vec2(h(sd*91.7+fr)-.5,h(sd*37.3+fr*1.7)-.5);
 float fl=.72+.28*h(sd*13.1+fr*3.1);
 v_k=0.;
 if(ty>8.5){ // sun dot + glow
  p=u_sun;gl_PointSize=u_light.z*u_dpr*(ty>9.5?1.:5.5);v_a=u_light.w*(ty>9.5?1.:.22);v_k=ty>9.5?2.:1.;
  vec2 s=(u_fit.yz+p*u_fit.x)/u_res*2.-1.;gl_Position=vec4(s.x,-s.y,0.,1.);return;}
 if(ty>2.5){ // converging dust: AI stream particles gathering into the light (handoff)
  float L=8.,ph=mod(u_t,L)/L;float g=smoothstep(.0,.25,ph)*(1.-smoothstep(.25,.3,ph));
  float q=clamp((ph-sd*.12)/.25,0.,1.);q=q*q*(3.-2.*q);
  p=mix(p,u_hand,q);a=a*(.35+.65*q)*g*1.4;
 } else if(ty>1.5){ // streaming / dissolving particles
  float L=u_mode<.5?4.5:3.6;float ph=fract(u_t/L+sd*7.13);
  vec2 dir=u_mode<.5?vec2(.07,-.03):vec2(.036,.0);
  p+=dir*(ph-.5);
  p.y+=sin(p.x*(u_mode<.5?22.:16.)+u_t*1.3+sd*2.)*(u_mode<.5?.005:.0035);
  a*=sin(3.14159*ph);a*=1.15;
 } else if(ty>0.5){ // terrain: slow travelling swell (pins #16, #33)
  p.y+=sin(p.x*26.-u_t*1.1)*.0035+sin(p.x*61.+u_t*.7)*.0012;
 }
 p+=j*(1.2/u_fit.x);a*=fl;
 vec2 sp=u_fit.yz+p*u_fit.x;
 float q=clamp(u_in*1.7-sd*.7,0.,1.);q=q*q*(3.-2.*q);float an=sd*43.98;sp+=vec2(cos(an),sin(an))*(80.+h(sd*5.3)*260.)*(1.-q);a*=q;
 vec2 dm=sp-u_m.xy;float L=length(dm)+.001;float f=1.-smoothstep(0.,130.,L);sp+=dm/L*f*f*38.*u_m.z;a*=1.+f*u_m.z*.6;
 vec2 s=sp/u_res*2.-1.;gl_Position=vec4(s.x,-s.y,0.,1.);
 gl_PointSize=(.85+lum*1.25)*u_sz*u_dpr;v_a=clamp(a,0.,1.);
}`;
const FS=`precision mediump float;varying float v_a;varying float v_k;
void main(){vec2 c=gl_PointCoord-.5;float d=length(c);
 if(v_k>1.5){float e=1.-smoothstep(.36,.5,d);gl_FragColor=vec4(vec3(.929,.839,.231)*e*v_a,e*v_a);return;}
 if(v_k>.5){float e=exp(-d*d*18.);gl_FragColor=vec4(vec3(.929,.839,.231)*e*v_a,e*v_a);return;}
 float e=1.-smoothstep(.3,.5,d);gl_FragColor=vec4(vec3(.929,.929,.91)*e*v_a,e*v_a);}`;
// regions in normalized image coords
const CFG={
 handoff:{mode:0,align:1,cls(x,y,r){ // two particle hands (Creation-of-Adam pose); the right hand dissolves toward the right
   if(x>.912)return 2; if(x>.732){const f=(x-.732)/.18;return r<.04+f*.9?2:(r>.985?3:0)} return 0},
   handH:[.654,.5],handA:[.654,.5]},
 review:{mode:1,align:0,cls(x,y,r){ if(x>.43&&x<.555&&y>.43&&y<.63)return 0; // the sheet
   if(x<.265&&y<.84)return 2; if(x<.35&&y<.27)return 2; if(x>.36&&x<.47&&y>.37&&y<.545)return 2; return 0},
   sheet:[.505,.47]}
};
function decode(b64,max){const s=atob(b64),n=Math.min(s.length/5|0,max),P=new Float32Array(n*2);const L=new Uint8Array(n);for(let i=0;i<n;i++){const o=i*5;P[i*2]=(s.charCodeAt(o)|s.charCodeAt(o+1)<<8)/65535;P[i*2+1]=(s.charCodeAt(o+2)|s.charCodeAt(o+3)<<8)/65535;L[i]=s.charCodeAt(o+4)}return[P,L,n]}
function sh(gl,t,src){const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s}
function init(c){
 const name=c.dataset.pts,cfg=CFG[name],b64=(window.CANARY_PTS||{})[name];if(!cfg||!b64)return;
 const gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:REC});if(!gl)return;
 let pr;try{pr=gl.createProgram();gl.attachShader(pr,sh(gl,gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl,gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw 0}catch(e){console.warn('band gl',e);return}
 const mobile=innerWidth<700;const[P,L,n]=decode(b64,mobile?20000:60000);
 const D=new Float32Array((n+2)*3),Q=new Float32Array((n+2)*2);Q.set(P);
 for(let i=0;i<n;i++){const r=((i*2654435761)>>>0)/4294967296;D[i*3]=L[i];D[i*3+1]=r;D[i*3+2]=cfg.cls(P[i*2],P[i*2+1],r)}
 D[n*3+2]=9;D[(n+1)*3+2]=10; // glow, core
 const bp=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferData(gl.ARRAY_BUFFER,Q,gl.STATIC_DRAW);const lp=gl.getAttribLocation(pr,'a_p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
 const bd=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bd);gl.bufferData(gl.ARRAY_BUFFER,D,gl.STATIC_DRAW);const ld=gl.getAttribLocation(pr,'a_d');gl.enableVertexAttribArray(ld);gl.vertexAttribPointer(ld,3,gl.FLOAT,false,0,0);
 gl.useProgram(pr);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const U=k=>gl.getUniformLocation(pr,k);const u={res:U('u_res'),fit:U('u_fit'),t:U('u_t'),dpr:U('u_dpr'),sz:U('u_sz'),mode:U('u_mode'),sun:U('u_sun'),light:U('u_light'),hand:U('u_hand'),m:U('u_m'),inn:U('u_in')};
 let mx=-1e4,my=-1e4,tx=-1e4,ty=-1e4,ms=0,mt=0,t0=null;addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();tx=e.clientX-r.left;ty=e.clientY-r.top;mt=(ty>-40&&ty<r.height+40)?1:0},{passive:true});
 const it={vis:true,c};new IntersectionObserver(e=>{it.vis=e[0].isIntersecting;if(it.vis&&t0===null)t0=performance.now()},{rootMargin:'100px'}).observe(c);
 function draw(tms){const r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);const W=Math.round(r.width*d),H=Math.round(r.height*d);if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  const iw=16,ih=9,sc=Math.max(r.width/iw,r.height/ih),fw=iw*sc,fh=ih*sc;const ox=(r.width-fw)*cfg.align,oy=(r.height-fh)/2;
  const t=tms/1000;mx+=(tx-mx)*.18;my+=(ty-my)*.18;ms+=(mt-ms)*.08;gl.uniform3f(u.m,mx,my,ms);gl.uniform1f(u.inn,REC||t0===null?1:Math.min(1,(tms-t0)/1800));gl.uniform2f(u.res,r.width,r.height);gl.uniform3f(u.fit,fw,ox,oy*(fw/fw));
  // fit uses one scale for x and y: p is normalized to width for x and height for y, so pass separate via trick
  gl.uniform3f(u.fit,fw,ox,oy);gl.uniform1f(u.t,t);gl.uniform1f(u.dpr,d);gl.uniform1f(u.sz,Math.max(1,fw/1280));gl.uniform1f(u.mode,cfg.mode);
  let sx,sy,sz=Math.max(5,fw*.0058),sa=1;
  if(cfg.mode===0){ // light: forms at the AI hand, crosses to the person, rests, fades. 8 s loop
   const L=8,ph=(t%L)/L,[ax,ay]=cfg.handA,[hx,hy]=cfg.handH;const e=x=>x*x*(3-2*x);sz*=1.7;
   if(ph<.3){sx=ax;sy=ay;sa=.6+.4*e(Math.min(1,ph/.3));sz*=.7+.3*sa}
   else if(ph<.5){const q=e((ph-.3)/.2);sx=ax+(hx-ax)*q;sy=ay+(hy-ay)*q-Math.sin(q*Math.PI)*.018}
   else if(ph<.9){sx=hx;sy=hy;sa=.85+.15*Math.sin(t*2.6)}
   else{sx=hx;sy=hy;sa=.6+.4*(1-e((ph-.9)/.1))}
   gl.uniform2f(u.hand,ax,ay);
  }else{ // a small approval dot on the sheet, pulses once per 3.6 s stream cycle
   [sx,sy]=cfg.sheet;sz*=.7;sa=.55+.45*Math.pow(Math.max(0,Math.sin(t/3.6*Math.PI*2)),3);gl.uniform2f(u.hand,sx,sy)}
  gl.uniform2f(u.sun,sx,sy);gl.uniform4f(u.light,0,0,sz,sa);
  gl.drawArrays(gl.POINTS,0,n+2)}
 // y is normalized to height of a 16:9 frame: rescale positions at upload instead
 for(let i=0;i<n;i++)Q[i*2+1]*=9/16;gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferData(gl.ARRAY_BUFFER,Q,gl.STATIC_DRAW);
 const fixY=v=>v*9/16;cfg.handA&&(cfg.handA=[cfg.handA[0],fixY(cfg.handA[1])],cfg.handH=[cfg.handH[0],fixY(cfg.handH[1])]);cfg.sheet&&(cfg.sheet=[cfg.sheet[0],fixY(cfg.sheet[1])]);
 c.closest('.band').classList.add('live');
 const f={draw,it};window.__canaryR.push(f);
 if(!REC){const loop=t=>{if(it.vis)draw(t);requestAnimationFrame(loop)};requestAnimationFrame(loop)}else draw(0);
}
if(RM)return; // still JPG stays for reduced motion
document.querySelectorAll('canvas[data-pts]').forEach(c=>{try{init(c)}catch(e){console.warn(e)}});
})();
