(()=>{"use strict";
const c=document.getElementById('scene'),ctx=c.getContext('2d',{alpha:false}),journey=document.getElementById('journey'),copy=document.getElementById('copy'),heading=document.getElementById('heading'),sub=document.getElementById('sub'),eyebrow=document.getElementById('eyebrow'),leaf=document.getElementById('leaf'),dots=[...document.querySelectorAll('.rail i')],chapter=document.getElementById('chapter'),hint=document.getElementById('hint'),pause=document.getElementById('pause');
const world=new Image();world.src='assets/opening.webp';
const harvest=new Image();harvest.src='assets/tea-harvest-detail.webp';
const patch={x:1722,y:375,w:450,h:260};
const actionPatch={x:1722+850*450/1650,y:375+385*260/953,w:600*450/1650,h:350*260/953};
const imageAsset=(name,format='webp')=>{const img=new Image();img.src='assets/'+name+'.'+format;return img;};
const waterfall=imageAsset('waterfall-current');
const ridgeCloud=imageAsset('ridge-cloud');
const ridge={x:606,y:156,w:305,h:112};
const valleyMist=imageAsset('valley-mist');
// The flow atlas is registered to this crop of the 2172 × 724 opening panorama.
const waterChannel={x:940,y:276,w:80,h:110};
const forestBounds={x:770,y:224,w:896,h:468};
let forestDetail,forestLoadedAt;
const reservoir=imageAsset('samanala-wewa');
const reservoirBounds={x:1370,y:290,w:306,h:153};
const subRect=(x,y,w,h)=>({x:actionPatch.x+x*actionPatch.w/600,y:actionPatch.y+y*actionPatch.h/350,w:w*actionPatch.w/600,h:h*actionPatch.h/350});
const baskets=subRect(182,78,204,204),basketDetail=imageAsset('basket-detail'),teaShoot=imageAsset('tea-shoot');
const fieldWorkers=[
 {name:'left',x:900,y:415,w:140,h:135,grid:8,period:5.7,offset:.38},
 {name:'right',x:1300,y:393,w:150,h:135,grid:5,period:3.4,offset:.24},
 {name:'front',x:1151,y:551,w:150,h:122,grid:5,period:2.9,offset:0}
];
// Composite motion in the plantation photograph's own pixels before projecting the hillside.
const fieldPlate=document.createElement('canvas');
const fieldCtx=fieldPlate.getContext('2d');
let fieldReady=false;
function plantationFrame(visibility){
 if(!visibility||!harvest.complete||!harvest.naturalWidth)return harvest;
 if(!fieldReady){
  fieldPlate.width=harvest.naturalWidth;fieldPlate.height=harvest.naturalHeight;
  fieldCtx.drawImage(harvest,0,0);
  fieldReady=true;
 }
 for(const worker of fieldWorkers){
  worker.img??=imageAsset('field-worker-'+worker.name);
  if(!worker.img.complete||!worker.img.naturalWidth)continue;
  const {x,y,w,h,grid,img}=worker;
  const frame=Math.floor(((time/worker.period+worker.offset)%1)*grid*grid);
  // The left picker dissolves into the original pose; the other sheets already include the hedge.
  const opacity=worker.name==='left'?Math.round(visibility*255)/255:1;
  if(worker.frame===frame&&worker.opacity===opacity)continue;
  worker.frame=frame;worker.opacity=opacity;
  fieldCtx.drawImage(harvest,x,y,w,h,x,y,w,h);
  const tw=img.naturalWidth/grid,th=img.naturalHeight/grid;
  fieldCtx.globalAlpha=opacity;
  fieldCtx.drawImage(img,frame%grid*tw,Math.floor(frame/grid)*th,tw,th,x,y,w,h);
  fieldCtx.globalAlpha=1;
 }
 return fieldPlate;
}
// Trunk bases and canopy widths measured on the 990px plantation reference.
const fieldTrees=[
 [326,294,210,164],[398,147,52,34],[431,141,60,34],[487,127,65,46],
 [528,119,68,40],[574,116,77,46],[623,105,71,38],[661,100,79,38],
 [711,88,74,37],[729,154,77,45],[774,139,99,45],[816,117,87,37],
 [843,105,107,38],[909,267,129,93],[912,87,100,47],[950,73,84,38]
].map(([x,y,height,width])=>({
  x:patch.x+x*patch.w/990,root:patch.y+y*patch.h/572,
  height:height*patch.h/572,width:width*patch.w/990,phase:x*.018
}));
const harvestEnd=1+7/7.5,end=1+18.5/7.5;
const cupLandscape=imageAsset('cup-landscape'),cupPortrait=imageAsset('cup-portrait'),brownShoot=imageAsset('tea-shoot-brown');
const waterLandscape=imageAsset('cup-water-landscape'),waterPortrait=imageAsset('cup-water-portrait');
const wideLandscape=imageAsset('cup-water-wide-landscape'),widePortrait=imageAsset('cup-water-wide-portrait');
const brewCanvas=document.createElement('canvas'),brewCtx=brewCanvas.getContext('2d');
const actions=Array.from({length:4},(_,j)=>{const img=new Image();img.src='assets/tea-action-'+j+'.webp';return img;});
const fog=document.createElement('canvas');fog.width=512;fog.height=256;let fc=fog.getContext('2d');let seed=129;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}for(let i=0;i<120;i++){let x=rand()*512,y=70+rand()*120,r=25+rand()*75;let g=fc.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(222,237,230,.15)');g.addColorStop(1,'rgba(222,237,230,0)');fc.fillStyle=g;fc.fillRect(x-r,y-r,r*2,r*2)}
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=(a,b,x)=>{let u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
// The photographed ridge cloud moves out of the valley toward the viewer.
// Overlap the end of one pass with the start of the next while both are faint.
function ridgePass(phase){
 const scale=.94+.14*phase;
 return {rect:{x:ridge.x+ridge.w*(1-scale)*.5+35*(phase-.5),
               y:ridge.y+ridge.h*(1-scale)*.3-9*phase,w:ridge.w*scale,h:ridge.h*scale},
         opacity:.42*Math.sin(Math.PI*phase)**2};
}
function newMistBank(now,initialProgress=0){
 const duration=82+42*Math.random();
 return {born:now-duration*initialProgress,duration,tile:Math.floor(Math.random()*4),
  width:.66+.43*Math.random(),height:.16+.14*Math.random(),level:.31+.30*Math.random(),
  lift:.025+.06*Math.random(),strength:.29+.17*Math.random()};
}
const banks=[.23,.51,.82].map(age=>newMistBank(0,age));
const lakeBanks=[
 {tile:0,x:.25,y:.32,width:1.02,height:.24,drift:.18,rate:.13,phase:.4,strength:.82},
 {tile:2,x:.56,y:.42,width:1.26,height:.30,drift:-.24,rate:.11,phase:.4,strength:.89},
 {tile:3,x:.78,y:.54,width:1.08,height:.21,drift:.16,rate:.15,phase:2.8,strength:.77},
 {tile:1,x:.43,y:.49,width:.59,height:.13,drift:-.19,rate:.14,phase:1.3,strength:.54}
];
// Heights just above the treetops in opening.webp, sampled every 24 panorama pixels.
const skyEdge=[197,191,190,190,195,206,212,215,214,220,222,221,221,222,221,221,225,229,235,240,236,229,224,213,199,198,195,190,187,187,183,177,174,171,162,153,153,168,182,194,203,213,218,220,216,216,222,228,241,261,274,282,286,292,294,298,300,303,304,310,315,318,319,322,323,327,333,338,341,338,333,330,330,328,329,327,327,327,325,322,319,318,312,312,307,305,303,297,297,298,300];
const skyBounds={x:0,y:0,w:2172,h:342};
let skyWind;
function prepareSkyWind(){
 const {w:width,h:height}=skyBounds;
 const canvas=(width,height)=>{const el=document.createElement('canvas');el.width=width;el.height=height;return el;};
 const atlas=canvas(width*2,height),atlasCtx=atlas.getContext('2d');
 const mask=canvas(width,height),maskCtx=mask.getContext('2d');
 const plate=canvas(width,height);
 atlasCtx.drawImage(world,0,0,width,height,0,0,width,height);
 const sky=atlasCtx.getImageData(0,0,width,height);
 for(let x=0;x<width;x++){
  const sample=x/24,index=Math.floor(sample),next=skyEdge[Math.min(index+1,skyEdge.length-1)];
  const edge=Math.floor(skyEdge[index]+(next-skyEdge[index])*(sample-index));
  // Extend the cloud edge a short distance behind the ridge and fade into distant haze.
  for(let y=edge;y<height;y++){
   const depth=y-edge,sourceY=edge-1-Math.round(38*(1-Math.exp(-depth/38)));
   const a=(sourceY*width+x)*4,b=(y*width+x)*4;
   sky.data[b]=sky.data[a];sky.data[b+1]=sky.data[a+1];sky.data[b+2]=sky.data[a+2];
   sky.data[b+3]=Math.round(255*(1-smooth(0,32,depth)));
  }
 }
 atlasCtx.putImageData(sky,0,0);
 atlasCtx.translate(width*2,0);atlasCtx.scale(-1,1);
 atlasCtx.drawImage(atlas,0,0,width,height,0,0,width,height);
 // Let distant cloud contrast fall off gradually above the fixed ridge.
 maskCtx.filter='blur(10px)';maskCtx.beginPath();maskCtx.moveTo(-48,-48);
 maskCtx.lineTo(-48,skyEdge[0]-28);
 skyEdge.forEach((edge,i)=>maskCtx.lineTo(i*24,edge-28));
 maskCtx.lineTo(width+48,skyEdge[skyEdge.length-1]-28);maskCtx.lineTo(width+48,-48);
 maskCtx.closePath();maskCtx.fill();
 const ctx=plate.getContext('2d');
 return {plate,ctx,clouds:ctx.createPattern(atlas,'repeat-x'),mask,frame:-1};
}
function movingSky(now){
 skyWind??=prepareSkyWind();
 const s=skyWind,frame=Math.floor(now*24);
 if(frame===s.frame)return s.plate;
 s.frame=frame;
 const {w:width,h:height}=skyBounds;
 const seconds=frame/24,offset=(seconds*2.4)%(2*width);
 // Gentle wind shear changes the shape and pace of the upper wisps.
 const shear=.025*Math.sin(seconds/18);
 s.ctx.clearRect(0,0,width,height);
 s.clouds.setTransform(new DOMMatrix([1,0,shear,1,offset-height*.5*shear,0]));
 s.ctx.fillStyle=s.clouds;s.ctx.fillRect(0,0,width,height);
 s.ctx.globalCompositeOperation='destination-in';s.ctx.drawImage(s.mask,0,0);
 s.ctx.globalCompositeOperation='source-over';
 return s.plate;
}
function drawValleyMist(now,progress,density,visibility){
 if(visibility<=0||!valleyMist.naturalWidth)return;
 const tw=valleyMist.naturalWidth/2,th=valleyMist.naturalHeight/2;
 const lakeBlend=smooth(.55,.65,progress)*(1-smooth(.75,.83,progress));
 for(let i=0;lakeBlend<1&&i<banks.length;i++){
  if(now>=banks[i].born+banks[i].duration)banks[i]=newMistBank(now);
  const bank=banks[i],age=(now-bank.born)/bank.duration;
  const width=w*bank.width,height=h*bank.height;
  const x=w-age*(w+width),y=h*(bank.level-bank.lift*age-.10*progress);
  ctx.globalAlpha=visibility*(1-lakeBlend)*(1+density*.88)*bank.strength*smooth(0,.12,age)*(1-smooth(.86,1,age));
  ctx.drawImage(valleyMist,(bank.tile%2)*tw,Math.floor(bank.tile/2)*th,tw,th,x,y-height/2,width,height);
 }
 if(lakeBlend>0){
  const passage=clamp((progress-.60)/.19);
  for(const bank of lakeBanks){
   const wind=now*bank.rate+bank.phase;
   const width=w*bank.width*(1+.12*Math.sin(wind*.74));
   const height=h*bank.height*(1+.18*Math.cos(wind*.82));
   // Wind advects and stretches the wisps. Scroll only changes their density.
   const x=w*(bank.x+bank.drift*Math.sin(wind))-width/2;
   const y=h*(bank.y+.018*Math.sin(wind*1.19))-height/2;
   const density=.5+.5*Math.sin(passage*7+wind*.9);
   ctx.globalAlpha=visibility*lakeBlend*bank.strength*(.68+.32*density);
   ctx.drawImage(valleyMist,bank.tile%2*tw,Math.floor(bank.tile/2)*th,tw,th,x,y,width,height);
  }
 }
 ctx.globalAlpha=1;
}
let w=0,h=0,p=0,target=0,time=0,last=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,current=-1;
function resize(){
 const maxDensity=c.clientWidth*c.clientHeight<=1200000?2:1.6;
 const d=Math.min(devicePixelRatio,maxDensity);
 w=Math.round(c.clientWidth*d);h=Math.round(c.clientHeight*d);c.width=w;c.height=h;scroll();
}
function scroll(){const max=Math.max(1,journey.offsetHeight-c.clientHeight),original=Math.max(1,max-innerHeight*18.5);target=scrollY<=original?clamp(scrollY/original):1+(end-1)*clamp((scrollY-original)/(max-original||1))}
window.addEventListener('resize',resize);window.addEventListener('scroll',scroll,{passive:true});resize();p=target;
function updatePause(){const msg=window.sabraI18n.t(paused?'Resume environmental motion':'Pause environmental motion');pause.textContent=paused?'▶':'❚❚';pause.setAttribute('aria-label',msg);pause.title=msg;}pause.onclick=()=>{paused=!paused;updatePause();};addEventListener('sabra-language',updatePause);updatePause();
// The entire flight shares one fixed terrain with a high-resolution tea-row detail patch.
function track(points,p){
 let n=0;while(n<points.length-2&&p>points[n+1][0])n++;
 let a=points[n],b=points[n+1],t=clamp((p-a[0])/(b[0]-a[0]));
 // Smooth cubic interpolation with shared tangents between camera waypoints.
 let prev=points[Math.max(0,n-1)],next=points[Math.min(points.length-1,n+2)];
 let m0=(b[1]-prev[1])/(b[0]-prev[0]||1),m1=(next[1]-a[1])/(next[0]-a[0]||1);
 let d=b[0]-a[0];return (2*t*t*t-3*t*t+1)*a[1]+(t*t*t-2*t*t+t)*d*m0+(-2*t*t*t+3*t*t)*b[1]+(t*t*t-t*t)*d*m1;
}
// Each take is a short, silent, motion-interpolated burst. Scroll selects a frame;
// the near branches follow the camera and the valley haze drifts independently.
const harvestTakes = [
 {name:'pluck', stillSequence:'harvest-pluck-sharp', start:1.33, keys:4, eye:[.49,.51], level:[.50,.51]},
 {name:'carry', stillSequence:'harvest-carry-sharp', start:1.52, keys:3, eye:[.54,.52], level:[.51,.55]},
 {name:'release', start:1.68, keys:4, eye:[.53,.55], level:[.59,.80]}
];
const lastHarvestTake=harvestTakes[harvestTakes.length-1];
let nearLeaves;
// The stills provide a lightweight first pass while the motion-compensated frames load.
let pickerSequence,pickerMotion,lastPickProgress,pickPhase=0,pickTime=0,lastPickScroll=0;
const pickPoses=[0,1,1,2,3,4,5,5,6,7,7,8];
const pickBeats=[0,2,4,8,9,11,12,16,19,20,23,24,28,29,30,31,32,33,35,36,40,44,45,46,47];
function pickerView(progress){
 pickerSequence??=imageAsset('harvest-picker-sequence');
 if(!pickerMotion){
  pickerMotion=imageAsset('harvest-picker-native','avif');
  pickerMotion.onerror=()=>{pickerMotion=imageAsset('harvest-picker-smooth');};
 }
 if(progress<1.04||!pickerSequence.naturalWidth)return;
 if(lastPickProgress===undefined){
  pickPhase=clamp((progress-1.04)/.19);lastPickScroll=time;
 }else if(progress!==lastPickProgress){
  pickPhase+=(progress-lastPickProgress)/.19;lastPickScroll=time;
 }else if(time-lastPickScroll>.45){
  pickPhase+=(time-pickTime)/2.4;
 }
 lastPickProgress=progress;pickTime=time;
 const cycle=(pickPhase%1+1)%1;
 if(pickerMotion.naturalWidth){
  if(pickerMotion.src.endsWith('.avif')){
   return {picker:true,image:pickerMotion,grid:4,frame:Math.floor(cycle*16),opacity:1};
  }
  let frame=0;
  while(frame<pickBeats.length-1&&pickBeats[frame+1]<=cycle*48)frame++;
  return {picker:true,image:pickerMotion,grid:5,frame,opacity:1};
 }
 return {picker:true,image:pickerSequence,grid:3,frame:pickPoses[Math.floor(cycle*pickPoses.length)],opacity:1};
}
function paintPicker({image,grid,frame}){
 const iw=image.naturalWidth/grid,ih=image.naturalHeight/grid;
 const scale=Math.max(w/iw,h/ih),vw=w/scale,vh=h/scale;
 const x=clamp(iw*.69-vw/2,0,iw-vw),y=clamp(ih*.73-vh*.80,0,ih-vh);
 ctx.drawImage(image,frame%grid*iw+x,Math.floor(frame/grid)*ih+y,vw,vh,0,0,w,h);
}
function prepareHarvestTake(take){
 if(take.poses)return;
 if(take.stillSequence){
  take.poses=imageAsset(take.stillSequence);
  return;
 }
 take.poses=imageAsset('harvest-'+take.name+'-poses');
 if(!nearLeaves)nearLeaves=imageAsset('harvest-near-leaves');
 const video=document.createElement('video');
 if(!video.canPlayType('video/mp4'))return;
 video.muted=true;video.playsInline=true;video.preload='auto';
 take.video=video;
 const capture=()=>{
  if(video.seeking||video.readyState<2||!video.videoWidth)return;
  if(!take.still){
   take.still=document.createElement('canvas');
   take.still.width=video.videoWidth;take.still.height=video.videoHeight;
  }
  take.still.getContext('2d').drawImage(video,0,0);
 };
 video.addEventListener('loadeddata',capture);
 video.addEventListener('seeked',capture);
 video.addEventListener('error',()=>{take.video=null;take.still=null;});
 video.src='assets/harvest-'+take.name+'.mp4';
}
function harvestView(progress){
 if(progress<1.04||progress>=harvestTakes[0].start)lastPickProgress=undefined;
 if(progress<.78||progress>harvestEnd+.22)return;
 if(progress<harvestTakes[0].start){
  if(progress>1.18)prepareHarvestTake(harvestTakes[0]);
  return pickerView(progress);
 }
 let index=0;
 while(index+1<harvestTakes.length&&progress>=harvestTakes[index+1].start)index++;
 const take=harvestTakes[index],next=harvestTakes[index+1];
 prepareHarvestTake(take);
 if(next&&progress>next.start-.16)prepareHarvestTake(next);
 const opacity=smooth(1.02,1.12,progress)*
   (1-smooth(harvestEnd+.025,harvestEnd+.22,progress));
 if(!opacity)return;
 const travel=clamp((progress-take.start)/((next?.start??harvestEnd)-take.start));
 // The release accelerates into the basket, then the lens settles on the leaf bed.
 const action=take===lastHarvestTake?smooth(.04,.76,travel):travel;
 const frame=Math.round(action*(take.keys-1)*8);
 const video=take.video;
 if(video&&video.readyState>=1&&!video.seeking&&Math.abs(video.currentTime-frame/24)>.012)
  video.currentTime=frame/24;
 const hasPoses=take.poses.complete&&take.poses.naturalWidth>0;
 if(!take.still&&!hasPoses)return;
 return {take,travel,frame,opacity};
}
function paintHarvest(view){
 if(view.picker){paintPicker(view);return;}
 const {take,travel,frame,opacity}=view;
 const settled=Boolean(take.still);
 const image=settled?take.still:take.poses;
 const iw=settled?image.width:image.naturalWidth/take.keys;
 const ih=settled?image.height:image.naturalHeight;
 const offset=settled?0:Math.round(frame/8)*iw;
 const last=take===lastHarvestTake;
 const scale=Math.max(w/iw,h/ih)*(1.035+(last?.22:.045)*travel);
 const vw=w/scale,vh=h/scale;
 const fx=take.eye[0]+(take.eye[1]-take.eye[0])*travel;
 const fy=take.level[0]+(take.level[1]-take.level[0])*travel;
 const x=clamp(fx*iw-vw/2,0,iw-vw),y=clamp(fy*ih-vh/2,0,ih-vh);
 ctx.save();ctx.globalAlpha=opacity;
 ctx.drawImage(image,offset+x,y,vw,vh,0,0,w,h);
 if(!take.stillSequence&&nearLeaves?.naturalWidth){
  // The nearby spray slides across the lens as the camera trucks along the row.
  const size=Math.min(w*.62,h*.78)*.38;
  ctx.globalAlpha=opacity;
  ctx.translate(size*(.06-.46*travel),h+size*.09);
  ctx.rotate(-.12);
  ctx.drawImage(nearLeaves,-size*.52,-size*.69,size,size*nearLeaves.height/nearLeaves.width);
 }
 ctx.restore();
 if(last)return {x:(.55*iw-x)*scale,y:(.83*ih-y)*scale,size:.105*iw*scale,angle:.86,alpha:0};
}

function fly(i,progress,renderLeaf=true,ascent=0){
 if(!i.complete||!i.naturalWidth)return;
 const ratio=w/h, cover=Math.max(w/i.width,h/i.height);
 const baseW=Math.min(i.width*.62,w/cover),baseH=baseW/ratio;
 const mobile=clamp((1.5-ratio)/.9);
 let cx=track([[0,.335+.05*mobile],[.20,.393],[.36,.445],[.53,.56],[.65,.65],[.81,.80],[1,.925]],Math.min(progress,1));
 // Keep the blue-shirted picker's outstretched hand inside the portrait field view.
 cx+=.024*mobile*smooth(.88,1,progress);
 let cy=track([[0,.50],[.20,.43],[.36,.44],[.53,.61],[.65,.58],[.81,.58],[1,.70]],Math.min(progress,1));
 let zoom=track([[0,1],[.20,1.35],[.36,2.35],[.53,2.65],[.65,2.35],[.81,2.1],[1,2.8]],Math.min(progress,1));
 const u=clamp((progress-1)/.6);
 const drop=clamp((progress-1.60)/(harvestEnd-1.60));
 const fall=clamp((drop-.33)/.53);
 const leafX=.395-.018*fall+Math.sin(fall*Math.PI)*.025;
 const leafY=.413+.102*Math.pow(fall,1.5);
 if(progress>1){
  // Same landscape coordinates, first reveal all pickers, then follow the main woman's hand.
  const approach=smooth(0,.69,u);
  const oldH=Math.max(92,Math.min(125,104+mobile*20));
  const focus=smooth(.68,1,u);
  const handX=track([[.68,.56],[.76,.65],[.83,.61],[.92,.47],[1,.45]],u);
  const handY=track([[.68,.56],[.76,.67],[.83,.50],[.92,.46],[1,.48]],u);
  let targetX=actionPatch.x+actionPatch.w*(.56+.05*mobile+(handX-.56-.05*mobile)*focus);
  let targetY=actionPatch.y+actionPatch.h*(.56+(handY-.56)*focus);
  let finalH=oldH+(Math.max(60,78*mobile)-oldH)*focus;
  if(progress>1.60){
    const macro=smooth(0,.34,drop);
    const macroX=baskets.x+baskets.w*leafX;
    const macroY=baskets.y+baskets.h*(leafY+.008);
    targetX+=(macroX-targetX)*macro;
    targetY+=(macroY-targetY)*macro;
    const macroH=Math.max(23,15/ratio);
    finalH=finalH*Math.pow(macroH/finalH,macro);
  }
  cx=cx+(targetX/i.width-cx)*approach;
  cy=cy+(targetY/i.height-cy)*approach;
  zoom=zoom*Math.pow(baseW/(finalH*ratio*zoom),approach);
 }
 // Capture the exact landed-leaf pose before the camera departs the basket.
 // The ascent uses the SAME panoramic scene and anchored detail patches, never a sky photo swap.
 let landedPose;
 if(progress>1.60){
   const sw=baseW/zoom,sh=baseH/zoom;
   const left=clamp(cx*i.width-sw/2,0,i.width-sw),top=clamp(cy*i.height-sh/2,0,i.height-sh);
   landedPose={x:(baskets.x+baskets.w*leafX-left)/sw*w,
     y:(baskets.y+baskets.h*leafY-top)/sh*h,size:baskets.w*.107/sw*w,
     angle:-.22+fall*1.25+Math.sin(fall*8)*.14,alpha:smooth(.12,.26,drop)*(1-.55*smooth(.84,.98,fall))};
 }
 if(ascent>0){
   const a=clamp(ascent,0,.78);
   const initialH=baseH/zoom,initialX=cx,initialY=cy;
   // Rise past the woman's shoulder, reveal the tea rows, then climb above the existing mountains.
   cx=track([[0,initialX],[.055,initialX-.002],[.13,.925],[.24,.895],[.36,.79],[.48,.68],[.61,.59],[.78,.55]],a);
   cy=track([[0,initialY],[.055,initialY-.035],[.13,.63],[.24,.53],[.36,.38],[.48,.23],[.61,.15],[.78,.12]],a);
   const height=Math.exp(track([[0,Math.log(initialH)],[.055,Math.log(initialH*1.24)],[.13,Math.log(83+mobile*20)],[.24,Math.log(185+mobile*35)],[.36,Math.log(285+mobile*35)],[.48,Math.log(258+mobile*45)],[.61,Math.log(202+mobile*40)],[.78,Math.log(190+mobile*40)]],a));
   zoom=baseH/height;
 }
 const phase=clamp((u-.68)/.32)*4;
 const idx=Math.min(4,Math.floor(phase)),mix=smooth(0,1,phase-idx);
 function patchRow(img,rect,sx,sy,sw,step,y,hh,opacity=1,tileX=0,tileY=0,columns=1){
  const iw=img.naturalWidth??img.width,ih=img.naturalHeight??img.height;
  if(img.complete===false||!iw||opacity<=0)return;
  const x0=Math.max(sx,rect.x),x1=Math.min(sx+sw,rect.x+rect.w);
  const y0=Math.max(sy,rect.y),y1=Math.min(sy+step,rect.y+rect.h);
  if(x1<=x0||y1<=y0)return;
  ctx.globalAlpha=opacity;
  const tw=iw/columns,th=ih/columns;
  ctx.drawImage(img,(tileX+(x0-rect.x)/rect.w)*tw,(tileY+(y0-rect.y)/rect.h)*th,(x1-x0)/rect.w*tw,(y1-y0)/rect.h*th,(x0-sx)/sw*w,y+(y0-sy)/step*hh,(x1-x0)/sw*w,(y1-y0)/step*hh);
  ctx.globalAlpha=1;
 }
 const rows=progress>=1.60?1:Math.ceil(h/5);
 if(!forestDetail&&((progress>.08&&progress<.86)||(ascent>.24&&ascent<.65))){
  forestDetail=imageAsset('forest-canopy-detail');
  forestDetail.onload=()=>{forestLoadedAt=performance.now();};
 }
 const forestOpacity=forestLoadedAt===undefined?0:smooth(1.08,1.50,zoom)*
  (paused?1:smooth(0,450,performance.now()-forestLoadedAt));
 const fieldVisibility=smooth(.73,.86,progress)*(1-smooth(1.27,1.40,progress));
 const plantation=plantationFrame(fieldVisibility);
 if(fieldVisibility>0){
  for(const tree of fieldTrees){
   const breeze=.78*Math.sin(time*.85+tree.phase)+.22*Math.sin(time*1.41+tree.phase*.45);
   tree.lean=tree.height*.025*breeze*fieldVisibility;
  }
 }
 const waterFrame=Math.floor(time*24)%64;
 const phaseOfCloud=(.5+time/60)%1;
 const clouds=[ridgePass(phaseOfCloud),ridgePass((phaseOfCloud+.5)%1)];
 let sky;
 for(let r=0;r<rows;r++){
   const y=r*h/rows,hh=Math.min(h-y,h/rows+.7),v=(y+hh/2)/h,depth=smooth(.36,.98,v);
   const perspective=1+.09*depth*Math.sin(Math.PI*Math.min(progress,1));
   const sw=baseW/(zoom*perspective),sh=baseH/(zoom*perspective);
   const parallax=depth*Math.sin(Math.PI*Math.min(progress,1))*i.width*.018;
   const sx=clamp(cx*i.width-sw/2+parallax,0,i.width-sw);
   const step=Math.max(progress>1.45?.025:.5,hh*sh/h);
   const sy=clamp(cy*i.height+(v-.5)*sh-step/2,0,i.height-step);
   ctx.drawImage(i,sx,sy,sw,step,0,y,w,hh);
   if(forestOpacity>0&&sx<forestBounds.x+forestBounds.w&&sx+sw>forestBounds.x)
    patchRow(forestDetail,forestBounds,sx,sy,sw,step,y,hh,forestOpacity);
   if(sy<skyBounds.h){
    sky??=movingSky(time);
    patchRow(sky,skyBounds,sx,sy,sw,step,y,hh);
   }
   patchRow(reservoir,reservoirBounds,sx,sy,sw,step,y,hh);
   // Only translucent mist belongs above the moving sky. The rock is in the panorama.
   if(ridgeCloud.naturalWidth&&sy+step>=ridge.y-18&&sy<=ridge.y+ridge.h+26&&sx<ridge.x+ridge.w+65&&sx+sw>ridge.x-65){
    for(const cloud of clouds)patchRow(ridgeCloud,cloud.rect,sx,sy,sw,step,y,hh,cloud.opacity);
   }
   if(sy+step>waterChannel.y && sy<waterChannel.y+waterChannel.h){
    patchRow(waterfall,waterChannel,sx,sy,sw,step,y,hh,1,waterFrame%8,Math.floor(waterFrame/8),8);
   }
   patchRow(plantation,patch,sx,sy,sw,step,y,hh);
   if(fieldVisibility>0&&harvest.complete&&harvest.naturalWidth){
    const wy=sy+step*.5;
    for(const tree of fieldTrees){
     const rise=(tree.root-wy)/tree.height,left=tree.x-tree.width/2;
     if(rise<=0||rise>=1||sx>=left+tree.width||sx+sw<=left||sy<patch.y||sy+step>patch.y+patch.h)continue;
     // Warp only the canopy strip. The base and both outer edges stay pinned.
     const shift=tree.lean*smooth(0,.84,rise)*(1-smooth(.89,1,rise));
     const strip=tree.width/4,sourceY=(sy-patch.y)*harvest.naturalHeight/patch.h;
     const sourceH=step*harvest.naturalHeight/patch.h;
     for(let band=0;band<3;band++){
      const start=left+(band===0?0:band===1?strip:3*strip);
      const length=band===1?2*strip:strip;
      const dx=start+(band===0?0:shift),dw=length+(band===0?shift:band===2?-shift:0);
      ctx.drawImage(harvest,(start-patch.x)*harvest.naturalWidth/patch.w,sourceY,length*harvest.naturalWidth/patch.w,sourceH,
       (dx-sx)*w/sw,y,dw*w/sw,hh);
     }
    }
   }
   // The main worker follows her scroll-driven harvest sequence.
   if(idx>0)patchRow(actions[idx-1],actionPatch,sx,sy,sw,step,y,hh);
   if(idx<4&&mix>0)patchRow(actions[idx],actionPatch,sx,sy,sw,step,y,hh,mix);
   if(progress>1.60)patchRow(basketDetail,baskets,sx,sy,sw,step,y,hh,smooth(0,.30,drop));
 }
 if(landedPose&&teaShoot.complete&&teaShoot.naturalWidth){
  if(renderLeaf)drawShoot(landedPose,0);
  return landedPose;
 }
}
// One shared animated leaf bridges the real-space basket and the symbolic tea-cup reveal.
function drawShoot(pose,brown){
 if(!teaShoot.complete||!teaShoot.naturalWidth||pose.alpha<=0)return;
 const {x,y,size,angle,alpha}=pose,ih=size*teaShoot.naturalHeight/teaShoot.naturalWidth;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 const hasBrown=brownShoot.complete&&brownShoot.naturalWidth;
 ctx.globalAlpha=alpha*(hasBrown?1-brown:1);
 ctx.drawImage(teaShoot,-size*.5,-ih*.5,size,ih);
 if(hasBrown&&brown>0){
   ctx.globalAlpha=alpha*brown;
   ctx.drawImage(brownShoot,-size*.5,-ih*.5,size,ih);
 }
 ctx.restore();
}
// The same leaf rises out of the basket, flutters in the mountain breeze, dries and breaks into tea.
function cupScene(progress,pose){
 const u=clamp((progress-harvestEnd)/(end-harvestEnd));
 const portrait=w/h<.85&&cupPortrait.complete&&cupPortrait.naturalWidth;
 const img=portrait?cupPortrait:cupLandscape,clear=portrait?waterPortrait:waterLandscape;
 const ready=img.complete&&img.naturalWidth;
 const min=Math.min(w,h);
 const start=pose||{x:w*.5,y:h*.49,size:min*.2,angle:1.17,alpha:.45};
 // Mist is an atmospheric overlay on the continuous ascent; the mountain/sky stays the same image.
 const skyMist=smooth(.065,.26,u)*(1-smooth(.48,.72,u));
 if(skyMist>0){
   for(let j=0;j<4;j++){
    const shift=((time*.022*(j+1)+u*.34+j*.24)%1)*w;
    ctx.globalAlpha=skyMist*(.125+j*.028);
    const yy=h*(.08+j*.25);
    ctx.drawImage(fog,-shift,yy-h*.21,w*1.35,h*.64);
    ctx.drawImage(fog,w*1.35-shift,yy-h*.21,w*1.35,h*.64);
   }ctx.globalAlpha=1;
 }
 const cupAlpha=smooth(.35,.67,u);
 let liquidX=w*.49,liquidY=h*.61,dw=w,dh=h,dx=0,dy=0;
 if(ready&&cupAlpha>0){
   // The cup begins far away in the wider version of the same tabletop.
   // The camera steadily approaches; its final geometry matches the original photo exactly.
   const approach=smooth(.36,.82,u),scale=Math.max(w/img.naturalWidth,h/img.naturalHeight)*(.60+.425*approach);
   dw=img.naturalWidth*scale;dh=img.naturalHeight*scale;dx=(w-dw)/2;dy=(h-dh)/2+h*.12*(1-approach);
   const ax=portrait?.466:.492,ay=portrait?.60:.618;
   liquidX=dx+dw*ax;liquidY=dy+dh*ay;
   const brew=smooth(.89,.995,u);
   const hasClear=clear.complete&&clear.naturalWidth;
   const wide=portrait?widePortrait:wideLandscape;
   ctx.globalAlpha=cupAlpha;
   if(wide.complete&&wide.naturalWidth){
     ctx.drawImage(wide,dx-dw*.5,dy-dh*.5,dw*2,dh*2);
     window.sabraBrand?.decal(ctx,dx-dw*.5+dw*2*(portrait?.48:.495),dy-dh*.5+dh*2*(portrait?.625:.703),dw*2*(portrait?.08:.034),dh*2*(portrait?.042:.048),.9);
     ctx.globalAlpha=cupAlpha*smooth(.70,.83,u);
     ctx.drawImage(hasClear?clear:img,dx,dy,dw,dh);
   }else{ctx.drawImage(hasClear?clear:img,dx,dy,dw,dh);}
   ctx.globalAlpha=1;
   // Amber blooms outward through clear water from the exact spot where the fragments touch it.
   if(hasClear&&brew>0){
    if(brew>=.999){ctx.drawImage(img,dx,dy,dw,dh);}
    else {
      if(brewCanvas.width!==img.naturalWidth||brewCanvas.height!==img.naturalHeight){brewCanvas.width=img.naturalWidth;brewCanvas.height=img.naturalHeight;}
      const bw=brewCanvas.width,bh=brewCanvas.height;
      brewCtx.clearRect(0,0,bw,bh);brewCtx.globalCompositeOperation='source-over';
      brewCtx.drawImage(img,0,0,bw,bh);
      brewCtx.globalCompositeOperation='destination-in';
      brewCtx.save();brewCtx.translate(ax*bw,ay*bh);
      brewCtx.scale((portrait?.28:.17)*bw,(portrait?.125:.215)*bh);
      const r=.025+brew*1.8,g=brewCtx.createRadialGradient(0,0,0,0,0,r);
      g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.45,'rgba(0,0,0,.95)');g.addColorStop(1,'rgba(0,0,0,0)');
      brewCtx.fillStyle=g;brewCtx.fillRect(-4,-4,8,8);brewCtx.restore();brewCtx.globalCompositeOperation='source-over';
      ctx.globalAlpha=cupAlpha;ctx.drawImage(brewCanvas,dx,dy,dw,dh);ctx.globalAlpha=1;
      // The final phase evens out the colour across the entire liquid surface.
      ctx.globalAlpha=smooth(.58,1,brew)*cupAlpha;ctx.drawImage(img,dx,dy,dw,dh);ctx.globalAlpha=1;
    }
   }
   // The exact logo is composited in the cup's own image coordinates and follows camera zoom.
   const logoAlpha=wide.complete&&wide.naturalWidth?smooth(.70,.83,u):1;
   window.sabraBrand?.decal(ctx,dx+dw*(portrait?.466:.492),dy+dh*(portrait?.752:.841),dw*(portrait?.17:.081),dh*(portrait?.075:.105),cupAlpha*logoAlpha*.94);
 }
 // A passing cloud softens the intentional transition to the cup without hiding or replacing the leaf.
 const passingMist=smooth(.33,.46,u)*(1-smooth(.56,.72,u));
 if(passingMist>0){
   ctx.globalAlpha=passingMist*.32;
   ctx.drawImage(fog,-w*.15,h*(.22-.30*smooth(.33,.72,u)),w*1.4,h*.95);
   ctx.globalAlpha=1;
 }
 // Smooth leaf trajectory including wind-driven lateral changes and tumbling.
 const rise=smooth(0,.125,u);
 // One uninterrupted, slow wind-borne descent toward the approaching cup.
 const pathX=[[0,start.x/w],[.12,.43],[.20,.62],[.31,.36],[.40,.55],[.50,.61],[.61,.44],[.72,.51],[.82,.49],[1,.49]];
 const pathY=[[0,start.y/h],[.12,.25],[.20,.34],[.31,.22],[.40,.25],[.50,.26],[.61,.32],[.72,.39],[.82,.46],[1,.46]];
 const baseX=track(pathX,u)*w,baseY=track(pathY,u)*h;
 const wind=smooth(.055,.13,u)*(1-smooth(.70,.84,u));
 const align=smooth(.62,.82,u);
 const leafX=baseX+(liquidX-baseX)*align*.75+Math.sin(time*.9+u*29)*min*.043*wind;
 const leafY=baseY+Math.sin(time*1.25+u*27)*min*.022*wind;
 const drying=smooth(.14,.57,u);
 const leafSize=(start.size+(min*.32-start.size)*rise)*(1-.33*drying)*(1-.48*smooth(.48,.82,u));
 const angle=start.angle+u*4.4+Math.sin(u*27+time*1.3)*.36*wind;
 const leafAlpha=(start.alpha+(1-start.alpha)*smooth(0,.08,u))*(1-smooth(.79,.85,u));
 drawShoot({x:leafX,y:leafY,size:leafSize,angle,alpha:leafAlpha},drying);
 // Irregular dried leaf fragments fly apart and fall into the initially clear water.
 if(u>.79&&brownShoot.complete&&brownShoot.naturalWidth){
   const iw=brownShoot.naturalWidth,ih=brownShoot.naturalHeight;
   for(let j=0;j<34;j++){
     const r1=(Math.sin(j*12.9898+2)*43758.5453)%1,r2=(Math.sin(j*78.233+5)*12543.54)%1;
     const a=Math.abs(r1),b=Math.abs(r2),split=.79+(j%9)*.005,land=.89+(j%8)*.006;
     const f=clamp((u-split)/(land-split));if(u<split||f>=1)continue;
     const bx=track(pathX,split)*w;
     const originX=bx+(liquidX-bx)*smooth(.62,.82,split)*.75;
     const originY=track(pathY,split)*h;
     const arc=Math.sin(Math.PI*f);
     const px=originX+(liquidX-originX)*f+(a-.5)*min*.12*arc+(a-.5)*min*.06*f;
     const py=originY+(liquidY-originY)*f*f+(b-.65)*min*.12*arc;
     const sz=min*(.012+a*.017)*(1-.29*f);
     ctx.save();ctx.translate(px,py);ctx.rotate(j*1.3+f*(2+b*5));
     ctx.globalAlpha=smooth(0,.11,f)*(1-smooth(.92,1,f));
     ctx.beginPath();ctx.moveTo(-sz*.58,-sz*.22);ctx.lineTo(-sz*.15,-sz*.54);ctx.lineTo(sz*.49,-sz*.29);ctx.lineTo(sz*.40,sz*.42);ctx.lineTo(-sz*.24,sz*.5);ctx.closePath();ctx.clip();
     ctx.fillStyle=j%3===0?'#8f4624':'#4c2515';ctx.fillRect(-sz,-sz,sz*2,sz*2);
     ctx.drawImage(brownShoot,iw*(.12+.32*a),ih*(.08+.25*b),iw*.085,ih*.12,-sz*.6,-sz*.6,sz*1.2,sz*1.2);
     ctx.restore();
   }
 }
 // Ripples follow the staggered impact of the falling tea particles.
 if(u>.89){
  const t=clamp((u-.89)/.11),rx=Math.min(dw*(portrait?.22:.14),w*.33),ry=rx*.64;
  ctx.save();
  for(let j=0;j<5;j++){
    const q=clamp(t*1.8-j*.21);if(q<=0||q>=1)continue;
    ctx.globalAlpha=(1-q)*.43;ctx.strokeStyle=j%2?'#eec08a':'#ffd498';
    ctx.lineWidth=Math.max(1,min*.002)*(1-q*.6);
    ctx.beginPath();ctx.ellipse(liquidX,liquidY,rx*q,ry*q,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
 }
}
const labels=[
['A journey into the mist','The beloved taste from the mist-covered mountains','From the Hills, With Love.'],
['Sabaragamuwa · Sri Lanka','Misty mountains — Sabaragamuwa','One mist. One taste.'],
['Misty mountains · Waterfalls and forest','Through the mountain mist…',''],
['Beyond the mist','Inside the misty mountains','The hidden tea land.'],
['SABRA Ceylon Tea','Fresh leaves. Bold taste. Full aroma.','field-work.subtitle'],
['The people behind the leaves','Harvested by hand.',''],
['','A smile in every leaf.',''],
['','Harvested by hand, with care.',''],
['','Fresh leaves, picked at the right time.',''],
['','Carried by the wind, bringing life to your day.',''],
['',"From Sabaragamuwa's hills to your cup.",'The beloved taste from the mist-covered mountains']
];
const bounds=[0,.18,.36,.73,.88,1.04,1.23,1.39,1.60,harvestEnd,harvestEnd+(end-harvestEnd)*.35,end+.01];
const finalCTA=document.getElementById('final-cta'),continueShop=document.getElementById('continue-shop');
const chapterAt=v=>{let k=0;while(k<10&&v>=bounds[k+1])k++;return k;};
function journeyMax(){return Math.max(1,journey.offsetHeight-c.clientHeight)}
function toScroll(v){const max=journeyMax(),origin=Math.max(1,max-innerHeight*18.5);return v<=1?v*origin:origin+(v-1)/(end-1)*(max-origin);}
const entryScene=new URLSearchParams(location.search).get('scene');
const entryProgress=new Map([['harvest',1.19],['harvest-smile',1.28],['pluck',1.40],['carry',1.59],['waterfall',.35],['forest',.51],['samanala-wewa',.695],['tea-rows',.94],['field-work',1.015]]).get(entryScene);
if(entryProgress!==undefined){
 window.scrollTo(0,toScroll(entryProgress));scroll();p=target;
}
function goShop(){document.getElementById('shop').scrollIntoView({behavior:paused?'instant':'smooth'});}
for(const a of [finalCTA,continueShop])a.addEventListener('click',e=>{e.preventDefault();goShop();});
function frame(t){let dt=Math.min(40,t-last||16);last=t;if(!paused)time+=dt*.001;p=target;
ctx.fillStyle='#284c3d';ctx.fillRect(0,0,w,h);
 // The mist only drifts through the continuous terrain. It never hides a cut.
 const original=Math.min(p,1);
 const dense=smooth(.40,.59,original)*(1-smooth(.66,.83,original));
 const ascent=clamp(p-harvestEnd);
 const shot=harvestView(p);
 let pose;
 if(!shot||shot.opacity<1)pose=fly(world,Math.min(p,harvestEnd),p<=harvestEnd,ascent);
 if(shot){
  const anchor=paintHarvest(shot);
  if(anchor&&pose&&p>harvestEnd){
   for(const key of ['x','y','size','angle','alpha'])pose[key]+=(anchor[key]-pose[key])*shot.opacity;
  }else if(anchor)pose=anchor;
 }
 if(p>harvestEnd)cupScene(p,pose);
 let ambient=1-smooth(1,1.18,p);
 drawValleyMist(time,original,dense,ambient);
{ctx.globalAlpha=(1-dense*.75)*.70*ambient;ctx.strokeStyle='#182c27';ctx.lineWidth=Math.max(.8,w/1400);for(let j=0;j<7;j++){let x=((time*.014+j*.032+.12)%1.2-.1)*w,y=(.19+j*.012+Math.sin(time*.4+j)*.016)*h;let s=Math.max(3,w*.004),flap=Math.sin(time*4+j)*s*.55;ctx.beginPath();ctx.moveTo(x-s,y+flap);ctx.quadraticCurveTo(x-s*.5,y-s*.45,x,y);ctx.quadraticCurveTo(x+s*.5,y-s*.45,x+s,y+flap);ctx.stroke()}ctx.globalAlpha=1}
let k=chapterAt(p);if(k!==current){current=k;document.getElementById('hero-diamond').hidden=k!==0;eyebrow.textContent=window.sabraI18n.t(labels[k][0]);heading.textContent=window.sabraI18n.t(labels[k][1]);heading.classList.toggle('sinhala',window.sabraI18n.lang==='si');sub.textContent=window.sabraI18n.t(labels[k][2]);chapter.textContent=String(k+1).padStart(2,'0')+' / 11';copy.classList.toggle('harvest-copy',k>=5);copy.classList.toggle('final-copy',k===10);dots.forEach((x,j)=>x.classList.toggle('on',j<=k))}
let fade=(k===0?1:smooth(bounds[k],bounds[k]+.035,p))*(k===10?1:1-smooth(bounds[k+1]-.035,bounds[k+1],p));copy.style.opacity=fade;leaf.style.top=p/end*100+'%';hint.hidden=k===10;continueShop.hidden=k!==10;finalCTA.hidden=k!==10;requestAnimationFrame(frame)}
addEventListener('sabra-language',()=>{current=-1;});
requestAnimationFrame(frame);
})();
