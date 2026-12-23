import {day,priceFor,sample} from './records.js';
import {icon} from './icons.js';

const $=s=>document.querySelector(s);
const main=$('main'), dialog=$('dialog'), key='vc-workspace-1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=n=>n.toLocaleString('en-IN',{maximumFractionDigits:2});
const money=n=>'₹'+fmt(n);
const sum=(list,f)=>list.reduce((n,x)=>n+f(x),0);
const date=d=>new Date(d+'T12:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'});
const kindName={all:'All products',gift:'Gift cards',phone:'Smartphones'};
const pages={overview:'Overview',orders:'Orders',inventory:'Inventory',clients:'Clients',payments:'Payments',reports:'Reports',settings:'Settings',portal:'Client preview'};
const page=()=>Object.hasOwn(pages,location.hash.slice(1).split('?')[0])?location.hash.slice(1).split('?')[0]:'overview';
let db=sample(),kind='all',period=7,trend='orders',filter='',query='',account=0,timer;
function notify(text){
  $('#notice').textContent=text;
  clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',3300);
}
try{db=JSON.parse(localStorage.getItem(key))||db}catch{notify('Local data unavailable. Using sample records.')}
function save(next,message){
  try{localStorage.setItem(key,JSON.stringify(next))}
  catch{error('Cannot save in this browser. Check storage permissions.');return}
  db=next;dialog.close();render();notify(message);
}
window.addEventListener('storage',e=>{
  if(e.key!==key)return;
  dialog.close();db=JSON.parse(e.newValue)||sample();render();notify('Workspace refreshed from another tab.');
});
const client=id=>db.clients.find(c=>c.id===id);
const product=id=>db.products.find(p=>p.id===id);
const order=id=>db.orders.find(o=>o.id===id);
const matches=p=>kind==='all'||p.kind===kind;
const active=o=>o.status!=='Cancelled';
const due=o=>active(o)?Math.round((o.total-o.paid)*100)/100:0;
const payStatus=o=>!active(o)?'Cancelled':!due(o)?'Paid':o.paid?'Partial':'Unpaid';
const badge=s=>`<span class="pill ${s.replaceAll(' ','')}">${s}</span>`;
const action=(name,text,id='',style='secondary')=>`<button type="button" class="${style}" data-act="${name}" data-id="${id}">${text}</button>`;
const opt=(v,t,current)=>`<option value="${esc(v)}" ${String(current)===String(v)?'selected':''}>${esc(t)}</option>`;
const select=(id,items,current,label)=>`<select id="${id}" aria-label="${label}">${items.map(([v,t])=>opt(v,t,current)).join('')}</select>`;
const empty='<div class="empty">No matching records</div>';
function table(head,rows){
  return rows.length?`<div class="scroll"><table><thead><tr>${head.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((x,i)=>`<td data-label="${head[i]}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty;
}
function group(title,content,link=''){
  return `<section class="panel"><div class="panelhead"><h2>${title}</h2>${link}</div>${content}</section>`;
}
const item=(k,title,sub='')=>`<div class="item"><span class="glyph ${k}">${icon(k,17)}</span><div>${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</div></div>`;
const link=(to,label='View all')=>`<a class="more" href="#${to}">${label} ${icon('arrow',15)}</a>`;
function ordersTable(rows,preview=false){
  return table(['Order','Client','Product','Qty','Amount','Payment','Status'],rows.map(o=>[
    preview?'VC-'+o.id:action('order','VC-'+o.id,o.id,'text'),esc(client(o.client).name),
    item(product(o.product).kind,o.label),fmt(o.qty),money(o.total),badge(payStatus(o)),badge(o.status)
  ]));
}
function metrics(values){
  return '<div class="metrics">'+values.map(([ic,label,value,target,hint])=>`<a href="#${target}"><div><span class="glyph ${ic}">${icon(ic)}</span>${label}</div><strong>${value}</strong>${hint?`<small>${hint}</small>`: ''}</a>`).join('')+'</div>';
}
function chart(rows){
  const n=period===7?7:10,step=period/n;
  const count=trend==='orders';
  const buckets=Array.from({length:n},(_,i)=>{
    const start=day(period-1-i*step),end=day(period-(i+1)*step);
    const data=rows.filter(o=>o.date>=start&&o.date<=end);
    const total=k=>sum(data.filter(o=>product(o.product).kind===k),o=>count?1:o.total);
    return {start,end,gift:total('gift'),phone:total('phone')};
  });
  const max=Math.max(1,...buckets.map(b=>b.gift+b.phone));
  const unit=count?1:max>100000?100000:max>1000?1000:1;
  const ceiling=Math.ceil(max/(4*unit))*4*unit;
  const label=n=>count?fmt(n):n?'₹'+fmt(n/unit)+(unit===100000?'L':unit===1000?'k':''):'0';
  const keys=['gift','phone'].filter(k=>kind==='all'||k===kind);
  const legend=keys.map(k=>`<span class="${k}">${kindName[k]}</span>`).join('');
  const format=count?fmt:money;
  return group('Order trend',`<div class="legend">${legend}
    ${select('trend',[['orders','Orders'],['revenue','Revenue']],trend,'Trend metric')}</div>
    <div class="chart">${[0,1,2,3,4].map(i=>`<div class="line" style="bottom:${i*25}%"><span>${label(ceiling*i/4)}</span></div>`).join('')}
    ${buckets.map(b=>{
      const range=date(b.start)+(step>1?' – '+date(b.end):'');
      const detail=keys.map(k=>kindName[k]+' '+format(b[k]));
      return `<div class="bar" tabindex="0" aria-label="${range}, ${detail.join(', ')}"><i style="height:${100*b.gift/ceiling}%"></i><i style="height:${100*b.phone/ceiling}%"></i><small>${date(b.start)}</small><aside>${range}<br>${detail.join('<br>')}</aside></div>`;
    }).join('')}</div>`,select('period',[[7,'Last 7 days'],[30,'Last 30 days']],period,'Chart period'));
}
function summary(valid,products,low,unpaid){
  const completed=valid.filter(o=>o.status==='Completed');
  const pending=valid.filter(o=>o.status==='Pending');
  const buyers=new Set(valid.map(o=>o.client)).size;
  const percent=n=>valid.length?Math.round(n*100/valid.length)+'%':'0%';
  const units=sum(products,p=>p.stock);
  const variants=products.length;
  return metrics([
    ['clients','Total clients',fmt(db.clients.length),'clients',fmt(buyers)+' with orders in view'],
    ['orders','Total orders',fmt(valid.length),'orders?Active',fmt(valid.length-completed.length-pending.length)+' processing'],
    ['check','Completed',fmt(completed.length),'orders?Completed',percent(completed.length)+' completion rate'],
    ['clock','Pending orders',fmt(pending.length),'orders?Pending',percent(pending.length)+' of orders'],
    ['rupee','Total revenue',money(sum(completed,o=>o.total)),'orders?Completed','Completed order value'],
    ['inventory','Available stock',fmt(units),'inventory','Across '+variants+(variants===1?' variant':' variants')],
    ['alert','Low stock alerts',fmt(low.length),'inventory?Low%20stock',low.length?'At or below reorder level':'All above reorder level'],
    ['payments','Outstanding',money(sum(valid,due)),'payments?Due',unpaid.length+(unpaid.length===1?' order due':' orders due')]
  ]);
}
function topSellers(ranked){
  const title=kind==='gift'?'Top selling cards':kind==='phone'?'Top selling phones':'Top selling products';
  const lines=ranked.filter(r=>r.count).slice(0,4).map(({p,count,total})=>
    `<div class="seller">${item(p.kind,p.name,count+(count===1?' order':' orders')+' · '+p.variant)}<b>${money(total)}</b></div>`).join('');
  return group(title,`<p class="rank-note">By completed value · Last ${period} days</p>${lines||'<div class="empty">No completed sales in this period</div>'}`,link('reports'));
}
function dashboard(rows,products){
  const valid=rows.filter(active);
  const recent=valid.filter(o=>o.date>=day(period-1)&&o.date<=day());
  const low=products.filter(p=>p.stock<=p.low);
  const open=valid.filter(o=>o.status!=='Completed');
  const unpaid=valid.filter(due);
  const review=(act,ic,label,count,hint)=>action(act,item(ic,label,hint)+'<b>'+count+'</b>'+icon('right',16),'','review');
  const attention=group('Needs attention',
    review('open','clock','Open orders',open.length,'Pending or processing')+
    review('unpaid','payments','Payment due',unpaid.length,money(sum(valid,due))+' outstanding')+
    review('low','inventory','Low stock',low.length,'At or below reorder level'));
  const ranked=products.map(p=>{
    const lines=recent.filter(o=>o.product===p.id);
    const sales=lines.filter(o=>o.status==='Completed');
    return {p,lines,count:sales.length,total:sum(sales,o=>o.total)};
  }).sort((a,b)=>b.total-a.total);
  const completed=valid.filter(o=>o.status==='Completed');
  const chartData=trend==='orders'?valid:completed;
  if(page()==='reports'){
    const breakdown=ranked.map(({p,lines,total})=>[item(p.kind,p.name,p.variant),lines.length,fmt(sum(lines,o=>o.qty)),money(sum(lines,o=>o.total)),money(total),money(sum(lines,o=>o.paid)),money(sum(lines,due))]);
    return metrics([['rupee','Order value',money(sum(valid,o=>o.total)),'orders?Active'],['orders','Orders',valid.length,'orders?Active'],['payments','Outstanding',money(sum(valid,due)),'payments?Due'],['clients','Buying clients',new Set(valid.map(o=>o.client)).size,'clients']])+
      `<div class="split">${chart(chartData)}${attention}</div>`+
      group('Product breakdown · '+period+' days',table(['Variant','Orders','Units','Value','Revenue','Received','Due'],breakdown),action('export',icon('download',15)+' CSV'));
  }
  return summary(valid,products,low,unpaid)+
    `<div class="split dashboard">${chart(chartData)}${topSellers(ranked)}</div>`+
    group('Recent orders',ordersTable(rows.slice(0,5)),link('orders'))+
    `<div class="attention">${attention}</div>`;
}
const filters={orders:['Active','Pending','Processing','Completed','Cancelled','Open'],payments:['Unpaid','Partial','Paid','Due'],inventory:['Low stock','In stock']};
function list(rows,products){
  const has=(...parts)=>parts.join(' ').toLowerCase().includes(query.trim().toLowerCase());
  rows=rows.filter(o=>has('VC-'+o.id,client(o.client).name,o.label));
  if(page()==='orders')return ordersTable(rows.filter(o=>!filter||(filter==='Active'?active(o):filter==='Open'?active(o)&&o.status!=='Completed':o.status===filter)));
  if(page()==='payments')return table(['Order','Client','Order date','Amount','Received','Due','Payment'],rows.filter(o=>active(o)&&(!filter||(filter==='Due'?due(o):payStatus(o)===filter))).map(o=>[action('order','VC-'+o.id,o.id,'text'),esc(client(o.client).name),date(o.date),money(o.total),money(o.paid),money(due(o)),badge(payStatus(o))]));
  if(page()==='inventory')return table(['Product / variant','Available','Minimum','Unit price','Bulk discount','Stock',''],products.filter(p=>has(p.name,p.variant)&&(!filter||(filter==='Low stock'?p.stock<=p.low:p.stock>p.low))).map(p=>[item(p.kind,p.name,p.variant),fmt(p.stock),fmt(p.min),money(p.price),p.discount?p.discount+'% at '+fmt(p.threshold)+'+':'—',badge(p.stock<=p.low?'Low stock':'In stock'),action('product','Edit',p.id)]));
  return table(['Business','Contact','Phone','Orders','Order value','Due',''],db.clients.filter(c=>has(c.name,c.contact,c.email,c.phone,c.address)).map(c=>{
    const history=db.orders.filter(o=>active(o)&&o.client===c.id);
    return [item('clients',c.name,c.address),esc(c.contact),esc(c.phone)||'—',history.length,money(sum(history,o=>o.total)),money(sum(history,due)),action('client','Manage',c.id)];
  }));
}
function render(){
  const route=page();
  const products=db.products.filter(matches),rows=db.orders.filter(o=>matches(product(o.product)));
  const titles={overview:'All-time totals · Excludes cancelled orders',reports:'All-time totals · Chart and breakdown use the selected period',clients:'Business contacts and order history',inventory:'Stock and pricing by variant',orders:'Select an order number to manage it',payments:'Select an order number to record a payment',portal:'See the catalogue as a business client',settings:'Local workspace preferences'};
  document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+route?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  document.title=pages[route]+' · Vouchcart CRM';
  $('header .primary').hidden=route==='portal';
  const tabs=['clients','settings'].includes(route)?'':`<div class="tabs">${Object.entries(kindName).map(([k,v])=>`<button data-act="kind" data-id="${k}" aria-pressed="${k===kind}">${v}</button>`).join('')}</div>`;
  let html=`<div class="heading"><div><h1>${pages[route]}</h1><p>${titles[route]}</p></div>${tabs}</div>`;
  if(['overview','reports'].includes(route))html+=dashboard(rows,products);
  else if(route==='settings')html+=group('Demo data',`<div class="pad"><p>This prototype stores records only in this browser. Use fictional data. Reset replaces all local changes with sample records.</p>${action('reset','Reset sample data')}</div>`);
  else if(route==='portal'){
    html+=group('Business account',`<div class="catalog">${products.map(p=>`<article>${item(p.kind,p.name,p.variant)}<strong>${money(p.price)}</strong><p>Minimum ${p.min} · ${fmt(p.stock)} available</p>${p.stock>=p.min?action('buy','Preview order',p.id):badge('Low stock')}</article>`).join('')}</div>`,select('account',db.clients.map(c=>[c.id,c.name]),account,'Preview client'))+group('Account orders',ordersTable(rows.filter(o=>o.client===account),true));
  }else{
    const controls=(route==='clients'?action('client',icon('plus',15)+' Add client'):route==='inventory'?action('product',icon('plus',15)+' Add variant'):'');
    html+=`<section class="panel"><div class="tools"><input id="query" type="search" aria-label="Filter records" placeholder="Search ${route}" value="${esc(query)}">${filters[route]?select('filter',[['','All statuses'],...filters[route].map(f=>[f,f])],filter,'Status'):''}${controls}${action('export',icon('download',15)+' CSV')}</div><div id="list">${list(rows,products)}</div></section>`;
  }
  main.innerHTML=html;
}

