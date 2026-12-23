export const day=(ago=0)=>{
  const d=new Date();
  d.setDate(d.getDate()-ago);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
};
export const priceFor=(p,q)=>Math.round(p.price*q*(q>=p.threshold?100-p.discount:100))/100;
export function sample(){
  const clients=[
    ['Aster Retail','Riya Kapoor','Mumbai'],['Northstar Labs','Arun Shah','Delhi'],['Olive Studio','Meera Patel','Pune'],
    ['Cedar Trading','Tara Singh','Chennai'],['Bloom Works','Ira Jain','Jaipur'],['Orbit Digital','Dev Roy','Bengaluru']
  ].map(([name,contact,address],id)=>({id,name,contact,address,phone:'',email:'',notes:''}));
  const products=[
    ['Amazon Pay','₹1,000',980,1880],['Flipkart','₹500',485,95],['Swiggy','₹500',470,1440],['Myntra','₹2,000',1900,540],
    ['Apple iPhone 16','128 GB · Black',58900,21],['Samsung Galaxy S24','256 GB · Grey',48500,3],
    ['OnePlus 13R','256 GB · Black',38990,14],['Google Pixel 9','128 GB · Green',42000,9]
  ].map(([name,variant,price,stock],id)=>({id,name,variant,price,stock,kind:id<4?'gift':'phone',min:id<4?10:1,low:id<4?100:5,threshold:id<4?100:10,discount:2}));
  const orders=[];
  for(let i=0;i<34;i++){
    const p=products[[4,0,1,5,3,6,2,7][i%8]];
    const qty=p.kind==='gift'?[30,80,50,110,45,20,70][i%7]:1+(i%3);
    const total=priceFor(p,qty);
    orders.push({id:1086-i,client:(i+Math.floor(i/5))%clients.length,product:p.id,qty,total,
      paid:i===0||i===3?0:i===2?total/2:total,status:i<4?['Pending','Processing','Processing','Pending'][i]:'Completed',
      date:day(Math.floor(i*.85)),label:p.name+' · '+p.variant});
  }
  return {clients,products,orders};
}
