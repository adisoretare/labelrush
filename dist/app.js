'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const shapes={
 play:'<path d="M7 4.5v15l12-7.5Z" fill="currentColor"/>',
 levels:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 book:'<path d="M12 6C9 3 5 4 2 4v15c3 0 7-1 10 2 3-3 7-2 10-2V4c-3 0-7-1-10 2Zm0 0v15"/>',
 reset:'<path d="M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2.2c-1.6 1-2 1.3-2 2.8m0 3h.01"/>',
 muted:'<path d="M11 4 5 9H2v6h3l6 5ZM16 9l6 6m0-6-6 6"/>',
 sound:'<path d="M11 4 5 9H2v6h3l6 5ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 coins:'<circle cx="9" cy="9" r="6.8"/><path d="M16 9a6.6 6.6 0 1 1-7 7M9 7v4"/>',
 coin:'<circle cx="12" cy="12" r="9.4"/><path d="m12 7-3 5 3 5 3-5Z" fill="currentColor" stroke="none"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 layers:'<path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 shrink:'<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
 data:'<ellipse cx="12" cy="5.6" rx="8.5" ry="3.3"/><path d="M3.5 5.6v12.8c0 4.3 17 4.3 17 0V5.6M3.5 12c0 4.3 17 4.3 17 0"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
 upload:'<path d="M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',
 chip:'<rect x="5" y="5" width="14" height="14" rx="3"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3M9 9h6v6H9z"/>',
 code:'<path d="m6 6-5 6 5 6M18 6l5 6-5 6M14 3l-4 18"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',
 flag:'<path d="M5 22V4m0 0c6-5 8 4 15-1v12c-7 5-9-4-15 1"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 trophy:'<path d="M6 3h12v5c0 10-12 10-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 16v4m-5 1h10"/>',
 bulb:'<path d="M9 17c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9ZM9 21h6m-3-4v-6m-2-2 2 2 2-2"/>'
};
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[k]+'</svg>'}
$$('[data-i]').forEach(n=>n.outerHTML=icon(n.dataset.i));
const glyphs={
 knn:'<circle cx="20" cy="20" r="13" stroke-dasharray="3 3" opacity=".8"/><path d="m12 13 8 7 8-3m-8 3-5 8"/><g fill="currentColor"><circle cx="20" cy="20" r="3.3"/><circle cx="12" cy="13" r="2"/><circle cx="28" cy="17" r="2"/><circle cx="15" cy="28" r="2"/><circle cx="33" cy="31" r="1.5"/><circle cx="6" cy="24" r="1.5"/><circle cx="26" cy="5" r="1.5"/></g>',
 tree:'<path d="M20 9v5H9v6m11-6h10v6m-21 5v4H4v4m5-4h5v4m16-8v4h-5v4m5-4h5v4"/><g fill="currentColor"><rect x="16" y="3" width="8" height="7" rx="2"/><rect x="6" y="19" width="6" height="6" rx="1"/><rect x="27" y="19" width="6" height="6" rx="1"/><path d="M2 33h4v4H2zm10 0h4v4h-4zm11 0h4v4h-4zm10 0h4v4h-4z"/></g>',
 logit:'<path d="M5 4v31h31" opacity=".65"/><path d="M6 29c22 0 6-22 29-22" stroke-width="2.6"/><path d="M5 18h31" stroke-dasharray="3 3" opacity=".7"/><g fill="currentColor"><circle cx="10" cy="25" r="1.3"/><circle cx="15" cy="30" r="1.3"/><circle cx="23" cy="8" r="1.3"/><circle cx="31" cy="12" r="1.3"/></g>'};
