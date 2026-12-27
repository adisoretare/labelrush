/* The same purchase builds the inputs for the Python worker and the offline ZIP. */
(() => {
 const dataVersion='v2';
 const prices={0:0,10:3,50:6,200:9};
 const count=n=>n.toString(2).split('1').length-1;
 const key=v=>[v.mask,v.pack||0,v.channels||0].join('-');
 const market=id=>window.Market[id];
 const sensors=(id,v)=>market(id).sensors.filter((_,k)=>v.channels&(1<<k));
 const rows=v=>2+count(v.mask)+(v.pack||0);
 const features=(id,v)=>['x','y',...sensors(id,v).map(s=>s.key)];
 const cost=(id,v)=>2*count(v.mask)+prices[v.pack||0]+sensors(id,v).reduce((a,s)=>a+s.price,0);
 const allowed=(id,old,next)=>Number.isInteger(next.mask)&&next.mask>=0&&next.mask<4096&&(next.mask&old.mask)===old.mask&&
   [0,10,50,200].includes(next.pack)&&next.pack>=old.pack&&Number.isInteger(next.channels)&&next.channels>=0&&next.channels<8&&
   (next.channels&old.channels)===old.channels&&cost(id,next)<=12;
 function create(d,snapshot,name,code){
  const {id}=d,{pool}=market(id),paid=sensors(id,snapshot),pack=snapshot.pack||0;
  const row=([x,y,label],index,ref,training=false)=>{
   const item={id:ref,x,y};
   for(const sensor of paid)item[sensor.key]=sensor.values[index];
   if(training)item.label=label;
   return item;
  };
  const n=2+d.probes.length,evalStart=n+pool.length;
  const seeds=d.free.map((z,i)=>row(z,i,'S'+(i+1),true));
  const probes=d.probes.flatMap((z,i)=>snapshot.mask&(1<<i)?[row(z,i+2,'P'+String(i+1).padStart(2,'0'),true)]:[]);
  const batch=pool.slice(0,pack).map((z,i)=>row(z,n+i,'B'+String(i+1).padStart(3,'0'),true));
  // IDs match across attempts on the same inputs, never across campaign editions.
  const purchaseKey=key(snapshot);
  const split=(a,start,tag)=>a.map((z,i)=>row(z,start+i,[dataVersion,id,purchaseKey,tag+String(i+1).padStart(3,'0')].join('-')));
  return {id,name,dataVersion,purchaseKey,classes:d.labels,seeds,purchased:[...probes,...batch],features:features(id,snapshot),packSize:pack,
   validation:split(d.validation,evalStart,'V'),test:split(d.test,evalStart+d.validation.length,'T'),
   budget:12,remaining:12-cost(id,snapshot),target:d.target/100,code};
 }
 function arrays(payload){
  const {features,seeds,purchased,validation,test}=payload,xy=z=>features.map(k=>z[k]);
  return {features,train:[...seeds,...purchased].map(z=>[...xy(z),z.label]),validation:validation.map(xy),test:test.map(xy)}
 }
 window.Catalog=Object.freeze({dataVersion,prices,market,sensors,key,rows,features,cost,allowed,create,arrays});
})();
