(() => {
  const track = document.getElementById('brew-track'), stage = document.getElementById('brew-stage');
  if (!track || !stage) return;
  const steps = [
    ['Measure your tea.','Open your SABRA pack and measure one teaspoon of black tea per cup.','ONE TEASPOON'],
    ['Prepare hot water.','Pour freshly boiled water into your cup. Let the steam rise.','FRESHLY BOILED WATER'],
    ['Add the tea leaves.','Add the measured leaves and let them steep for 3–4 minutes. Watch the water turn rich amber.','STEEP 3–4 MINUTES'],
    ['Strain your tea.','Use a fine tea strainer to remove the leaves after brewing.','STRAIN THE LEAVES'],
    ['Make it yours.','Add milk and sugar to your taste, or enjoy it as pure black tea.','MILK & SUGAR · OPTIONAL']
  ];
  const buttons = [...stage.querySelectorAll('[data-brew]')];
  const title = document.getElementById('brew-step-title'), desc = document.getElementById('brew-step-desc'), count = document.getElementById('brew-counter'), visual = document.getElementById('brew-visual-label'), hint = document.getElementById('brew-hint');
  const frames=[...document.querySelectorAll('.brew-frame')];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let active = -1, scheduled = false;
  function paint(progress){
    // Hold each photographic composition, blend through neighboring views only near transitions.
    const anchors=[0,.22,.41,.56,.73,.92];
    let n=0;while(n<anchors.length-1 && progress>=anchors[n+1])n++;
    let blend=0;
    if(n<anchors.length-1){const boundary=anchors[n+1],start=boundary-.052;blend=Math.max(0,Math.min(1,(progress-start)/.052));blend=blend*blend*(3-2*blend);}
    if(reduce.matches)blend=blend>=.5?1:0;
    frames.forEach((frame,i)=>{
      // Fully opaque lower frame + blending upper frame avoids a dark flash.
      frame.style.opacity=i===n?'1':i===n+1?String(blend):'0';
      frame.style.transform=reduce.matches?'none':'scale('+(1.015+Math.min(.025,Math.max(0,progress-anchors[i])*.06))+')';
    });
  }
  function render() {
    scheduled = false;
    const rect = track.getBoundingClientRect();
    const distance = Math.max(1, track.offsetHeight - stage.offsetHeight);
    const progress = Math.max(0, Math.min(1, -rect.top / distance));
    paint(progress);
    const index = progress<.18?0:progress<.38?1:progress<.69?2:progress<.89?3:4;
    if (index === active) return;
    active = index;
    stage.dataset.step = String(index);
    title.textContent = window.sabraI18n.t(steps[index][0]); desc.textContent = window.sabraI18n.t(steps[index][1]); visual.textContent = window.sabraI18n.t(steps[index][2]);
    count.textContent = String(index+1).padStart(2,'0')+' / 05';
    hint.textContent = window.sabraI18n.t(index===4?'Your cup is ready. Continue scrolling.':'Scroll to the next step');
    buttons.forEach((btn,i) => {if(i===index)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');});
  }
  function queue() {if(!scheduled){scheduled=true;requestAnimationFrame(render);}}
  addEventListener('scroll',queue,{passive:true}); addEventListener('resize',queue,{passive:true});
  const destinations=[.02,.24,.60,.76,.96];
  buttons.forEach((btn,i)=>btn.addEventListener('click',()=>{
    const top=scrollY+track.getBoundingClientRect().top;
    const distance=Math.max(1,track.offsetHeight-stage.offsetHeight);
    window.scrollTo({top:top+distance*destinations[i],behavior:reduce.matches?'instant':'smooth'});
  }));
  addEventListener('sabra-language',()=>{active=-1;render();});
  render();
})();