const types={knn:['K-Nearest Neighbors','Closest sample wins',1],tree:['Decision Tree','Splits the map into zones',2],logit:['Logistic Regression','Fits a straight boundary',3]};
const levels=[
 ['mars','Mars Ice Survey','Map the subsurface ice with as few samples as possible.',90,'Probe spots along the transition from ice to rock. Try sampling at different heights.','The ice boundary runs diagonally. Logistic regression can learn that tilt, but only if you give it points on both sides.'],
 ['ocean','Coral Reef Watch','Chart a winding reef hidden beneath the sea.',86,'Check how the reef depth changes across the coast.','The reef edge bends. A local rule like 1-NN can follow those changes when you spread samples along the coast.'],
 ['forest','Forest Habitat','Find separate pockets of wildlife in the valley.',70,'A single cluster of samples may miss a habitat across the river.','There are several disconnected habitats. A single straight line can miss them. Sample the gaps between patches too.'],
 ['factory','Factory Faults','Locate defects across the production floor.',87,'Look for long strips of defects that run along rows or columns.','A shallow decision tree divides the floor at horizontal and vertical thresholds. These cuts match the shape of the faulty areas.'],
 ['lunar','Lunar Signals','Trace rare signals across the lunar surface.',82,'Look for a second signal pocket. Test a quiet spot near each anomaly.','Anomalies occupy a small area. Balanced accuracy gives rare signals the same weight as common quiet areas. Labeling their edges limits false alarms.']
];
const modal=$('#modal'),cost=m=>types[m][2],modelName=m=>types[m]?.[0]||'Python model',fmt=n=>(n/100).toFixed(2).replace(/\.00$/,'')+'%',pad=n=>String(n).padStart(2,'0');
const key='lr.field.1';
function load(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
let params=null;
let save=load(),li=levels[save.active]?+save.active:0,d=null,r=null,layer=false,busy=false,timer,context,epoch=0,staged=null;
save.rounds=save.rounds||{};save.best=save.best||{};save.sound=save.sound===true;
function persist(){try{localStorage.setItem(key,JSON.stringify(save))}catch{}}
function fresh(){return {cash:12,mask:0,type:'knn',runs:[],final:null}}
const count=()=>r.mask.toString(2).split('1').length-1,has=i=>!!(r.mask&(1<<i)),last=()=>r.runs.at(-1),current=()=>last()&&last().mask===r.mask;
function tone(freq=500,dur=.1,delay=0){
 if(!save.sound)return;
 try{context ||= new AudioContext();if(context.state==='suspended')context.resume();const t=context.currentTime+delay,s=context.createOscillator(),v=context.createGain();s.type='sine';s.frequency.setValueAtTime(freq,t);s.frequency.exponentialRampToValueAtTime(freq*1.08,t+dur);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.06,t+.009);v.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(v);v.connect(context.destination);s.start(t);s.stop(t+dur+.02)}catch{}
}
function soundUI(){const el=$('#sound');el.innerHTML=icon(save.sound?'sound':'muted');el.title=save.sound?'Mute sounds':'Enable sounds';el.setAttribute('aria-label',el.title)}
function say(t){clearTimeout(timer);$('#toast').textContent=t;$('#toast').className='on';timer=setTimeout(()=>$('#toast').className='',2650)}
function button(action,text,cls='outline',ico=''){return '<button class="'+cls+'" data-do="'+action+'">'+(ico?icon(ico):'')+text+'</button>'}
function show(title,html){
 $('.inner').innerHTML='<div class="dlghead"><h2 id="modal-heading">'+title+'</h2><button class="icon" aria-label="Close" data-do="close">'+icon('close')+'</button></div>'+html;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function change(n){
 if(!levels[n])return;
 if(modal.open)modal.close();expand(false);li=n;let m=levels[li],id=m[0],ticket=++epoch;
 d=null;busy=false;layer=false;staged=null;
 save.active=n;r=save.rounds[id] ||= fresh();persist();
 $('#mission').textContent=m[1];$('#level').textContent='MISSION '+pad(li+1)+' / 05';$('#objective').textContent=m[2];$('#goal').textContent=m[3]+'%';
 document.title='Label Rush · '+m[1];$('#art').style.backgroundImage='url("./assets/'+id+'.webp")';$('#probes').replaceChildren();$('#surface').hidden=true;$('#map').classList.remove('pred');$('#main').setAttribute('aria-busy','true');$('.laser').hidden=true;
 const prep=document.createElement('script');
 prep.src='./data/'+id+'-params.js';
 prep.onerror=()=>{prep.remove();show('Models unavailable','<p>Open the complete game folder or check your connection.</p>'+button('retry','Load mission','primary wide'))};
 prep.onload=()=>{
 prep.remove();if(ticket!==epoch)return;
 params=window.LRParams;
 const sc=document.createElement('script');
 sc.src='./data/'+id+'.js';sc.onload=()=>{sc.remove();if(ticket!==epoch)return;
 if(window.LRData?.id!==id){change(n);return}
 d=window.LRData;if(!d.states[r.mask]||!types[r.type]||!Array.isArray(r.runs))r=save.rounds[id]=fresh();
 layer=!!current()||!!r.final?.custom;$('#main').removeAttribute('aria-busy');render();window.scrollTo(0,0)};
 sc.onerror=()=>{sc.remove();show('Map unavailable','<p>Open the complete game folder or check your connection and try again.</p><div class="modalactions">'+button('retry','Load mission','primary')+'</div>')};
 document.head.appendChild(sc);
 };document.head.appendChild(prep);
}
function expand(on){document.body.classList.toggle('big',on);$('#expand').innerHTML=icon(on?'shrink':'expand');$('#expand').setAttribute('aria-label',on?'Exit enlarged map':'Enlarge map');$('#expand').title=on?'Exit enlarged map':'Enlarge map'}
function setLayer(mode){
 layer=!!(mode&&(current()||r.final?.custom));$('#map').classList.toggle('pred',layer);$('#surface').hidden=!layer;
 for(let k of ['terrain','boundary'])$('[data-do='+k+']').setAttribute('aria-pressed',String((k==='boundary')===layer));
 if(r.final)$('#price').textContent=layer?'Rings = errors':'Survey complete';
 if(layer)paint();
}
function infer(model){
 return window.LRModel.predict(d,params,r.mask,model)
}
function predictRows(model,rows){
 const f=infer(model);
 return rows.map(([x,y])=>f(x,y));
}
function predictedScore(model,rows){
 return window.LRModel.evaluate(rows,predictRows(model,rows)).score;
}
function paint(){
 const cv=$('#surface'),w=900,h=600;
 cv.width=w;cv.height=h;
 const ctx=cv.getContext('2d');
 if(r.final?.custom){
  // A submitted CSV predicts only the test points. Do not invent a boundary between them.
  for(const [i,[x,y,t]] of d.test.entries()){
   const k=r.final.predictions[i],miss=k!==t;
   ctx.fillStyle=k?'#36e6ff':'#ff975f';
   ctx.strokeStyle='#10121b';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(w*x,h*y,miss?6:4,0,Math.PI*2);ctx.fill();ctx.stroke();
   if(miss){
    ctx.strokeStyle='#fff';ctx.lineWidth=2.8;
    ctx.beginPath();ctx.arc(w*x,h*y,9,0,Math.PI*2);ctx.stroke();
   }
  }
  cv.setAttribute('aria-label','Python predictions at 300 test locations. White rings indicate errors.');
  return;
 }
 const image=ctx.createImageData(w,h),pixels=image.data;
 const classify=infer(last().model);
 const strip=new Uint8Array(w);
 for(let y=0;y<h;y++){
  let previous=-1;
  for(let x=0;x<w;x++){
   const k=classify((x+.5)/w,(y+.5)/h),pos=(y*w+x)*4;
   if((x>0&&k!==previous)||(y>0&&strip[x]!==k)){
    pixels[pos]=255;pixels[pos+1]=253;pixels[pos+2]=239;pixels[pos+3]=255;
    if(x>0) pixels.fill(255,pos-4,pos);
    if(y>0) pixels.fill(255,pos-4*w,pos-4*w+4);
   }else{
    pixels[pos]=k?21:251;pixels[pos+1]=k?192:110;pixels[pos+2]=k?226:62;pixels[pos+3]=132;
   }
   strip[x]=k;previous=k;
  }
 }
 ctx.putImageData(image,0,0);
 if(r.final&&!r.final.custom){
  for(const [x,y,t] of d.test){
   if(classify(x,y)===t)continue;
   ctx.fillStyle='#181921';ctx.strokeStyle='#fff';ctx.lineWidth=1.5;
   ctx.beginPath();ctx.arc(w*x,h*y,3.8,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
 }
 cv.setAttribute('aria-label',modelName(last().model)+' predicts '+d.labels[1]+' in blue and '+d.labels[0]+' in orange.');
}
function place(collected=-1){
 const el=$('#probes');
 $('#ids').setAttribute('aria-pressed',String(!!save.ids));
 $('#ids').title=save.ids?'Hide sample IDs':'Show sample IDs';
 $('#ids').setAttribute('aria-label',$('#ids').title);
 el.classList.toggle('low',r.cash<3||!!r.final);el.innerHTML=[...d.free,...d.probes].map(([x,y,v],j)=>{
 const i=j-2,free=i<0,known=free||has(i),name=free?'S'+(j+1):'P'+pad(i+1),tag=known?d.labels[v]:r.final?name:name+' · 2 cr';
 return '<button class="pin '+(y>.70?'up ':'')+(free?'seed ':'')+(known?'known '+(v?'pos':'neg'):'canbuy')+(i===collected&&i>=0?' collected':'')+'" style="left:'+x*100+'%;top:'+y*100+'%" data-do="probe" data-p="'+i+'" aria-label="'+name+(known?', '+tag: r.final?', unsampled':', reveal sample for 2 credits')+'"><span class="point">'+(known?'':save.ids?'<b>'+name+'</b>':icon('plus'))+'</span><span class="probetag">'+tag+'</span></button>'
 }).join('');
}
function render(collected){
 if(!d)return;persist();soundUI();
 $('#cash').innerHTML=r.cash+'<span> / 12</span>';
 $('#meter').innerHTML=Array.from({length:12},(_,i)=>'<span class="'+(i<r.cash?'on':'')+'"></span>').join('');
 $('#legend').innerHTML='<span><i class="shape"></i>'+d.labels[1]+'</span><span><i class="shape neg"></i>'+d.labels[0]+'</span><span class="uncharted"><i class="shape empty"></i>Unknown</span>';
 $('#price').innerHTML=r.final?(layer?'Rings = errors':'Survey complete'):r.cash<3?'Survey closed':icon('coin')+'2 per sample';
 place(collected);setLayer(layer);
 $('#ds-title').innerHTML='Dataset <span>'+(count()+2)+' points</span>';$('#counts').textContent='2 free · '+count()+' purchased';
 const final=r.final,fit=$('#fit'),submit=$('#submit');
 $('#models').innerHTML=Object.entries(types).map(([m,[name,text,price]])=>'<button class="model" data-do="choose" data-model="'+m+'" aria-pressed="'+(m===r.type)+'" '+(final||r.cash<price&&m!==r.type?'disabled':'')+'><span class="micon"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true">'+glyphs[m]+'</svg></span><span><strong>'+name+'</strong><small>'+text+'</small></span><span class="coincost">'+icon('coin')+price+'</span></button>').join('');
 const score=final?final.score:current()?predictedScore(last().model,d.validation):null;
 const what=final?'Test · '+modelName(final.model):current()?'Validation · '+modelName(last().model):'Validation score';
 const message=final?(final.score>=d.target?'Target reached':'Target missed'):current()?'100 validation points':last()?'Train again on your new samples':'Train to see your score';
 $('#results').innerHTML='<div class="stat"><span>'+what+'</span><b class="'+(score>=d.target?'success':'')+'">'+(score===null?'—':fmt(score))+'</b></div><div class="track" style="--goal:'+fmt(d.target)+'"><div style="width:'+fmt(score||0)+'"></div></div><div class="between muted"><span>'+message+'</span><span>Goal '+fmt(d.target)+'</span></div>';
 if(final){
  fit.innerHTML=icon('trophy')+'Mission results';fit.disabled=false;submit.disabled=false;submit.innerHTML=icon('reset')+'Play again';
 }else{
  const repeat=current()&&last().model===r.type;
  fit.disabled=!!repeat||cost(r.type)>r.cash||busy;
  fit.innerHTML=repeat?icon('check')+'Model trained':icon('play')+'Train model <span class="cost-divider"></span>'+icon('coin')+cost(r.type);
  submit.disabled=!current()||busy;submit.innerHTML=icon('flag')+'Final test';
 }
 $('#hint').innerHTML=icon('bulb')+'<span>'+(final?levels[li][5]:current()?'Inspect the prediction layer. Buy another sample or commit to the final test.':count()?levels[li][4]:'Select a + on the map to buy a label. Save at least one credit for training.')+'</span>';
}
function collect(i){
 const free=i<0,point=free?d.free[i+2]:d.probes[i];if(!point)return;
 if(free||has(i))return say((free?'Free sample':'P'+pad(i+1))+' · '+d.labels[point[2]]+' · x '+point[0]+' / y '+point[1]);
 if(r.final)return say('Start a new run to sample again.');
 if(r.cash<3)return say('Keep one credit for training. Run the final test or restart.');
 r.cash-=2;r.mask|=1<<i;if(r.cash<cost(r.type))r.type='knn';layer=false;tone(point[2]?680:340,.16);render(i);say('P'+pad(i+1)+' · '+d.labels[point[2]]+' collected · −2 credits');
}
function train(){
 if(r.final)return results();if(busy||r.cash<cost(r.type)||current()&&last().model===r.type)return;
 busy=true;const e=epoch;$('#fit').disabled=true;$('#fit').textContent='Mapping predictions…';$('.laser').hidden=false;tone(330,.12);
 r.cash-=cost(r.type);r.runs.push({mask:r.mask,model:r.type});persist();
 setTimeout(()=>{if(e!==epoch)return;busy=false;$('.laser').hidden=true;layer=true;render();tone(710,.16);say('Validation · '+fmt(predictedScore(r.type,d.validation))+' balanced accuracy')},580);
}
function finalConfirm(){
 if(r.final)return restart();if(!current())return;
 const m=last().model;
 show('Run the final test?', '<p>Submit <b>'+modelName(m)+'</b> with '+(count()+2)+' labeled points. Your test uses 300 separate locations. This closes the run, even if you have credits left.</p><p class="mini">Pass with '+fmt(d.target)+' balanced accuracy. You can play again with a fresh budget.</p><div class="modalactions">'+button('close','Keep exploring')+button('commit','Test model','primary','flag')+'</div>')
}
function finish(customScore){
 if(r.final||(!current()&&customScore===undefined))return;
 const custom=customScore!==undefined,m=custom?'custom':last().model,score=custom?customScore:predictedScore(m,d.test);
 if(custom){if(r.cash<1)return;r.cash--;layer=true}else{r.type=m;layer=true}
 r.final={model:m,score,custom,mask:r.mask,spent:12-r.cash,n:count(),...(custom?{predictions:staged.predictions}:{})};
 const prev=save.best[d.id],won=score>=d.target;
 if(!prev||score>prev.score||score===prev.score&&(count()<prev.n||count()===prev.n&&r.cash>12-prev.spent))save.best[d.id]={...r.final};
 render();results();[440,won?660:370,won?880:330].forEach((a,i)=>tone(a,.28,i*.11))
}
function results(){
 const f=r.final,won=f.score>=d.target,best=save.best[d.id];
 const ref=f.custom?null:d.random[f.model][f.n][1],diff=f.score-ref;
 const cmp=f.custom?'Your 300 predictions were matched by sample ID. Close this panel to see them on the map. White rings mark mistakes.':
 'For '+modelName(f.model)+' with '+f.n+' purchase'+(f.n===1?'':'s')+', the average across '+[1,12,66,220,495,792][f.n]+' possible selection'+(f.n===0?'':'s')+' is <b>'+fmt(ref)+'</b>.'+(f.n?' You scored '+(diff===0?'the same.':(Math.abs(diff)/100).toFixed(2)+' points '+(diff>0?'above':'below')+' that average.'):'');
 const detail=window.LRModel.evaluate(d.test,f.custom?f.predictions:predictRows(f.model,d.test));
 const recalls='<div class="recalls">'+[1,0].map(k=>'<div class="between"><span><i class="shape '+(k?'':'neg')+'"></i>'+d.labels[k]+'</span><span>'+detail.correct[k]+' of '+detail.totals[k]+' correct</span></div>').join('')+'</div>';
 const progress=levels.filter(([id,,,target])=>save.best[id]?.score>=100*target).length;
 show(won?(progress===5&&li===4?'Campaign complete':'Mission passed'):'Try a different route',
 '<div class="bigscore '+(won?'success':'')+'">'+fmt(f.score)+'</div><small>Test balanced accuracy · Goal '+fmt(d.target)+'</small><div class="record"><div><small>Purchased</small><b>'+f.n+' labels</b></div><div><small>Spent</small><b>'+f.spent+' / 12</b></div><div><small>Personal best</small><b>'+fmt(best.score)+'</b></div></div>'+recalls+'<p>'+cmp+'</p><p>'+levels[li][5]+'</p><div class="modalactions">'+button('again','Replay','outline','reset')+button(won&&li<4?'next':'missions',won&&li<4?'Next mission':'All missions','primary','levels')+'</div>'+button('download','Download this run','outline wide','download'));
}

function payload(){
 const row=([x,y,label],id)=>({x,y,label,id});
 return {id:d.id,name:levels[li][1],classes:d.labels,seeds:d.free.map((z,i)=>row(z,'S'+(i+1))),purchased:d.probes.map((z,i)=>has(i)?row(z,'P'+pad(i+1)):null).filter(Boolean),
 test:d.test.map(([x,y],i)=>({x,y,id:d.id+'-'+r.mask+'-'+String(i+1).padStart(3,'0')})),
 budget:12,remaining:r.cash,model:r.type,target:d.target/100}
}
function download(){
 const data=payload(),u=URL.createObjectURL(window.LRZip.make(data)),a=document.createElement('a');
 a.href=u;a.download='LabelRush-'+d.id+'-'+count()+'-purchased.zip';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
 tone(570);say('ZIP · '+count()+' purchased + 2 free · '+d.test.length+' test locations');
}
function python(){
 const ok=!r.final&&r.cash>=1;
 show('Train in Python','<p>Build your own classifier with <b>'+count()+' purchased labels</b> and 2 free seeds. The ZIP includes your CSV files, a notebook and a Python script.</p><ol><li>Download and extract your dataset. Keep this run open and leave the samples unchanged.</li><li>Run <code>starter.ipynb</code> in Jupyter or Colab. You can also run <code>train.py</code> locally. The starter uses '+modelName(r.type)+'.</li><li>Return the resulting <code>submission.csv</code> with 300 rows and columns <code>id,label</code>. Use 0 for '+d.labels[0]+' and 1 for '+d.labels[1]+'.</li></ol><p class="mini">'+(ok?'A custom final test costs 1 credit. Predictions are scored locally. Only the CSV is read.':'This run is closed or out of credits. Start a new run to test custom predictions.')+'</p><div class="modalactions">'+button('download','Download ZIP','outline','download')+(ok?button('upload','Choose CSV','primary','upload'):'')+'</div>');
}
async function upload(file){
 if(!file||r.final||r.cash<1)return;
 let e=epoch,mask=r.mask;
 try{
  if(!file.name.toLowerCase().endsWith('.csv')||file.size>4000000)throw Error('Choose a prediction CSV smaller than 4 MB.');
  const raw=await file.text();if(e!==epoch||mask!==r.mask||r.final||r.cash<1)return;
  const predictions=window.LRZip.parse(raw,payload().test);

  staged={score:window.LRModel.evaluate(d.test,predictions).score,predictions,mask,e};
  show('Ready to score','<p>All 300 IDs match this dataset. Spend one credit to score your predictions and finish this run?</p><div class="modalactions">'+button('python','Back')+button('scoreCSV','Score CSV · 1 credit','primary')+'</div>')
 }catch(err){
 show('Check your CSV','<p id="file-error" role="alert"></p><div class="modalactions">'+button('python','Instructions')+button('upload','Choose another CSV','primary')+'</div>');$('#file-error').textContent=err.message;
 }
}
function missions(){
 show('Missions',levels.map(([id,n,,goal],i)=>{
  let record=save.best[id],won=record?.score>=goal*100;
  return '<button class="missionrow '+(li===i?'active':'')+'" data-do="select" data-level="'+i+'"><img src="./assets/'+id+'.webp" alt=""><span><strong>'+pad(i+1)+' · '+n+'</strong><small>Goal '+goal+'%'+(record?' · Best '+fmt(record.score):li===i?' · Current':'')+'</small></span>'+(won?icon('trophy'):li===i?icon('play'):'')+'</button>'
 }).join('')+'<p class="mini">Pick any mission. Each has its own 12 credits. Runs and personal bests stay in this browser.</p>')
}
function guide(){
 show('Field guide','<p>'+levels[li][4]+'</p><details open><summary>What does a label buy?</summary><p>Each tap reveals the true class at one location. The inputs are its x and y coordinates, measured from the top left. The terrain is an illustration of synthetic data. Look for useful places to sample instead of relying on the artwork.</p></details><details><summary>How the three models learn</summary><p><b>1-NN</b> copies the label of the closest sample. It adapts to local shapes but can overreact to a single point.</p><p><b>Decision Tree</b> asks up to three successive questions about x or y. Its boundaries follow the axes.</p><p><b>Logistic Regression</b> fits a straight boundary. Try it when one class tends to sit on one side of the map.</p></details><details><summary>Validation and final test</summary><p>Validation uses 100 separate points. The final score uses another 300. Balanced accuracy averages the two class success rates. Finding 90% of ice and 60% of rock scores 75%. Predicting only rock scores 50%.</p><p>Compare your result with the average over every possible selection of the same size for your model. The number of purchased labels breaks ties for personal bests, followed by credits spent.</p></details><details><summary>Where the scores come from</summary><p>We fitted all 1,586 label subsets per map with each of three scikit-learn models in Python. The browser runs the fitted classifiers on your map and scores their predictions on the evaluation points. After a final test, white rings on the prediction layer mark errors. For a Python submission, colored dots show your predictions at the 300 test locations.</p><p>For live Python training, get the ZIP. The test labels stay out of the export. Local game files contain the scoring data, so this is a practice challenge.</p></details><div class="modalactions">'+button('python','Python lab','outline','code')+button('close','Back to map','primary')+'</div>')
}
function help(){
 show('How to play','<p>You have <b>12 credits</b>. Build the smallest dataset that can reach '+fmt(d.target)+' on this mission.</p><ol><li><b>Collect.</b> Two points are free. Select a + to buy another label for 2 credits. Purchases are final for this run.</li><li><b>Train.</b> Pick a model. Each fit costs 1–3 credits. Blue and orange show the predicted regions. Check the validation score before buying more data.</li><li><b>Test.</b> Commit the last fitted model once per run. You can also train in Python and bring back a CSV for 1 credit.</li></ol><p class="mini">Play all five missions in any order. Tap ID on the map to see sample numbers before buying. Use the circular restart button to refresh your budget.</p><div class="modalactions">'+button('guide','Field guide')+button('close','Start exploring','primary')+'</div>')
}
function restart(){
 if(r.final)return again();
 show('Restart mission?','<p>This replaces your current samples and models with two free points and 12 credits. Your best result stays saved.</p><div class="modalactions">'+button('close','Cancel')+button('again','Restart','primary','reset')+'</div>')
}
function again(){save.rounds[d.id]=fresh();change(li)}
document.addEventListener('click',ev=>{
 const a=ev.target.closest('[data-do]');if(!a||a.disabled||busy)return;
 const op=a.dataset.do;
 if(op==='close'){modal.close();return}
 if(op==='retry'){change(li);return}
 if(!d)return;
 switch(op){
 case 'play':window.scrollTo({top:0,behavior:'smooth'});break;
 case 'missions':missions();break;
 case 'guide':guide();break;
 case 'help':help();break;
 case 'sound':save.sound=!save.sound;persist();soundUI();tone(620);break;
 case 'reset':restart();break;
 case 'again':again();break;
 case 'next':change(li+1);break;
 case 'select':change(Number(a.dataset.level));break;
 case 'terrain':setLayer(false);break;
 case 'ids':save.ids=!save.ids;persist();place();break;
 case 'boundary':if(!current()&&!r.final?.custom)say('Train on your current samples to see predictions.');else setLayer(true);break;
 case 'expand':expand(!document.body.classList.contains('big'));break;
 case 'probe':collect(+a.dataset.p);break;
 case 'choose':if(!r.final&&types[a.dataset.model]&&cost(a.dataset.model)<=r.cash){r.type=a.dataset.model;render();tone(440,.07);if(ev.detail===0)$('[data-model='+r.type+']').focus()}break;
 case 'fit':train();break;
 case 'submit':finalConfirm();break;
 case 'commit':finish();break;
 case 'python':python();break;
 case 'download':download();break;
 case 'upload':$('#uploader').click();break;
 case 'scoreCSV':if(staged&&staged.e===epoch&&staged.mask===r.mask&&r.cash>=1){finish(staged.score);staged=null}break;
 }
});
$('#uploader').onchange=e=>{const f=e.target.files[0];e.target.value='';upload(f)};
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open)expand(false)});
soundUI();change(li);

