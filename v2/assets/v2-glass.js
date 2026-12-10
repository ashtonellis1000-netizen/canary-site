/* Canary v2 — Liquid Glass lens for the header pill.
   Method: convex-squircle bezel, Snell refraction (n=1.5), displacement encoded in
   R/G (128 = no shift), applied through backdrop-filter:url(). Only Chromium can
   render SVG filters in backdrop-filter, so everyone else keeps the frosted tier. */
(function(){
  var head=document.querySelector('.head');if(!head)return;

  // scroll-edge fade under the floating bar
  var edge=document.createElement('div');edge.className='v2-edge';edge.setAttribute('aria-hidden','true');
  document.body.appendChild(edge);
  function onScroll(){edge.classList.toggle('on',scrollY>40)}
  addEventListener('scroll',onScroll,{passive:true});onScroll();

  // feature gate: CSS.supports() reports true for url() even where nothing renders
  var brands=(navigator.userAgentData&&navigator.userAgentData.brands)||[];
  var chromium=brands.some(function(b){return /Chromium/.test(b.brand)});
  function mq(q){return matchMedia(q).matches}
  if(!chromium||mq('(prefers-reduced-transparency: reduce)')||mq('(prefers-contrast: more)'))return;
  var reduceMotion=mq('(prefers-reduced-motion: reduce)');

  var N=1.5;               // refractive index of the glass
  var THICK=40;            // glass thickness (px)
  function profile(x){return Math.pow(1-Math.pow(1-x,4),.25)} // convex squircle

  // Ray-trace one radius of the bezel: displacement (px) at each depth into it.
  function bezelTable(bezel){
    var n=128,out=new Float32Array(n),max=0,d=.001;
    for(var i=0;i<n;i++){
      var x=i/(n-1);                                  // 0 = outer edge, 1 = flat
      var slope=(profile(Math.min(1,x+d))-profile(Math.max(0,x-d)))/(2*d)*(THICK/bezel);
      var th1=Math.atan(slope);                       // incidence vs surface normal
      var th2=Math.asin(Math.sin(th1)/N);             // Snell
      var h=profile(x)*THICK;                         // glass height here
      var disp=h*Math.tan(th1-th2);                   // lateral shift on the floor
      out[i]=disp;if(disp>max)max=disp;
    }
    return {t:out,max:max||1};
  }

  function buildMap(w,h,r,bezel){
    var tab=bezelTable(bezel),c=document.createElement('canvas');c.width=w;c.height=h;
    var x=c.getContext('2d'),img=x.createImageData(w,h),d=img.data,hx=w/2,hy=h/2;r=Math.min(r,hx,hy);
    for(var py=0;py<h;py++)for(var px=0;px<w;px++){
      var cx=px+.5-hx,cy=py+.5-hy,ax=Math.abs(cx),ay=Math.abs(cy);
      var qx=ax-(hx-r),qy=ay-(hy-r),nx=0,ny=0,dist;
      if(qx>0&&qy>0){var L=Math.hypot(qx,qy)||1;dist=r-L;nx=qx/L*Math.sign(cx);ny=qy/L*Math.sign(cy)}
      else if(qx>qy){dist=r-qx;nx=Math.sign(cx)}
      else{dist=r-qy;ny=Math.sign(cy)}
      var k=(py*w+px)*4,vx=0,vy=0;
      if(dist>=0&&dist<bezel){
        var m=tab.t[Math.round(dist/bezel*127)]/tab.max;
        vx=-nx*m;vy=-ny*m;                            // inward: converges rays, like a lens
      }
      d[k]=128+vx*127;d[k+1]=128+vy*127;d[k+2]=128;d[k+3]=255;
    }
    x.putImageData(img,0,0);return {url:c.toDataURL(),max:tab.max};
  }

  var NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');
  svg.setAttribute('aria-hidden','true');svg.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  document.body.appendChild(svg);

  var gen=0,current=null,materialized=false;
  function build(){
    var w=Math.round(head.offsetWidth),h=Math.round(head.offsetHeight);if(!w||!h)return;
    var bezel=Math.round(Math.min(20,h*.36));
    var map=buildMap(w,h,h/2,bezel),id='v2lens'+(gen++);   // fresh id each rebuild
    svg.innerHTML='<filter id="'+id+'" x="0" y="0" width="'+w+'" height="'+h+'" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">'+
      '<feImage href="'+map.url+'" x="0" y="0" width="'+w+'" height="'+h+'" preserveAspectRatio="none" result="map"/>'+
      '<feDisplacementMap in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
    current={el:svg.querySelector('feDisplacementMap'),max:map.max};
    head.style.setProperty('--lens','url(#'+id+')');head.classList.add('is-refracting');
    if(materialized||reduceMotion){current.el.setAttribute('scale',map.max.toFixed(1));materialized=true}
    else materialize();
  }
  // Apple: glass materializes by ramping its lensing, not by fading opacity
  function materialize(){
    var t0=performance.now();
    (function step(t){
      var p=Math.min(1,(t-t0)/420),e=1-Math.pow(1-p,3);
      current.el.setAttribute('scale',(current.max*e).toFixed(1));
      if(p<1)requestAnimationFrame(step);else materialized=true;
    })(t0);
  }
  var rt;
  if(window.ResizeObserver)new ResizeObserver(function(){clearTimeout(rt);rt=setTimeout(build,120)}).observe(head);
  build();
})();
