import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';

const Scene = lazy(() => import('./ArrivalScene'));
const names = ['Titanium smartphone and floating gift cards', 'Forest and champagne gift card deck', 'Polished gold utility bolt'];

class StageBoundary extends Component<{children: ReactNode; onFail: () => void}, {failed:boolean}> {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function Hero3DStage() {
  const stage = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState(0);
  const [visible,setVisible] = useState(false);
  const [enabled,setEnabled] = useState(false);
  const [ready,setReady] = useState(false);
  useEffect(() => {
    const root = stage.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const preference = () => {
      const device = navigator as Navigator & {connection?:{saveData:boolean}; deviceMemory?:number};
      setEnabled(!motion.matches && !device.connection?.saveData && (device.deviceMemory ?? 8) > 2);
      setReady(false);
    };
    preference();
    motion.addEventListener('change',preference);
    let inView = false;
    const visibility = () => setVisible(inView && !document.hidden);
    const observe = new IntersectionObserver(([entry]) => {inView = entry.isIntersecting; visibility();});
    observe.observe(root);
    document.addEventListener('visibilitychange',visibility);
    return () => { observe.disconnect(); motion.removeEventListener('change',preference); document.removeEventListener('visibilitychange',visibility); };
  }, []);
  useEffect(() => {
    if (!visible || !enabled) return;
    const timer = window.setInterval(() => setMode(value => (value + 1) % names.length), 4500);
    return () => window.clearInterval(timer);
  }, [visible, enabled]);
  useEffect(() => {
    const label = stage.current?.closest('.arrival')?.querySelector('[data-object]');
    if (label) label.textContent = ['Smartphone', 'Gift Card', 'Utility Bolt'][mode];
  },[mode]);
  const [started,setStarted] = useState(false);
  useEffect(()=>{ if(enabled && visible) setStarted(true); },[enabled,visible]);
  return <div ref={stage} className="arrival-stage" role="img" aria-label={names[mode]}>
    <div aria-hidden="true" className={'arrival-poster mode-'+mode + (ready && enabled ? ' is-ready' : '')}>
      {['gold','titanium','forest','bolt'].map(asset=><img key={asset} alt="" className={'prop-'+asset} src={'/images/arrival/'+asset+'.svg'} />)}
    </div>
    {enabled && started && <StageBoundary onFail={()=>setReady(false)}><Suspense fallback={null}><Scene mode={mode} visible={visible} onReady={()=>setReady(true)} /></Suspense></StageBoundary>}
  </div>;
}
