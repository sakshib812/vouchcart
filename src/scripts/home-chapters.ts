export function initHomeChapters() {
  const root = document.querySelector<HTMLElement>('.home-chapters');
  if (!root) return;
  const controller = new AbortController();
  const { signal } = controller;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const desktop = matchMedia('(min-width: 900px) and (pointer: fine) and (hover: hover)');
  const sequence = root.querySelector<HTMLElement>('.phone-sequence')!;
  const models = [...sequence.querySelectorAll<HTMLElement>('[data-model]')];
  const brands = [...sequence.querySelectorAll<HTMLButtonElement>('[data-brand]')];
  function showModel(index: number) {
    models.forEach((model,i)=>model.hidden=i!==index);
    brands.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  }
  let pinned = false;
  brands.forEach((button,index)=>button.addEventListener('click',()=>{
    showModel(index);
    if(pinned) {
      const top = sequence.getBoundingClientRect().top+scrollY;
      window.scrollTo({top:top+(sequence.offsetHeight-innerHeight)*(index+.5)/models.length,behavior:'instant'});
    }
  },{signal}));

  const rail = root.querySelector<HTMLElement>('.handset-rail')!;
  root.querySelectorAll<HTMLElement>('[data-slide]').forEach(button=>button.addEventListener('click',()=>{
    const step = rail.children[1].getBoundingClientRect().left-rail.children[0].getBoundingClientRect().left;
    rail.scrollBy({left:step*Number(button.dataset.slide),behavior:motion.matches?'smooth':'instant'});
  },{signal}));
  let startX=0, startScroll=0, active=false, dragged=false;
  rail.addEventListener('dragstart',event=>event.preventDefault(),{signal});
  rail.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='mouse'||event.button!==0)return;
    active=true;dragged=false;startX=event.clientX;startScroll=rail.scrollLeft;
  },{signal});
  rail.addEventListener('pointermove',event=>{
    if(!active)return;
    const dx=event.clientX-startX;
    if(Math.abs(dx)>5 && !dragged){dragged=true;rail.setPointerCapture(event.pointerId);}
    if(dragged)rail.scrollLeft=startScroll-dx;
  },{signal});
  window.addEventListener('pointerup',()=>{active=false;},{signal});
  rail.addEventListener('click',event=>{if(dragged){event.preventDefault();event.stopImmediatePropagation();dragged=false;}},{signal,capture:true});
  root.querySelectorAll<HTMLElement>('.gift-leaf').forEach(leaf=>{
    const front=leaf.querySelector<HTMLButtonElement>('.gift-face')!;
    const back=leaf.querySelector<HTMLElement>('.gift-back')!;
    const close=leaf.querySelector<HTMLButtonElement>('.flip-back')!;
    function flip(open:boolean){
      leaf.classList.toggle('flipped',open);
      front.setAttribute('aria-expanded',String(open));
      front.inert=open;back.inert=!open;
      (open?close:front).focus({preventScroll:true});
    }
    front.addEventListener('click',()=>flip(true),{signal});
    close.addEventListener('click',()=>flip(false),{signal});
  });
  root.querySelectorAll<HTMLElement>('.gift-leaf,.desk-tile').forEach(tile=>{
    tile.addEventListener('pointermove',e=>{
      if(!motion.matches || e.pointerType!=='mouse')return;
      const r=tile.getBoundingClientRect();
      tile.style.setProperty('--tilt-x',((.5-(e.clientY-r.top)/r.height)*6)+'deg');
      tile.style.setProperty('--tilt-y',(((e.clientX-r.left)/r.width-.5)*9)+'deg');
    },{signal});
    tile.addEventListener('pointerleave',()=>{tile.style.removeProperty('--tilt-x');tile.style.removeProperty('--tilt-y');},{signal});
  });

  const pause=root.querySelector<HTMLButtonElement>('.band-control')!;
  const bands=root.querySelector<HTMLElement>('.brand-bands')!;
  pause.addEventListener('click',()=>{
    const paused=bands.classList.toggle('paused');
    pause.setAttribute('aria-pressed',String(paused));
    pause.textContent=paused?'Resume brand scroll':'Pause brand scroll';
  },{signal});

  const mark=root.querySelector('.closing-mark')!;
  const markObserver=new IntersectionObserver(([entry])=>mark.classList.toggle('in-view',entry.isIntersecting),{threshold:.65});
  markObserver.observe(mark);
  let stopMotion: (()=>void) | undefined;
  let version=0;
  async function configureMotion(){
    const current=++version;
    stopMotion?.();stopMotion=undefined;
    if(!motion.matches || signal.aborted)return;
    const [{gsap},{ScrollTrigger}]=await Promise.all([import('gsap'),import('gsap/ScrollTrigger')]);
    if(signal.aborted || current!==version)return;
    gsap.registerPlugin(ScrollTrigger);
    pinned=desktop.matches;
    sequence.classList.toggle('is-pinned',pinned);
    const context=gsap.context(()=>{
      gsap.fromTo('.manifesto h2 span',{opacity:.2},{opacity:1,stagger:.12,ease:'none',scrollTrigger:{trigger:'.manifesto',start:'top 80%',end:'center 40%',scrub:true}});
      gsap.fromTo('.gift-fan',{'--fan':.1},{'--fan':1,ease:'none',scrollTrigger:{trigger:'.gift-fan',start:'top bottom',end:'center center',scrub:true}});
      root!.querySelectorAll<HTMLElement>('[data-count]').forEach(node=>{
        const end=Number(node.dataset.count);
        ScrollTrigger.create({trigger:node,start:'top 93%',once:true,onEnter:()=>{
          gsap.fromTo(node,{textContent:0},{textContent:end,snap:{textContent:1},duration:1.15,ease:'power2.out',onComplete:()=>{node.textContent=String(end);}});
        }});
      });
      if(pinned)ScrollTrigger.create({trigger:sequence,start:'top top',end:'bottom bottom',onUpdate:self=>{
        const progress=self.progress*models.length;
        showModel(Math.min(models.length-1,Math.floor(progress)));
        sequence.style.setProperty('--turn',(progress%1*22-11)+'deg');
      }});
    },root);
    let engine: import('lenis').default | undefined;
    stopMotion=()=>{
      engine?.destroy();context.revert();pinned=false;sequence.classList.remove('is-pinned');
      root!.querySelectorAll<HTMLElement>('[data-count]').forEach(node=>{gsap.killTweensOf(node);node.textContent=node.dataset.count!;});
    };
    if(desktop.matches && navigator.maxTouchPoints===0){
      const {default:Lenis}=await import('lenis');
      if(signal.aborted || current!==version)return;
      engine=new Lenis({autoRaf:true, duration:.85, prevent:el=>Boolean(el.closest('dialog,[role="dialog"],select,input,.handset-rail,.gift-fan'))});
      engine.on('scroll', ScrollTrigger.update);
    }
    ScrollTrigger.refresh();
  }
  // Defer scroll libraries until the reader approaches the first chapter.
  const observer=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return;
    observer.disconnect();
    void configureMotion();
    motion.addEventListener('change',configureMotion,{signal});
    desktop.addEventListener('change',configureMotion,{signal});
  },{rootMargin:'120px'});
  observer.observe(root);
  document.addEventListener('astro:before-swap',()=>{controller.abort();observer.disconnect();markObserver.disconnect();stopMotion?.();},{once:true});
}
