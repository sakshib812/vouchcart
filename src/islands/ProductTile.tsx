import type { GiftCard, Phone } from '../data/catalog';
import { ArrowUpRight } from 'lucide-react';

export default function ProductTile({item,quick=false}:{item:GiftCard|Phone;quick?:boolean}){
  const phone='model' in item;
  const name=phone?item.model:item.name;
  const info=phone?item.brand+(item.is5G?' · 5G':''):item.amounts.length?'From ₹'+Math.min(...item.amounts).toLocaleString('en-IN'):'Ask for values';
  const detail=phone?{type:'mobile',brand:item.brand,title:item.brand+' '+name}:{type:'voucher',brand:name,title:name};
  return <article className="tile" data-entry={item.id}>
    <a className="entry-link" href={(phone?'/mobile/':'/gift-cards/')+item.slug}>
      <div className={phone?'handset':'voucher'}><img src={item.image} alt="" loading="lazy" width="180" height="128"/></div>
      <h3>{name}</h3>
      <small>{info}</small>
      {!quick && <ArrowUpRight size={16}/>}
    </a>
    {quick && <button aria-label={'Enquire about '+name} onClick={()=>window.dispatchEvent(new CustomEvent('vouchcart:enquire',{detail}))}>Enquire <ArrowUpRight size={14}/></button>}
  </article>
}
