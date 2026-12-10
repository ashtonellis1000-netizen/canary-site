/* Canary — liquid glass refraction (Variation B preview only).
   Builds an SVG "lens" filter for each glass element so the background bends
   near its edges. Only Chromium (Chrome, Edge, Brave, Opera) can apply SVG
   filters to backdrop-filter, so other browsers keep the plain frosted glass. */
(function(){
  var ua=navigator.userAgent;
  var chromium=!!window.chrome&&/Chrome|Chromium|Edg\//.test(ua)&&!/Firefox|FxiOS|CriOS/.test(ua);
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!chromium||reduce)return;

  var NS='http://www.w3.org/2000/svg';
  var svg=document.createElementNS(NS,'svg');
  svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');
  svg.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  var defs=document.createElementNS(NS,'defs');svg.appendChild(defs);document.body.appendChild(svg);

  // Displacement map for a rounded rectangle: neutral grey in the middle,
  // pushing samples inward near the edge so the edge acts like a lens.
  function makeMap(w,h,r,band){
    var c=document.createElement('canvas');c.width=w;c.height=h;
    var x=c.getContext('2d'),img=x.createImageData(w,h),d=img.data;
    var hx=w/2,hy=h/2;r=Math.min(r,hx,hy);
    function sdf(px,py){ // signed distance to rounded-rect edge (negative inside)
      var qx=Math.abs(px-hx)-(hx-r),qy=Math.abs(py-hy)-(hy-r);
      var ox=Math.max(qx,0),oy=Math.max(qy,0);
      return Math.sqrt(ox*ox+oy*oy)+Math.min(Math.max(qx,qy),0)-r;
    }
    for(var y=0;y<h;y++)for(var i=0;i<w;i++){
      var px=i+.5,py=y+.5,s=-sdf(px,py),k=(y*w+i)*4,dx=0,dy=0;
      if(s<band&&s>-1){
        var gx=sdf(px+1,py)-sdf(px-1,py),gy=sdf(px,py+1)-sdf(px,py-1),gl=Math.hypot(gx,gy)||1;
        var t=1-Math.max(s,0)/band,m=t*t*t; // strongest right at the edge
        dx=-gx/gl*m;dy=-gy/gl*m;            // sample from further inside
      }
      d[k]=128+dx*127;d[k+1]=128+dy*127;d[k+2]=128;d[k+3]=255;
    }
    x.putImageData(img,0,0);return c.toDataURL();
  }

  var n=0;
  function attach(el,opt){
    var id='lg-'+(n++),f=document.createElementNS(NS,'filter');
    f.setAttribute('id',id);f.setAttribute('color-interpolation-filters','sRGB');
    f.setAttribute('filterUnits','userSpaceOnUse');f.setAttribute('primitiveUnits','userSpaceOnUse');
    defs.appendChild(f);
    function build(){
      var w=Math.round(el.offsetWidth),h=Math.round(el.offsetHeight);
      if(!w||!h)return;
      var r=parseFloat(getComputedStyle(el).borderTopLeftRadius)||h/2;
      var band=Math.min(opt.band,h/2);
      ['x','y'].forEach(function(a){f.setAttribute(a,'0')});
      f.setAttribute('width',w);f.setAttribute('height',h);
      f.innerHTML=
        '<feImage href="'+makeMap(w,h,r,band)+'" x="0" y="0" width="'+w+'" height="'+h+'" result="map" preserveAspectRatio="none"/>'+
        '<feGaussianBlur in="SourceGraphic" stdDeviation="'+opt.blur+'" result="soft"/>'+
        '<feDisplacementMap in="soft" in2="map" scale="'+opt.scale+'" xChannelSelector="R" yChannelSelector="G" result="bent"/>'+
        '<feColorMatrix in="bent" type="saturate" values="1.6"/>';
      el.style.setProperty('--lg-filter','url(#'+id+')');
    }
    build();
    if(window.ResizeObserver)new ResizeObserver(build).observe(el);
  }

  function run(){
    var head=document.querySelector('.head');
    if(head)attach(head,{band:22,scale:46,blur:5});
    document.querySelectorAll('.btn,.facts .label').forEach(function(el){attach(el,{band:14,scale:30,blur:3})});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
