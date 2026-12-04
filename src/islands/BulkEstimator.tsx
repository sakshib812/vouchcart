import { useState } from 'react';

interface Option { name: string; amounts: number[] }
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export default function BulkEstimator({ brands, whatsapp }: { brands: Option[]; whatsapp: string }) {
  const [brandIndex, selectBrand] = useState(0);
  const [amountIndex, selectAmount] = useState(0);
  const [quantity, setQuantity] = useState('120');
  const brand = brands[brandIndex];
  const amount = brand.amounts[amountIndex];
  const count = Number(quantity);
  const valid = Number.isSafeInteger(count) && count > 0 && Number.isSafeInteger(count * amount);
  const total = valid ? rupees.format(count * amount) : '—';
  const message = `Hello Vouchcart, please quote for ${count} × ${brand.name} gift cards at ${rupees.format(amount)} each (face value ${total}).`;
  return <div className="bulk-form">
    <label>Gift card brand<select value={brandIndex} onChange={e => { selectBrand(Number(e.target.value)); selectAmount(0); }}>
      {brands.map((b,i) => <option key={i} value={i}>{b.name}</option>)}
    </select></label>
    <label>Value per card <strong>{rupees.format(amount)}</strong>
      <input type="range" min={0} max={brand.amounts.length-1} step={1} value={amountIndex} disabled={brand.amounts.length===1}
        aria-valuetext={rupees.format(amount)} onChange={e=>selectAmount(Number(e.target.value))}/>
    </label>
    <label htmlFor="bulk-count">Number of cards</label>
    <div className="stepper"><button type="button" aria-label="Decrease quantity" disabled={count<=1} onClick={()=>setQuantity(String(Math.max(1,count-1)))}>−</button>
      <input id="bulk-count" type="number" inputMode="numeric" min="1" step="1" required value={quantity} onChange={e=>setQuantity(e.target.value)} aria-invalid={!valid}/>
      <button type="button" aria-label="Increase quantity" onClick={()=>setQuantity(String(Math.max(1,Math.floor(count||0)+1)))}>+</button></div>
    <div className="bulk-total" aria-live="polite"><span>{valid ? `${count.toLocaleString('en-IN')} cards · ${rupees.format(amount)} each` : 'Enter a positive whole number of cards.'}</span><output key={total}>{total}</output></div>
    <a className="bracket filled" aria-disabled={!valid} href={valid ? 'https://wa.me/'+whatsapp+'?text='+encodeURIComponent(message) : undefined}><i aria-hidden="true"/><span>Request quote on WhatsApp</span></a>
  </div>;
}
