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
 let active=-1,scheduled=false;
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
 buttons.forEach((btn,i)=>btn.addEventListener('click',()=>{
  const m=metrics();
  window.scrollTo({top:m.top+m.distance*points[i],behavior:reduce.matches?'instant':'smooth'});
 }));
 addEventListener('sabra-language',()=>{active=-1;render();});
 render();
})();
