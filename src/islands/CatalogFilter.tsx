import { useLayoutEffect, useRef, useState } from 'react';
import type { GiftCard, GiftCardCategory, Phone } from '../data/catalog';

interface Props {
  mode: 'mobile' | 'gift-cards';
  phones?: Phone[];
  giftCards?: GiftCard[];
  categories?: GiftCardCategory[];
}

function enquire(detail: {type: 'mobile' | 'voucher'; title: string; brand: string; variant?: string; denomination?: number}) {
  window.dispatchEvent(new CustomEvent('vouchcart:enquire', { detail }));
}

export default function CatalogFilter({ mode, phones = [], giftCards = [], categories = [] }: Props) {
  const mobile = mode === 'mobile';
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [fiveG, setFiveG] = useState(false);
  const [limit, setLimit] = useState(12);
  const term = query.trim().toLowerCase();
  const phoneResults = phones.filter(p => (!filter || p.brand === filter) && (!fiveG || p.is5G) && (p.brand+' '+p.model).toLowerCase().includes(term));
  const cardResults = giftCards.filter(c => (!filter || c.categorySlug === filter) && (c.name+' '+c.category).toLowerCase().includes(term));
  const count = mobile ? phoneResults.length : cardResults.length;
  const tabs = mobile ? [...new Set(phones.map(p=>p.brand))].map(brand=>({slug:brand,title:brand})) : categories;
  const type = mobile ? 'handsets' : 'gift cards';

  const grid = useRef<HTMLDivElement>(null);
  const previous = useRef(new Map<string, DOMRect>());
  function rememberPositions() {
    previous.current.clear();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    grid.current?.querySelectorAll<HTMLElement>('[data-entry]').forEach(el => {
      previous.current.set(el.dataset.entry!, el.getBoundingClientRect());
    });
  }
  useLayoutEffect(() => {
    if (!previous.current.size) return;
    grid.current?.querySelectorAll<HTMLElement>('[data-entry]').forEach(el => {
      const before = previous.current.get(el.dataset.entry!);
      const after = el.getBoundingClientRect();
      const from = before
        ? { transform: `translate(${before.left-after.left}px, ${before.top-after.top}px)` }
        : { opacity: 0, transform: 'translateY(6px)' };
      el.animate([from, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.16,1,.3,1)' });
    });
    previous.current.clear();
  }, [query, filter, fiveG]);
  function reset() {
    rememberPositions();
    setQuery(''); setFilter(''); setFiveG(false); setLimit(12);
  }
  return <div className={'catalogue catalogue-'+mode}>
    <div className="catalogue-tools" onChangeCapture={rememberPositions}>
      <div className="catalogue-search"><input type="search" aria-label={'Search '+type} placeholder={mobile ? 'Search a brand or handset' : 'Search a brand or category'} value={query} onChange={e=>{setQuery(e.target.value);setLimit(12);}}/>
        {mobile && <label><input type="checkbox" checked={fiveG} onChange={e=>{setFiveG(e.target.checked);setLimit(12);}}/>5G only</label>}
      </div>
      <div className="catalogue-tabs" role="group" aria-label={mobile ? 'Filter by brand' : 'Filter by category'}>
        {[{slug:'',title:mobile?'All brands':'All categories'},...tabs].map(t=><button type="button" key={t.slug} aria-pressed={filter===t.slug} onClick={()=>{rememberPositions();setFilter(t.slug);setLimit(12);}}>{t.title}</button>)}
      </div>
    </div>
    <div className="catalogue-status"><p aria-live="polite">{Math.min(count,limit)} of {count} {type}</p>
      {(query || filter || fiveG) && <button type="button" onClick={reset}>Clear filters</button>}</div>
    <div className="editorial-grid" ref={grid}>
      {mobile ? phoneResults.slice(0,limit).map(p=><article key={p.id} data-entry={p.id}>
        <a className="entry-link" href={'/mobile/'+p.slug}>
          <div className="handset-plate"><img src={p.image} alt={p.model} loading="lazy" width="400" height="320"/>
          {p.images?.[1] && <img className="alternate" src={p.images[1]} alt="" loading="lazy" width="400" height="320"/>}</div>
          <small>{p.brand}{p.is5G?' · 5G':''}</small><h3>{p.model}</h3>
          <p>{[...new Set(p.variants.map(v=>v.storage))].join(' / ')}</p>
        </a>
        <div className="entry-foot"><span>Price on request</span><button onClick={()=>enquire({type:'mobile',title:p.model,brand:p.brand,variant:p.variants[0]?.storage})} aria-label={'Enquire about '+p.model}>Enquire</button></div>
      </article>) : cardResults.slice(0,limit).map(c=><article key={c.id} data-entry={c.id}>
        <a className="entry-link" href={'/gift-cards/'+c.slug}>
          <div className="voucher-plate"><img src={c.voucherImage || c.image} alt={c.name} loading="lazy" width="400" height="238"/></div>
          <small>{c.category}</small><h3>{c.name}</h3>
        </a>
        <div className="entry-foot"><span>{c.amounts.length?'From ₹'+Math.min(...c.amounts).toLocaleString('en-IN'):'Ask for values'}</span>
        <button onClick={()=>enquire({type:'voucher',title:c.name,brand:c.name,denomination:c.amounts[0]})} aria-label={'Enquire about '+c.name}>Enquire</button></div>
      </article>)}
    </div>
    {count===0 && <p className="empty-catalogue">No matches. Try another brand or clear the filters.</p>}
    {count>limit && <button type="button" className="bracket filled catalogue-more" onClick={()=>setLimit(n=>n+12)}><i aria-hidden="true"/><span>Show more {type}</span></button>}
  </div>;
}
