(()=>{
 const track=document.getElementById('why-track'), stage=document.getElementById('why-stage');
 if(!track||!stage)return;
 const details=[
  ['REAL CEYLON TEA','Rooted in Sabaragamuwa.','Pure black tea, from Sabaragamuwa.'],
  ['FRESHNESS','Care in every leaf.','Carefully stored, away from sunlight.'],
  ['STRENGTH, AROMA & TASTE','Bold by nature.','Full-bodied flavour, rich aroma and a bold taste.'],
  ['CLEAR GRADE','Know your tea.','The leaf grade will be clearly shown on the pack when confirmed.'],
  ['CLEAR DATES','Clarity in every pack.','Manufacture, packing and Best Before dates will be shown when confirmed.'],
  ['GOOD VALUE','Premium taste. Fair value.','A premium tea experience, at a fair price.']
 ];
 const images=[...stage.querySelectorAll('.why-image')], buttons=[...stage.querySelectorAll('[data-why]')];
 const count=document.getElementById('why-count'),label=document.getElementById('why-label'),title=document.getElementById('why-story-title'),desc=document.getElementById('why-story-desc'),hint=document.getElementById('why-hint');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'), points=[.025,.20,.39,.59,.78,.97], boundaries=[0,.135,.325,.52,.72,.91];
 let active=-1,scheduled=false,running=false,planned=0,epoch=0,queued=[],wheelBusy=false,wheelTimer=0,touchStart=null;
 const clamp=(v)=>Math.max(0,Math.min(1,v));
 function metrics(){const r=track.getBoundingClientRect();return {r,top:scrollY+r.top,distance:Math.max(1,track.offsetHeight-stage.offsetHeight)};}
 function render(){
  scheduled=false;const m=metrics(),p=clamp(-m.r.top/m.distance);
  let index=0;while(index<5&&p>=boundaries[index+1])index++;
  // Blend the entering photograph rather than sliding whole cards across the page.
  let base=0;while(base<5&&p>=boundaries[base+1]+.035)base++;
  let mix=base<5?clamp((p-(boundaries[base+1]-.035))/.07):0;
  mix=mix*mix*(3-2*mix);if(reduce.matches)mix=mix>=.5?1:0;
  images.forEach((img,i)=>{img.style.opacity=i===base?'1':i===base+1?String(mix):'0';img.style.transform=reduce.matches?'none':'scale('+(1.015+Math.max(0,p-points[i])*.045)+')';});
  if(index===active)return;active=index;stage.dataset.step=String(index);
  count.textContent=String(index+1).padStart(2,'0')+' / 06';label.textContent=window.sabraI18n.t(details[index][0]);title.textContent=window.sabraI18n.t(details[index][1]);desc.textContent=window.sabraI18n.t(details[index][2]);hint.textContent=window.sabraI18n.t(index===5?'Continue to the order section':'Scroll to discover more');
  buttons.forEach((b,i)=>i===index?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(render);}}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});
 function zone(){const r=track.getBoundingClientRect();return r.top<=8&&r.bottom>=stage.offsetHeight-8;}
 function travel(to,done){const id=++epoch,from=scrollY,start=performance.now();running=true;function tick(now){if(id!==epoch)return;const t=reduce.matches?1:clamp((now-start)/830),ease=t*t*(3-2*t);window.scrollTo(0,from+(to-from)*ease);render();if(t<1)requestAnimationFrame(tick);else{running=false;done?.();}}requestAnimationFrame(tick);}
 function seek(i,done){planned=i;const m=metrics();travel(m.top+m.distance*points[i],done);}
 function next(){if(running||!queued.length)return;const i=planned+queued.shift(),m=metrics();if(i<0||i>5){queued=[];travel(i<0?Math.max(0,m.top-stage.offsetHeight*.4):m.top+m.distance+stage.offsetHeight*.55,()=>{queued=[];});return;}seek(i,next);}
 function advance(dir){if(!running&&!queued.length)planned=Math.max(0,active);queued.push(dir);next();}
 addEventListener('wheel',e=>{if(e.defaultPrevented||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY||(!zone()&&!running))return;e.preventDefault();if(!wheelBusy){wheelBusy=true;advance(e.deltaY>0?1:-1);}clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>wheelBusy=false,170);},{passive:false});
 addEventListener('keydown',e=>{if(e.defaultPrevented||(!zone()&&!running)||e.target.closest?.('a,button,input,textarea,select'))return;const down=['ArrowDown','PageDown',' '],up=['ArrowUp','PageUp'];if(!down.includes(e.key)&&!up.includes(e.key))return;e.preventDefault();if(!e.repeat)advance(up.includes(e.key)||e.shiftKey?-1:1);});
 addEventListener('touchstart',e=>{touchStart=zone()&&!e.target.closest?.('a,button,input,textarea,select')?e.touches[0].clientY:null;},{passive:true});
 addEventListener('touchmove',e=>{if(touchStart!==null)e.preventDefault();},{passive:false});
 addEventListener('touchend',e=>{if(touchStart===null)return;const delta=touchStart-e.changedTouches[0].clientY;touchStart=null;if(Math.abs(delta)>25)advance(delta>0?1:-1);},{passive:true});
 addEventListener('touchcancel',()=>touchStart=null,{passive:true});
 buttons.forEach((btn,i)=>btn.addEventListener('click',()=>{queued=[];epoch++;running=false;seek(i,()=>{});}));
 addEventListener('sabra-language',()=>{active=-1;render();});
 render();
})();
