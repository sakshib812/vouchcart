const reduced=matchMedia('(prefers-reduced-motion: reduce)');

function setupMotion(){
  const lifetime=new AbortController();
  const {signal}=lifetime;
  const observed=new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting)return;
      observed.unobserve(target);
      if(reduced.matches)return;
      const group=target.querySelectorAll('.tile,.shortcuts a,.service-card');
      (group.length?Array.from(group):[target]).forEach((el,i)=>{
        el.animate([{opacity:0,translate:'0 18px'},{opacity:1,translate:'0 0'}],
          {duration:480,delay:Math.min(i,6)*48,easing:'cubic-bezier(.2,.75,.22,1)',fill:'backwards'});
      });
    });
  },{threshold:0.02});
  document.querySelectorAll('.shelf,.directory,.trade,.contact-grid>section,.legal article,.catalogue .tiles,.missing').forEach(el=>observed.observe(el));
  document.addEventListener('astro:before-swap',()=>{
    observed.disconnect();
    lifetime.abort();
  },{once:true});

  document.addEventListener('click',event=>{
    if(reduced.matches||event.ctrlKey||event.metaKey||event.shiftKey)return;
    const link=(event.target as Element).closest<HTMLAnchorElement>('.entry-link,.floating-card,.phone-prop');
    if(!link)return;
    const image=link.querySelector('img');
    if(image)image.style.viewTransitionName='selected-product';
    document.querySelector<HTMLElement>('.preview')?.style.setProperty('view-transition-name','none');
  },{signal});
  const hero=document.querySelector<HTMLElement>('.premiere');
  if(!hero)return;
  setupServices(signal);
  const cards=Array.from(hero.querySelectorAll<HTMLElement>('.floating-card'));
  const dots=hero.querySelectorAll<HTMLButtonElement>('.reel button');
  let index=0, visible=false, paused=reduced.matches, hovering=false;
  let timer:number|undefined;
  function schedule(){
    window.clearTimeout(timer);
    hero!.classList.toggle('still',paused||!visible||document.hidden);
    if(!paused&&visible&&!document.hidden&&!hovering&&!hero!.matches(':focus-within')){
      timer=window.setTimeout(()=>advance(1),4600);
    }
  }
  function advance(step:number){
    index=(index+step+cards.length)%cards.length;
    cards.forEach((card,i)=>{
      const place=(i-index+cards.length)%cards.length;
      card.inert=place>2;
      card.dataset.place=String(place);
    });
    dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===index)));
    schedule();
  }
  dots.forEach((dot,i)=>dot.onclick=()=>advance(i-index));
  hero.onfocusin=schedule;
  hero.onfocusout=()=>queueMicrotask(()=>{if(!signal.aborted)schedule()});
  const stage=hero.querySelector<HTMLElement>('.scene')!;
  stage.onpointerenter=e=>{if(e.pointerType==='mouse'){hovering=true;schedule()}};
  stage.onpointerleave=()=>{hovering=false;schedule()};
  hero.onpointermove=e=>{
    if(e.pointerType!=='mouse'||paused||reduced.matches)return;
    const box=hero.getBoundingClientRect();
    stage.style.transform='rotateY('+((e.clientX-box.left)/box.width-.5)*14+'deg) rotateX('+(.5-(e.clientY-box.top)/box.height)*10+'deg)';
  };
  hero.onpointerleave=()=>{stage.style.transform=''};
  let startX=0,startY=0;
  stage.ontouchstart=e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY};
  stage.ontouchend=e=>{
    const dx=e.changedTouches[0].clientX-startX;
    if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-startY))advance(dx<0?1:-1);
  };
  const watcher=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()});
  watcher.observe(hero);
  document.addEventListener('visibilitychange',schedule,{signal});
  reduced.addEventListener('change',()=>{paused=reduced.matches;schedule()},{signal});
  signal.addEventListener('abort',()=>{window.clearTimeout(timer);watcher.disconnect()});
}
document.addEventListener('astro:page-load',setupMotion);

function setupServices(signal:AbortSignal){
  const track=document.querySelector<HTMLElement>('.service-scroll')!;
  const group=track.querySelector<HTMLElement>('.shortcuts')!;
  const button=document.querySelector<HTMLButtonElement>('.service-toggle')!;
  let paused=false,visible=false,hover=false,touching=false;
  let frame=0,last=0,offset=0,resumeAt=0;
  function tick(time:number){
    const width=group.offsetWidth;
    if(time>=resumeAt && width){
      offset=(offset+Math.min(time-last,50)*.034)%width;
      track.scrollLeft=offset;
    }else offset=track.scrollLeft;
    last=time;
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    const running=visible&&!document.hidden&&!paused&&!hover&&!touching&&!reduced.matches&&!track.matches(':focus-within');
    track.classList.toggle('running',running);
    button.setAttribute('aria-label',paused?'Resume service scrolling':'Pause service scrolling');
    if(running){
      offset=track.scrollLeft;
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  button.onclick=()=>{paused=!paused;sync()};
  track.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=true;sync()}};
  track.onpointerleave=()=>{hover=false;sync()};
  track.onfocusin=sync;
  track.onfocusout=()=>queueMicrotask(()=>{if(!signal.aborted)sync()});
  track.ontouchstart=()=>{touching=true;sync()};
  track.ontouchend=track.ontouchcancel=()=>{touching=false;resumeAt=performance.now()+1800;sync()};
  const watcher=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
  watcher.observe(track);
  document.addEventListener('visibilitychange',sync,{signal});
  reduced.addEventListener('change',sync,{signal});
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);watcher.disconnect()});
}