function modal(title,body,submit='',handler=null){
  dialog.innerHTML=`<div class="panelhead"><h2 id="dialog-title">${esc(title)}</h2><button aria-label="Close" data-act="close">${icon('close')}</button></div>
    <form>${body}<p role="alert"></p>${submit?`<footer><button type="button" data-act="close">Cancel</button><button class="primary">${submit}</button></footer>`:''}</form>`;
  const form=dialog.querySelector('form');
  form.onsubmit=e=>{e.preventDefault();handler?.(Object.fromEntries(new FormData(form)))};
  if(!dialog.open)dialog.showModal();
  return form;
}
function error(text){dialog.querySelector('[role=alert]').textContent=text}
const input=(label,name,value='',type='text',attr='required')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attr}></label>`;
const num=(label,name,value,min=0,max=9999999,step=1)=>input(label,name,value,'number',`min="${min}" max="${max}" step="${step}" required`);
const fields=(...parts)=>'<div class="fields">'+parts.join('')+'</div>';
function editClient(c){
  const past=c?db.orders.filter(o=>o.client===c.id):[];
  modal(c?'Manage client':'Add client',
    input('Business name','name',c?.name)+fields(input('Contact person','contact',c?.contact),input('Phone','phone',c?.phone,'tel','maxlength="20"'))+
    input('Email','email',c?.email,'email','')+input('Billing address','address',c?.address,'text','')+
    `<label>Notes<textarea name="notes">${esc(c?.notes)}</textarea></label>`+
    (past.length?'<h3>Order history</h3>'+past.map(o=>`<p>VC-${o.id} · ${esc(o.label)} · ${money(o.total)} · ${o.status}</p>`).join(''):''),
    'Save client',data=>{
      data.name=data.name.trim();data.contact=data.contact.trim();
      if(!data.name||!data.contact)return error('Enter a business and contact name.');
      if(db.clients.some(x=>x!==c&&x.name.toLowerCase()===data.name.toLowerCase()))return error('This business already exists.');
      const record={...data,id:c?.id??db.clients.length};
      const clients=c?db.clients.map(x=>x===c?record:x):[...db.clients,record];
      save({...db,clients},'Client saved.');
    });
}
function editProduct(p){
  const type=p?.kind??(kind==='phone'?'phone':'gift');
  const form=modal(p?'Edit variant':'Add variant',
    '<label>Product type'+select('type',[['gift','Gift card'],['phone','Smartphone']],type,'Product type')+'</label>'+
    input('Brand or phone model','name',p?.name)+input('Variant','variant',p?.variant)+
    fields(num('Unit price (₹)','price',p?.price??'',0.01,10000000,.01),num('Available stock','stock',p?.stock??0),
      num('Minimum quantity','min',p?.min??1,1),num('Low stock at','low',p?.low??5),
      num('Bulk quantity','threshold',p?.threshold??10,1),num('Discount (%)','discount',p?.discount??0,0,99,.01)),
    'Save variant',data=>{
      const record={id:p?.id??db.products.length,kind:$('#type').value,name:data.name.trim(),variant:data.variant.trim()};
      for(const key of ['stock','low','min','price','discount','threshold'])record[key]=Number(data[key]);
      if(record.kind==='gift'&&!/^₹?\s*[0-9,]+(?:\.\d{1,2})?$/.test(record.variant))return error('Enter a numeric gift card value such as ₹1,000.');
      if(record.kind==='gift'){
        const face=Number(record.variant.replace(/[₹,\s]/g,''));
        if(!face||!Number.isFinite(face))return error('Enter a positive gift card value.');
        record.variant=money(face);
      }
      if(!record.name||!record.variant)return error('Enter the product and variant.');
      if(record.discount&&record.threshold<record.min)return error('Bulk quantity must meet the minimum.');
      if(db.products.some(x=>x!==p&&x.kind===record.kind&&x.name.toLowerCase()===record.name.toLowerCase()&&x.variant.toLowerCase()===record.variant.toLowerCase()))return error('This variant already exists.');
      kind='all';filter=query='';
      save({...db,products:p?db.products.map(x=>x===p?record:x):[...db.products,record]},'Inventory updated.');
    });
  const typeSelect=form.querySelector('#type');
  typeSelect.disabled=!!p;
  if(p&&db.orders.some(o=>o.product===p.id)){
    form.elements.namedItem('name').readOnly=true;
    form.elements.variant.readOnly=true;
  }
  function hint(){form.elements.variant.placeholder=typeSelect.value==='gift'?'e.g. ₹1,000':'e.g. 128 GB · Black'}
  typeSelect.onchange=hint;hint();
}
function createOrder(previewProduct){
  const products=previewProduct?[previewProduct]:db.products.filter(matches);
  if(!products.length)return notify('Add an inventory variant first.');
  const first=products[0];
  const form=modal(previewProduct?'Preview order':'New order',
    '<label>Client'+select('client',db.clients.map(c=>[c.id,c.name]),previewProduct?account:db.clients[0].id,'Client')+'</label>'+
    '<label>Product variant'+select('sku',products.map(p=>[p.id,p.name+' · '+p.variant]),first.id,'Product variant')+'</label>'+
    '<p id="terms"></p>'+num('Quantity','qty',first.min,1)+'<div id="price"></div>',
    previewProduct?'Place demo order':'Create order',data=>{
      const p=product(Number($('#sku').value)),qty=Number(data.qty);
      if(!Number.isInteger(qty)||qty<p.min||qty>p.stock)return error('Check minimum quantity and available stock.');
      const o={id:db.orders[0].id+1,client:Number($('#client').value),product:p.id,qty,total:priceFor(p,qty),paid:0,status:'Pending',date:day(),label:p.name+' · '+p.variant};
      query=filter='';
      save({...db,orders:[o,...db.orders],products:db.products.map(x=>x===p?{...p,stock:p.stock-qty}:x)},'VC-'+o.id+' created. Stock reserved.');
    });
  $('#client').disabled=!!previewProduct;
  const qty=form.elements.qty;
  function recalc(reset=false){
    const p=product(Number($('#sku').value));
    qty.min=p.min;qty.max=p.stock;
    if(reset)qty.value=p.min;
    const n=Math.max(0,Number(qty.value));
    $('#terms').textContent=fmt(p.stock)+' available · Minimum '+fmt(p.min)+(p.discount?' · '+p.discount+'% off at '+fmt(p.threshold)+'+':'');
    $('#price').innerHTML=`<p>${fmt(n)} × ${money(p.price)} · Discount ${money(n*p.price-priceFor(p,n))}</p><strong>${money(priceFor(p,n))}</strong>`;
    form.querySelector('footer .primary').disabled=p.stock<p.min;
    error(p.stock<p.min?'Insufficient stock for the minimum order.':'');
  }
  $('#sku').onchange=()=>recalc(true);qty.oninput=()=>recalc();recalc();
}
function manageOrder(o){
  const statuses=o.status==='Pending'?['Pending','Processing','Completed']:o.status==='Processing'?['Processing','Completed']:[o.status];
  if(!o.paid&&['Pending','Processing'].includes(o.status))statuses.push('Cancelled');
  const body=item(product(o.product).kind,o.label,client(o.client).name)+
    `<p>${date(o.date)} · ${fmt(o.qty)} units · ${money(o.total)}</p><p>Received ${money(o.paid)} · Due ${money(due(o))}</p>`;
  if(!active(o))return modal('VC-'+o.id+' · Cancelled',body);
  modal('VC-'+o.id,body+'<label>Order status'+select('status',statuses.map(s=>[s,s]),o.status,'Order status')+'</label>'+
    (due(o)?num('Additional payment (₹)','amount',0,0,due(o),.01):'')+
    '<p id="cancel-note"></p>','Save changes',data=>{
      const amount=Number(data.amount||0),status=$('#status').value;
      if(amount>due(o)||amount<0)return error('Enter an amount within the balance.');
      if(status==='Cancelled'&&(o.paid||amount))return error('Paid orders cannot be cancelled here.');
      const updated={...o,status,paid:Math.round((o.paid+amount)*100)/100};
      save({...db,orders:db.orders.map(x=>x===o?updated:x),products:db.products.map(p=>status==='Cancelled'&&p.id===o.product?{...p,stock:p.stock+o.qty}:p)},'Order updated.');
    });
  $('#status').onchange=()=>$('#cancel-note').textContent=$('#status').value==='Cancelled'?'Saving will restore reserved stock. Cancellation is final.':'';
}
function search(){
  modal('Search workspace','<input autofocus type="search" id="lookup" aria-label="Search" placeholder="Client, order number or product"><div id="matches"></div>');
  const options=[
    ...db.clients.map(c=>['client',c.id,c.name,c.contact]),
    ...db.products.map(p=>['product',p.id,p.name,p.variant]),
    ...db.orders.map(o=>['order',o.id,'VC-'+o.id,client(o.client).name+' · '+o.label])
  ];
  const lookup=$('#lookup');
  lookup.oninput=()=>{
    const term=lookup.value.toLowerCase().trim();
    $('#matches').innerHTML=options.filter(v=>v.join(' ').toLowerCase().includes(term)).map(([act,id,label,sub])=>action(act,esc(label)+'<small>'+esc(sub)+'</small>',id,'result')).join('')||empty;
  };
  lookup.oninput();lookup.focus();
}
function exportCSV(){
  const rows=Array.from(main.querySelectorAll('table tr'));
  if(rows.length<2)return notify('No rows to export.');
  const data=rows.map(row=>Array.from(row.cells).filter((_,i)=>row.closest('table').rows[0].cells[i].textContent).map(cell=>{
    const value=cell.innerText.replace(/\s+/g,' ').trim().replace(/^[=+@-]/,"'$&");
    return '"'+value.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF',data],{type:'text/csv'}));a.download=page()+'-'+day()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function navigate(route,status=''){
  location.hash=route+'?'+status;
}
const actions={
  kind:id=>{kind=id;render()},newOrder:()=>createOrder(),buy:id=>createOrder(product(+id)),
  client:id=>editClient(id===''?null:client(+id)),product:id=>editProduct(id===''?null:product(+id)),
  order:id=>manageOrder(order(+id)),close:()=>dialog.close(),export:exportCSV,
  open:()=>navigate('orders','Open'),unpaid:()=>navigate('payments','Due'),low:()=>navigate('inventory','Low stock'),
  reset:()=>modal('Replace local records?','<p>All changes made in this browser will be lost.</p>','Reset data',()=>{account=0;kind='all';save(sample(),'Sample data restored.')})
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(b){e.preventDefault();actions[b.dataset.act](b.dataset.id)}
  if(e.target.closest('nav a,.brand,#shade'))menu(false);
});
function menu(open){
  document.body.classList.toggle('nav-open',open);
  $('#menu').setAttribute('aria-expanded',String(open));
  $('#workspace').inert=open;
  if(open)$('#sidebar nav a').focus();
}
matchMedia('(max-width:1000px)').addEventListener('change',()=>menu(false));
$('#menu').onclick=()=>menu(true);
$('#search').onclick=search;
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('nav-open')){menu(false);$('#menu').focus()}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!dialog.open){e.preventDefault();search()}
});
main.oninput=e=>{
  if(e.target.id!=='query')return;
  query=e.target.value;
  $('#list').innerHTML=list(db.orders.filter(o=>matches(product(o.product))),db.products.filter(matches));
};
main.onchange=e=>{
  if(e.target.id==='filter')filter=e.target.value;
  if(e.target.id==='trend')trend=e.target.value;
  if(e.target.id==='period')period=Number(e.target.value);
  if(e.target.id==='account')account=Number(e.target.value);
  render();
};
function route(){
  const status=new URLSearchParams('status='+(location.hash.split('?')[1]||'')).get('status');
  filter=filters[page()]?.includes(status)?status:'';
  query='';dialog.close();menu(false);render();window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
route();
