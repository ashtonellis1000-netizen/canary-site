/* Canary v2 — live particle images.
   Every still in assets/img/c/ is re-drawn as real particles in WebGL, sampled from the
   image itself at load time: bright pixels become points, the yellow "sun" becomes glowing
   points. They assemble when scrolled into view, breathe, twinkle, part around the cursor
   or finger, and the sun pulses. Crisp at any screen density. The original JPG stays in the
   page as the fallback (no WebGL, reduced motion, or script errors). */
(function(){
if(matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]still=1/.test(location.search))return;
var mobile=matchMedia('(max-width: 700px)').matches;

var VS=[
'attribute vec2 a_p;attribute vec3 a_d;',          // d: lum(0-1), seed, type (0 ink, 1 sun)
'uniform vec2 u_res;uniform vec3 u_fit;uniform vec2 u_img;uniform float u_t,u_in,u_dpr,u_sz;uniform vec3 u_m;',
'varying float v_a;varying float v_k;',
'float h(float n){return fract(sin(n)*43758.5453);}',
'void main(){',
' float lum=a_d.x,sd=a_d.y;v_k=a_d.z;',
' vec2 p=a_p;',
' p.y+=sin(p.x*17.+u_t*.55+sd*6.)*.0022;',         // slow breathing swell
' p.x+=sin(p.y*13.-u_t*.4+sd*4.)*.0012;',
' vec2 s=u_fit.yz+p*u_img*u_fit.x;',               // image px -> css px (object-fit: cover)
' float fr=mod(floor(u_t*25.),12.);',              // same 12-frame boil as the bands
' s+=vec2(h(sd*91.7+fr)-.5,h(sd*37.3+fr*1.7)-.5)*.9;',
' float q=clamp(u_in*1.7-sd*.7,0.,1.);q=q*q*(3.-2.*q);', // assemble on first view
' float an=sd*6.2832*7.;vec2 off=vec2(cos(an),sin(an))*(60.+h(sd*5.3)*220.);',
' s+=off*(1.-q);',
' vec2 d=s-u_m.xy;float L=length(d)+.001;float r=mobile_r;',
' float f=(1.-smoothstep(0.,r,L));s+=d/L*f*f*34.*u_m.z;', // part around the cursor
' float a=(.3+lum*1.05)*(.7+.3*sin(u_t*1.7+sd*41.));',
' if(v_k>.5)a=(.75+.25*sin(u_t*1.6))*(.6+lum*.6);',
' a*=q;',
' gl_PointSize=(.75+lum*1.35)*u_sz*u_dpr*(v_k>.5?1.25:1.);',
' vec2 c=s/u_res*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);v_a=clamp(a,0.,1.);',
'}'].join('\n').replace('mobile_r',mobile?'80.':'120.');
var FS=['precision mediump float;varying float v_a;varying float v_k;',
'void main(){float d=length(gl_PointCoord-.5);float e=1.-smoothstep(.28,.5,d);',
' vec3 col=v_k>.5?vec3(.929,.839,.231):vec3(.929,.929,.91);gl_FragColor=vec4(col*e*v_a,e*v_a);}'].join('\n');
// soft sun glow drawn as one big point
var GVS='attribute vec2 a_p;uniform vec2 u_res;uniform float u_s;void main(){vec2 c=a_p/u_res*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);gl_PointSize=u_s;}';
var GFS='precision mediump float;uniform float u_a;void main(){float d=length(gl_PointCoord-.5);float e=exp(-d*d*22.);gl_FragColor=vec4(vec3(.929,.839,.231)*e*u_a,e*u_a);}';

function sh(gl,t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o}
function prog(gl,v,f){var p=gl.createProgram();gl.attachShader(p,sh(gl,gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl,gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw 'link';return p}

// sample the picture into points
function sample(img,N){
  var iw=img.naturalWidth,ih=img.naturalHeight,cv=document.createElement('canvas');cv.width=iw;cv.height=ih;
  var x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);var d=x.getImageData(0,0,iw,ih).data;
  var T=16,E=0,i,n=iw*ih;
  for(i=0;i<n;i++){var o=i*4,l=(.3*d[o]+.59*d[o+1]+.11*d[o+2]);if(l>T)E+=Math.pow(l/255,.85)}
  var k=Math.min(1,N/(E||1)),P=[],D=[],sx=0,sy=0,sc=0,seed=1;
  function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
  for(i=0;i<n;i++){
    var o=i*4,r=d[o],g=d[o+1],b=d[o+2],l=(.3*r+.59*g+.11*b);if(l<=T)continue;
    var pr=Math.pow(l/255,.85)*k;if(rnd()>pr)continue;
    var px=(i%iw+rnd())/iw,py=((i/iw|0)+rnd())/ih,sun=(r>140&&g>110&&b<130&&r-b>70)?1:0;
    if(sun){sx+=px;sy+=py;sc++}
    P.push(px,py);D.push(Math.min(1,l/235),rnd(),sun);
  }
  return {P:new Float32Array(P),D:new Float32Array(D),n:P.length/2,iw:iw,ih:ih,sun:sc>6?[sx/sc,sy/sc,sc]:null};
}

function parsePos(img){var v=getComputedStyle(img).objectPosition.split(' ');function f(s,def){if(!s)return def;if(s.indexOf('%')>0)return parseFloat(s)/100;if(s==='left'||s==='top')return 0;if(s==='right'||s==='bottom')return 1;return .5}return [f(v[0],.5),f(v[1],.5)]}

function live(img){
  var hero=img.classList.contains('pimg');
  var c=document.createElement('canvas');c.setAttribute('aria-hidden','true');
  if(hero){c.className=img.className+' lv-cv';}
  else{
    c.className='lv-cv lv-abs';var par=img.parentElement;
    if(getComputedStyle(par).position==='static')par.style.position='relative';
  }
  img.insertAdjacentElement('afterend',c);
  var gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
  if(!gl){c.remove();return}
  var pr,gp;try{pr=prog(gl,VS,FS);gp=prog(gl,GVS,GFS)}catch(e){console.warn('live-pts',e);c.remove();return}

  var box0=img.getBoundingClientRect(),area=box0.width*box0.height;
  var N=Math.round(Math.max(2500,Math.min(mobile?18000:60000,area*(hero?.05:.09))));
  var S=sample(img,N);if(S.n<50){c.remove();return}

  var bp=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferData(gl.ARRAY_BUFFER,S.P,gl.STATIC_DRAW);
  var bd=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bd);gl.bufferData(gl.ARRAY_BUFFER,S.D,gl.STATIC_DRAW);
  var gb=gl.createBuffer();
  var lp=gl.getAttribLocation(pr,'a_p'),ld=gl.getAttribLocation(pr,'a_d'),glp=gl.getAttribLocation(gp,'a_p');
  function U(p,k){return gl.getUniformLocation(p,k)}
  var u={res:U(pr,'u_res'),fit:U(pr,'u_fit'),img:U(pr,'u_img'),t:U(pr,'u_t'),inn:U(pr,'u_in'),dpr:U(pr,'u_dpr'),sz:U(pr,'u_sz'),m:U(pr,'u_m')};
  var g={res:U(gp,'u_res'),s:U(gp,'u_s'),a:U(gp,'u_a')};
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);

  var vis=false,t0=null,mx=-1e4,my=-1e4,tx=-1e4,ty=-1e4,ms=0,mt=0;
  new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis&&t0===null)t0=performance.now()},{rootMargin:'60px'}).observe(c);
  addEventListener('pointermove',function(e){var r=c.getBoundingClientRect();tx=e.clientX-r.left;ty=e.clientY-r.top;mt=(tx>-40&&ty>-40&&tx<r.width+40&&ty<r.height+40)?1:0},{passive:true});
  document.addEventListener('pointerleave',function(){mt=0});

  var ready=false;
  function frame(now){
    requestAnimationFrame(frame);if(!vis)return;
    var W,H,r;
    if(hero){r=c.getBoundingClientRect();W=c.offsetWidth;H=c.offsetHeight}
    else{
      W=img.clientWidth;H=img.clientHeight;
      c.style.left=(img.offsetLeft+img.clientLeft)+'px';c.style.top=(img.offsetTop+img.clientTop)+'px';
      c.style.width=W+'px';c.style.height=H+'px';
    }
    if(!W||!H)return;
    var dpr=Math.min(devicePixelRatio||1,mobile?1.75:2),PW=Math.round(W*dpr),PH=Math.round(H*dpr);
    if(c.width!==PW||c.height!==PH){c.width=PW;c.height=PH}
    if(!ready){ready=true;img.classList.add('lv-on')}
    gl.viewport(0,0,PW,PH);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    var pos=parsePos(img),sc=Math.max(W/S.iw,H/S.ih),ox=(W-S.iw*sc)*pos[0],oy=(H-S.ih*sc)*pos[1];
    var t=now/1000,inn=Math.min(1,(now-t0)/1600);
    mx+=(tx-mx)*.18;my+=(ty-my)*.18;ms+=(mt-ms)*.08;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,bd);gl.enableVertexAttribArray(ld);gl.vertexAttribPointer(ld,3,gl.FLOAT,false,0,0);
    gl.uniform2f(u.res,W,H);gl.uniform3f(u.fit,sc,ox,oy);gl.uniform2f(u.img,S.iw,S.ih);
    gl.uniform1f(u.t,t);gl.uniform1f(u.inn,inn);gl.uniform1f(u.dpr,dpr);gl.uniform1f(u.sz,Math.max(1,sc*.95));
    gl.uniform3f(u.m,mx,my,ms);
    gl.drawArrays(gl.POINTS,0,S.n);
    gl.disableVertexAttribArray(ld);
    if(S.sun){ // soft pulsing glow around the sun
      gl.useProgram(gp);gl.bindBuffer(gl.ARRAY_BUFFER,gb);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([ox+S.sun[0]*S.iw*sc,oy+S.sun[1]*S.ih*sc]),gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(glp);gl.vertexAttribPointer(glp,2,gl.FLOAT,false,0,0);
      gl.uniform2f(g.res,W,H);gl.uniform1f(g.s,Math.min(160,Math.max(40,Math.sqrt(S.sun[2])*sc*6))*dpr*(1+.12*Math.sin(t*1.6)));
      gl.uniform1f(g.a,.32*inn);gl.drawArrays(gl.POINTS,0,1);
    }
  }
  requestAnimationFrame(frame);
}

function go(img){
  function run(){try{live(img)}catch(e){console.warn('live-pts',e)}}
  if(img.complete&&img.naturalWidth)run();else img.addEventListener('load',run,{once:true});
}
// start each one only when it gets close to the screen (keeps WebGL contexts and memory low)
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){io.unobserve(e.target);if(e.target.loading==='lazy')e.target.loading='eager';go(e.target)}})},{rootMargin:'400px'});
document.querySelectorAll('img[src*="assets/img/c/"]').forEach(function(i){io.observe(i)});
})();
