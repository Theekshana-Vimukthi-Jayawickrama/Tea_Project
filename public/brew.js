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
  // Once the ritual is pinned, each distinct scroll gesture advances exactly one step.
  const destinations=[.02,.24,.60,.76,.96];
  let running=false, planned=0, queued=[], epoch=0, wheelBusy=false, wheelTimer=0, touchStart=null;
  const zone=()=>{const r=track.getBoundingClientRect();return r.top<=8 && r.bottom>=stage.offsetHeight-8;};
  function travel(top,duration,done){
    const id=++epoch, from=scrollY, start=performance.now();
    running=true;
    function tick(now){
      if(id!==epoch)return;
      const t=reduce.matches?1:Math.min(1,(now-start)/duration);
      const ease=t*t*(3-2*t);
      window.scrollTo(0,from+(top-from)*ease);
      render();
      if(t<1)requestAnimationFrame(tick);
      else{running=false;done?.();}
    }
    requestAnimationFrame(tick);
  }
  function seek(index,done){
    const top=scrollY+track.getBoundingClientRect().top;
    const distance=Math.max(1,track.offsetHeight-stage.offsetHeight);
    planned=index;
    if(index===2 && active===1 && !reduce.matches){
      // Pause on the leaves falling before the amber infusion is revealed.
      travel(top+distance*.46,650,()=>{
        const id=epoch;
        setTimeout(()=>{if(id===epoch)travel(top+distance*.60,750,done);},420);
        running=true;
      });
      return;
    }
    travel(top+distance*destinations[index],740,done);
  }
  function next(){
    if(running||!queued.length)return;
    const direction=queued.shift(), index=planned+direction;
    if(index<0 || index>4){
      queued=[];
      const top=scrollY+track.getBoundingClientRect().top;
      const distance=Math.max(1,track.offsetHeight-stage.offsetHeight);
      // Exit the pinned experience only after its first/last step.
      travel(index<0?Math.max(0,top-stage.offsetHeight*.48):top+distance+stage.offsetHeight*.52,600,()=>{});
      return;
    }
    seek(index,next);
  }
  function advance(direction){
    if(!running&&!queued.length)planned=Math.max(0,active);
    queued.push(direction);
    next();
  }
  addEventListener('wheel',e=>{
    if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;
    if(!zone()&&!running)return;
    e.preventDefault();
    if(!wheelBusy){wheelBusy=true;advance(e.deltaY>0?1:-1);}
    clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>wheelBusy=false,170);
  },{passive:false});
  addEventListener('keydown',e=>{
    if((!zone()&&!running)||e.target.closest?.('a,button,input,textarea,select'))return;
    const down=['ArrowDown','PageDown',' '],up=['ArrowUp','PageUp'];
    if(!down.includes(e.key)&&!up.includes(e.key))return;
    e.preventDefault();if(!e.repeat)advance(up.includes(e.key)||e.shiftKey?-1:1);
  });
  addEventListener('touchstart',e=>{
    touchStart=zone()&&!e.target.closest?.('a,button,input,textarea,select')?e.touches[0].clientY:null;
  },{passive:true});
  addEventListener('touchmove',e=>{if(touchStart!==null)e.preventDefault();},{passive:false});
  addEventListener('touchend',e=>{
    if(touchStart===null)return;const delta=touchStart-e.changedTouches[0].clientY;touchStart=null;
    if(Math.abs(delta)>25)advance(delta>0?1:-1);
  },{passive:true});
  addEventListener('touchcancel',()=>{touchStart=null;},{passive:true});
  buttons.forEach((btn,i)=>btn.addEventListener('click',()=>{
    queued=[];epoch++;running=false;seek(i,()=>{});
  }));
  addEventListener('sabra-language',()=>{active=-1;render();});
  render();
})();
