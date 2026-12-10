(()=>{
 const intro=document.getElementById('brand-intro');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const raw=new Image();raw.src='assets/sabra-logo.webp';
 const art=document.createElement('canvas'), ctx=art.getContext('2d',{willReadFrequently:true});
 let ready=false;
 function prepare(){
  if(ready||!raw.naturalWidth)return;
  // Extract the gold artwork from the exact supplied logo at render time.
  const x=.115,y=.142,cw=.79,ch=.713;art.width=630;art.height=568;
  ctx.drawImage(raw,x*raw.naturalWidth,y*raw.naturalHeight,cw*raw.naturalWidth,ch*raw.naturalHeight,0,0,art.width,art.height);
  const pixels=ctx.getImageData(0,0,art.width,art.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){const red=d[i],green=d[i+1],blue=d[i+2];const a=Math.max(0,Math.min(1,(red-80)/110))*Math.max(0,Math.min(1,(red-blue-30)/80));d[i+3]=Math.round(a*255);if(a>0&&a<.95){d[i]=238;d[i+1]=200;d[i+2]=118;}}
  ctx.putImageData(pixels,0,0);ready=true;
  const mark=document.getElementById('brand-reveal-logo');if(mark)mark.src=art.toDataURL('image/png');
  paintAll();
 }
 function decal(c,x,y,w,h,opacity=1){
  if(!ready||w<3||h<3||opacity<=0)return;
  c.save();c.globalAlpha*=opacity;c.drawImage(art,x-w/2,y-h/2,w,h);c.restore();
 }
 window.sabraBrand={decal,get ready(){return ready}};
 // Cup gold print remains attached to its photographed surface during image crossfades.
 const placements={
  'brew-01': [.72,.667,.145,.115], 'brew-02':[.72,.670,.145,.115],
  'brew-03':[.72,.675,.145,.115], 'brew-04':[.72,.675,.145,.115],
  'brew-05':[.72,.675,.145,.115], 'brew-06':[.72,.665,.145,.115],
  'why-03':[.70,.901,.064,.16], 'why-06':[.50,.692,.058,.155]
 };
 const groups=[];
 function setup(selector,frameSelector){
  const parent=document.querySelector(selector);if(!parent)return;
  const frames=[...parent.querySelectorAll(frameSelector)];const overlay=document.createElement('canvas');
  overlay.className='cup-brand-canvas';overlay.setAttribute('aria-hidden','true');parent.append(overlay);
  groups.push({parent,frames,overlay,ctx:overlay.getContext('2d')});
  new ResizeObserver(paintAll).observe(parent);
  const observer=new MutationObserver(queue);frames.forEach(img=>{observer.observe(img,{attributes:true,attributeFilter:['style']});img.addEventListener('load',queue)});
 }
 let scheduled=false;
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;paintAll()});}}
 function paintAll(){
  if(!ready)return;
  groups.forEach(({parent,frames,overlay,ctx})=>{
   const box=parent.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(!box.width||!box.height)return;
   const w=Math.round(box.width*d),h=Math.round(box.height*d);
   if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h;}
   ctx.clearRect(0,0,w,h);ctx.save();ctx.scale(d,d);
   const opacity=frames.map(im=>Number(im.style.opacity||0));
   frames.forEach((im,i)=>{
    const key=im.src.split('/').pop().split('.')[0],p=placements[key];
    if(!p||!im.naturalWidth||opacity[i]<=0)return;
    const rect=im.getBoundingClientRect(),style=getComputedStyle(im),pos=style.objectPosition.split(' ');
    const s=Math.max(rect.width/im.naturalWidth,rect.height/im.naturalHeight);
    const iw=im.naturalWidth*s,ih=im.naturalHeight*s;
    const fx=Number.isFinite(parseFloat(pos[0]))?parseFloat(pos[0])/100:.5,fy=Number.isFinite(parseFloat(pos[1]))?parseFloat(pos[1])/100:.5;
    const ox=rect.left-box.left+(rect.width-iw)*fx,oy=rect.top-box.top+(rect.height-ih)*fy;
    let alpha=opacity[i];for(let j=i+1;j<opacity.length;j++)alpha*=1-opacity[j];
    decal(ctx,ox+iw*p[0],oy+ih*p[1],iw*p[2],ih*p[3],alpha*.94);
   });
   ctx.restore();
  });
 }
 setup('.brew-photo-stack','.brew-frame');setup('.why-images','.why-image');raw.onload=prepare;if(raw.complete)prepare();queue();
 if(intro){
   if(location.hash||reduce){intro.remove();return;}
   // A genuine load-state reveal with a hard timeout, not a blocking screen.
   const started=performance.now();
   let finishing=false;function finish(){if(finishing)return;finishing=true;const delay=Math.max(0,1450-(performance.now()-started));setTimeout(()=>{intro.classList.add('brand-intro-out');setTimeout(()=>intro.remove(),480)},delay);}
   if(document.readyState==='complete')finish();else addEventListener('load',finish,{once:true});
   setTimeout(finish,2200);
 }
})();
