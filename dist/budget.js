// A run is a quote for a new plan. All plans use the same local experiment splits.
// Only the selected columns go to Python. Preview sites never enter a fit.
;(function(){
  'use strict'
  const root=document.getElementById('budget')
  const ids=['mars','ocean','forest','factory','lunar']
  const places=['Mars','Reef','Forest','Factory','Moon']
  const price={12:2,48:4,144:6}
  const storage='labelrush.optimise.v2.'
  const recipes=['Straight line','Typical ranges','Closest three vote','Yes or no cutoffs','Curved boundary']
  const sensors={
    height:'M2 19 9 5l4 8 3-5 6 11ZM6 11l3 2 2-2',
    dust:'M3 7h8m3 0h3M5 12h12m3 0h1M2 17h4m3 0h10M4 3h1m14 0h1',
    thermal:'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 10v8m5-12h4m-4 4h3',
    strip:'M3 6h18v12H3zm4 4v4m4-4v4m4-4v4m3-4v4',
    line:'M3 4h18m-9 0v12m-3 5 3-5 3 5ZM2 9h6m8 0h6M3 13h5m8 0h5',
    current:'M3 6h15l-3-3m3 3-3 3M5 13h16l-3-3m3 3-3 3M3 20h11',
    swell:'M2 6q3-4 7 0t7 0 6 0M2 12q3-4 7 0t7 0 6 0M2 18q3-4 7 0t7 0 6 0',
    depth:'M2 5h20m-10 3v11l-4-4m4 4 4-4M2 21h20',
    wind:'M3 8h11a3 3 0 1 0-3-3m-7 7h15a2 2 0 1 0-2-2M3 16h10a3 3 0 1 1-3 3',
    canopy:'M12 2l7 10h-3l5 6H3l5-6H5ZM12 18v4',
    shade:'M3 12a9 9 0 0 1 18 0ZM12 12v9m-4 0h8M3 17h5m10 0h3',
    moisture:'M12 2C10 6 4 11 4 15a8 7 0 1 0 16 0c0-4-6-9-8-13ZM8 15q0 3 3 3',
    heat:'M14 2c1 6-4 6-2 12-4-1-4-4-5-5-9 15 15 18 13 5 0-5-4-9-6-12Z',
    patch:'M4 4h16v16H4zm4 5h8m-8 5h5',
    vibration:'M2 12h4l3-9 5 18 3-13 2 4h3',
    pressure:'M4 12h16M8 3l4 4 4-4M8 21l4-4 4 4',
    meter:'M3 7h18v14H3zm0 0 11-5M6 11h6m-6 4h4m4 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    gravity:'M12 3v16m-5-5 5 5 5-5M3 20q9 4 18 0M3 6h4m10 0h4',
    flux:'M12 9v12m-4 0h8M8 6q-4 4 0 8m8-8q4 4 0 8M5 3q-7 7 0 14M19 3q7 7 0 14',
    glare:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'
  }
  const glyph=key=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${sensors[key]}"/></svg>`
  let predicting=null, oldAxes=null, outcome=null
  let id,data,mem,plan,ticket,temporary=false,axes,point,detailsView
  const states=new Map()
  const original=new Map(),dirty=new Set()
  let conflict=false
  const notice=()=>conflict?'This level changed in another tab. Download your trials, then reload to see the other version.':
    temporary?'Storage unavailable. Download your trials before closing.':''
  function showWarning(){
    const node=$('#bgWarning')
    if(node){node.textContent=notice();node.hidden=!node.textContent}
  }
  window.addEventListener('storage',e=>{
    for(const world of ids)if(!e.key||e.key===storage+world){
      if(world===id&&!root.hidden){conflict=true;showWarning()}
      else if(!dirty.has(world))states.delete(world)
    }
  })
  const $=sel=>root.querySelector(sel)
  const $$=sel=>[...root.querySelectorAll(sel)]
  const money=n=>n+' cr'
  const percent=n=>(n/100).toFixed(2)+'%'
  const nfmt=n=>Number(n).toFixed(3)
  const btn=(q,label,extra='')=>`<button type="button" ${q} ${extra}>${label}</button>`
  const mark=x=>`<span class="bg-dot d${x}" aria-hidden="true"></span>`
  const selected=p=>[0,1,2,3].filter(i=>p.mask&(1<<i))
  const cost=p=>selected(p).reduce((n,i)=>n+data.features[i].price,price[p.rows])
  const sig=p=>[p.mask,p.rows,p.model].join('/')
  const features=p=>selected(p).map(i=>data.features[i].name).join(' + ')
  const pair=p=>features(p)+' · '+p.rows+' rows · '+FieldModels[p.model].name
  const pass=(r,d=data)=>!!r && r.score>=100*d.goal
  const rank=(a,b)=>a.cost-b.cost || b.score-a.score
  const best=(m=mem,d=data)=>m.runs.filter(r=>pass(r,d)).sort(rank)[0]
  const current=()=>mem.runs.find(r=>sig(r)===sig(plan))
  const validPlan=p=>p&&Number.isInteger(p.mask)&&p.mask>=0&&p.mask<16&&[12,48,144].includes(p.rows)&&Number.isInteger(p.model)&&p.model>=0&&p.model<5
  const snapshot=p=>({mask:p.mask,rows:p.rows,model:p.model})
  function read(world){
    if (states.has(world)) return states.get(world)
    const d=BudgetData[world]
    const m={runs:[],plan:{mask:0,rows:48,model:0},notes:{}}
    try {
      const raw=localStorage.getItem(storage+world)
      original.set(world,raw)
      const o=JSON.parse(raw)
      if (validPlan(o?.plan)) m.plan=snapshot(o.plan)
      if (o?.notes) for (const [k,v] of Object.entries(o.notes)) {
        if (/^\d{1,2}\/(12|48|144)\/[0-4]$/.test(k)&&typeof v==='string')m.notes[k]=v.slice(0,1200)
      }
      function scored(row,set){
        if(!Array.isArray(row?.val)||row.val.length!==set.length||!row.val.every(x=>x===1||x===0))return
        return {...LRModel.evaluate(set.map(x=>[0,0,x[4]]),row.val),val:row.val}
      }
      if (Array.isArray(o?.runs)) for(const r of o.runs.slice(0,225)){
        if(!validPlan(r)||!r.mask)continue
        const score=scored(r,d.validation)
        const spent=selected(r).reduce((n,i)=>n+d.features[i].price,price[r.rows])
        if(score&&spent<=12)m.runs.push({...snapshot(r),...score,cost:spent,test:scored(r.test,d.test)})
      }
    } catch {temporary=true}
    states.set(world,m)
    return m
  }
  function savePlan(){
    mem.plan=snapshot(plan)
    dirty.add(id)
    try {
      if(localStorage.getItem(storage+id)!==original.get(id))conflict=true
      if(!conflict){
        const raw=JSON.stringify(mem)
        localStorage.setItem(storage+id,raw)
        original.set(id,raw)
        temporary=false
        dirty.delete(id)
      }
    } catch {temporary=true}
    showWarning()
    if($('#bgSave')) $('#bgSave').textContent=notice()?'This level has unsaved changes.':'Saved on this device'
  }
  function badge(world){
    const r=best(read(world),BudgetData[world])
    return r?'Best · '+money(r.cost):null
  }
  function open(world){
    predicting=null;oldAxes=null;outcome=null
    id=world
    data=BudgetData[id]
    // The expedition may have saved new trials since this page last read them.
    try {if(!dirty.has(id)&&original.has(id)&&original.get(id)!==localStorage.getItem(storage+id))states.delete(id)} catch {}
    temporary=false
    conflict=false
    mem=read(id)
    try {conflict=original.get(id)!==localStorage.getItem(storage+id);temporary=dirty.has(id)}
    catch {temporary=true}
    plan=snapshot(mem.plan)
    axes=[0,1]
    if(selected(plan).length>=2)axes=selected(plan).slice(0,2)
    point=-1
    detailsView=false
    const ix=ids.indexOf(id)
    const challenge=[
      'Separate ice from rock',
      'Tell reef from sand',
      'Find nesting grounds',
      'Spot faulty parts',
      'Detect rare signals'
    ][ix]
    root.dataset.phase="plan"
    root.hidden=false
    root.dataset.world=id
    document.title=Lessons[id].title+' · LabelRush'
    root.innerHTML=`<div class="bg-banner">
      <header class="bg-wrap bg-nav">
        <a href="#cover" id="bgHome" aria-label="All levels">${icon('arrow')} All levels</a>
        <div class="bg-brand">LabelRush</div>
        <div class="bg-navlinks">${btn('id="bgSwitch" hidden','Results')}${btn('id="bgRules" aria-expanded="false" aria-controls="bgHelp"','How to play')}</div>
      </header>
      <div class="bg-wrap bg-mission">
        <div class="bg-name"><div class="bg-patch">${LRAtlas.seal(id,!!badge(id),'budget')}</div>
          <div><small>Level 0${ix+1} &nbsp; / &nbsp; 05</small><h1 id="bgTitle" tabindex="-1">${Lessons[id].title}</h1></div>
        </div>
        <div class="bg-goal"><div><small>Goal</small><strong>${data.goal}%</strong></div><div><small>Budget</small><strong>12 cr</strong></div><div id="bgRecord"><small>Best</small><strong id="bgBest"></strong></div></div>
      </div>
    </div>
    <div class="bg-wrap">
      <div id="bgHelp" hidden><h3>How to play</h3>
        <ol><li>Compare two sensors for free. Do the circles and diamonds form separate groups?</li>
        <li>Pick the sensors to use. Only checked readings and training rows cost credits.</li>
        <li>Train on different sites. Your score averages both class success rates on 100 validation cases.</li>
        <li>Reach ${data.goal}% at the lowest cost. Higher accuracy breaks ties. Each plan gets 12 credits.</li>
        <li>Drop a sensor, predict the change, then check your best plan on 200 other cases. Repeating a test is practice.</li></ol>
        <div class="bg-gloss">${data.features.map(f=>`<p><b>${f.name}</b> · ${f.description}</p>`).join('')}</div>
        ${btn('data-bg-close','Got it')}</div>
      <div class="bg-intro"><p><b>${challenge} for the fewest credits.</b></p>
      <a href="#bgPlan" id="bgSkip">Choose sensors ${icon('arrow')}</a></div>
      <div class="bg-main">
       <div class="bg-explore">
        <div class="bg-row"><h2><i>01</i> Find a pattern</h2>
          <div class="bg-toggle">${btn('data-bg-plot','Plot')+btn('data-bg-table','Rows')}</div></div>
        <div class="bg-axes">${[0,1].map(k=>`<label>${k?'Y':'X'}<select id="bgAxis${k}" aria-label="${k?'Vertical':'Horizontal'} axis">${data.features.map((f,i)=>`<option value="${i}">${f.name}</option>`).join('')}</select></label>`).join('')}</div>
        <div class="bg-key">${data.labels.map((v,i)=>`<span>${mark(i)}${v}</span>`).join('')}<small>Free preview · 64</small></div>
        <div id="bgGraph"></div>
        <div class="bg-point">${btn('data-step-bg="-1"',icon('arrow'),'aria-label="Previous example"')}<span id="bgPoint" aria-live="polite"></span>${btn('data-step-bg="1"',icon('arrow'),'aria-label="Next example"')}</div>
        <button id="bgPair" type="button"></button>
       </div>
       <div class="bg-plan" id="bgPlan" tabindex="-1">
        <div class="bg-row"><h2><i>02</i> Choose sensors</h2><strong id="bgSpent"></strong></div>
        <div id="bgMeter" aria-hidden="true"></div>
        <p id="bgPricing"></p>
        <div id="bgChoices">${data.features.map((f,i)=>`<button type="button" data-bg-feature="${i}">
          <span class="bg-check" aria-hidden="true"></span>${glyph(f.key)}<span class="bg-sensor"><b>${f.name}</b><span class="bg-sr">${f.description}</span></span>
          <strong>${money(f.price)}</strong></button>`).join('')}</div>
        <h3>Training rows</h3>
        <div class="bg-packs">${[12,48,144].map(n=>btn('data-bg-rows="'+n+'"',`<b>${n}</b><span>${money(price[n])}</span>`)).join('')}</div>
        <label class="bg-model">Model<select id="bgModel">${FieldModels.map((m,i)=>`<option value="${i}">${m.name}</option>`).join('')}</select></label>
        <p id="bgMethod"></p>
        <div class="bg-runner"><div id="bgBalance" aria-live="polite"></div>${btn('id="bgTrain"','Train model')}</div>
        <div id="bgStatus" role="status"></div>
       </div>
      </div>
      <p role="status" id="bgWarning" tabindex="-1" hidden></p>
      <div id="bgReview" tabindex="-1" hidden></div>
      <div id="bgFeedback" role="status" hidden></div>
      <div id="bgTrials" hidden></div>
      <div class="bg-extra">
      ${btn('id="bgLab" data-world="'+id+'"','Data lab')}
      ${btn('id="bgCampaign" data-world="'+id+'"','Field campaign')}
      ${btn('data-transfer','Transfer check')}</div>
      <footer><span>Simulated data</span><span id="bgSave"></span></footer>
    </div>`
    graph()
    update()
    renderReview(current() || mem.runs[0])
    switchPage(false,false)
    $('#bgTitle').focus({preventScroll:true})
    window.scrollTo({top:0,behavior:'instant'})
  }
  function graph(){
    $('#bgAxis0').value=axes[0]
    $('#bgAxis1').value=axes[1]
    $('[data-bg-plot]').setAttribute('aria-pressed',String(!detailsView))
    $('[data-bg-table]').setAttribute('aria-pressed',String(detailsView))
    const [x,y]=axes
    const from=oldAxes
    oldAxes=detailsView?null:axes.slice()
    updatePair()
    $('#bgGraph').innerHTML=detailsView?
      `<div tabindex="0" role="region" aria-label="Preview rows" class="bg-scroll"><table><thead><tr><th>Site</th>${data.features.map(f=>'<th>'+f.name+'</th>').join('')}<th>Actual</th></tr></thead>
      <tbody>${data.preview.map((p,i)=>`<tr data-preview="${i}"><td>${i+1}</td>${p.slice(0,4).map(n=>'<td>'+n.toFixed(5)+'</td>').join('')}<td>${data.labels[p[4]]}</td></tr>`).join('')}</tbody></table></div>`:
      `<svg aria-label="${data.features[y].name} against ${data.features[x].name}. Both range from 0 to 1. Use Rows for exact values." role="img" viewBox="0 0 520 304">
      <g transform="translate(46 14)">${[0,.25,.5,.75,1].map(k=>`<path d="M${456*k} 0v256M0 ${256*(1-k)}h456" stroke="#cdd7cf"/><text x="${456*k}" y="279">${k}</text><text x="-9" y="${256*(1-k)+5}" style="text-anchor:end">${k}</text>`).join('')}
      ${data.preview.map((p,i)=>`<g data-point-bg="${i}" transform="translate(${456*p[x]} ${256*(1-p[y])})">
      <circle r="13" fill="transparent"/>${p[4]?'<path d="M0 -7L7 0 0 7 -7 0Z" fill="#00756c"/>':'<circle r="5.6" fill="#b3471c"/>'}<title>${i+1} · ${data.labels[p[4]]}</title></g>`).join('')}
      <circle id="bgRing" r="10" stroke="#142f2b" stroke-width="2.6" fill="none" pointer-events="none"/></g></svg>`
    if (from&&!detailsView&&!quiet&&(x!==from[0]||y!==from[1])){
      // Keep every sample tied to its ID while one axis changes.
      $$('[data-point-bg]').forEach((el,i)=>{
        const v=data.preview[i]
        const old='translate('+(456*v[from[0]])+'px,'+(256*(1-v[from[1]]))+'px)'
        const current='translate('+(456*v[x])+'px,'+(256*(1-v[y]))+'px)'
        el.animate([{transform:old},{transform:current}],{duration:285,easing:'ease-out'})
      })
    }
    readPoint()
  }
  function updatePair(){
    const pairMask=(1<<axes[0])|(1<<axes[1])
    const price=data.features[axes[0]].price+data.features[axes[1]].price
    const chosen=pairMask===plan.mask
    $('#bgPair').innerHTML=(chosen?icon('check')+' Pair selected':'Use this pair')+' · '+money(price)
    $('#bgPair').disabled=!!ticket||chosen
  }
  function readPoint(){
    const row=data.preview[point]
    const ring=$('#bgRing')
    if(ring){
      ring.style.display=row?'':'none'
      if(row)ring.setAttribute('transform','translate('+456*row[axes[0]]+' '+256*(1-row[axes[1]])+')')
    }
    if(detailsView){
      const panel=$('#bgGraph .bg-scroll')
      $$('[data-preview]').forEach(tr=>tr.toggleAttribute('data-point',+tr.dataset.preview===point))
      const tr=$('[data-preview][data-point]')
      if(tr){
        const pos=tr.getBoundingClientRect(),box=panel.getBoundingClientRect()
        const top=box.top+panel.querySelector('thead').getBoundingClientRect().height
        if(pos.top<top)panel.scrollTop+=pos.top-top
        else if(pos.bottom>box.bottom)panel.scrollTop+=pos.bottom-box.bottom
      }
    }
    $('#bgPoint').innerHTML=row?`<b>#${point+1} ${data.labels[row[4]]}</b> · ${axes.map(k=>data.features[k].name+' '+nfmt(row[k])).join(' · ')}`:
      'Pick a point'
  }
  function update(){
    const used=cost(plan),remaining=12-used
    const win=best()
    $('#bgBest').textContent=win?money(win.cost):'—'
    $('#bgRecord').hidden=!win
    $('#bgSwitch').hidden=!mem.runs.length
    $('#bgSwitch').disabled=!!ticket
    updatePair()
    $('#bgSpent').textContent=used+' / 12 cr'
    $('#bgPricing').innerHTML=`<span>${plan.rows} rows · ${money(price[plan.rows])}</span><span>Sensors · ${money(used-price[plan.rows])}</span>`
    $('#bgPlan').toggleAttribute('data-over',remaining<0)
    $('#bgMeter').innerHTML=Array.from({length:12},(_,i)=>`<i class="${i<price[plan.rows]?'rows':i<used?'used':'free'}"></i>`).join('')
    $$('[data-bg-feature]').forEach((el,i)=>{
      const on=!!(plan.mask&(1<<i))
      el.setAttribute('aria-pressed',String(on))
      el.querySelector('.bg-check').innerHTML=on?icon('check'):''
      el.disabled=!!ticket
    })
    $$('[data-bg-rows]').forEach(el=>{
      el.setAttribute('aria-pressed',String(+el.dataset.bgRows===plan.rows))
      el.disabled=!!ticket
    })
    $('#bgModel').value=plan.model
    $('#bgModel').disabled=!!ticket
    $('#bgMethod').textContent=recipes[plan.model]
    $('#bgBalance').innerHTML=remaining<0?`<b>${money(-remaining)} over</b>Cut a sensor or rows.`:
      `<b>${money(remaining)} left</b>`
    $('#bgTrain').disabled=!ticket && (!plan.mask || remaining<0)
    $('#bgTrain').innerHTML=ticket?'Cancel':(!plan.mask?'Pick a sensor':current()?'View result':'Train model')+icon('arrow')
    $('#bgFeedback').hidden=!ticket||root.dataset.phase!=='result'
    if(!$('#bgFeedback').hidden)$('#bgFeedback').innerHTML='Running… '+btn('data-bg-stop','Cancel')
    $$('[data-bg-next],[data-nevermind],[data-predict]').forEach(e=>e.disabled=!!ticket)
    showWarning()
    $('#bgSave').textContent=notice()?'This tab only':mem.runs.length?'Trials saved on this device':'Your trials stay on this device'
    $$('[data-restore],[data-check-bg],[data-drop],#bgClear,#bgReset').forEach(e=>e.disabled=!!ticket)
  }
  function jump(node){
    node.focus({preventScroll:true})
    node.scrollIntoView({block:'start',behavior:quiet?'instant':'smooth'})
  }
  function changed(){
    $('#bgStatus').textContent=''
    update()

  }
  let shown,lastCompared,code=""
  function delta(n,unit){return (n>0?'+':n<0?'−':'')+Math.abs(n)+unit}
  function compare(r,prior){
    if(!prior)return pass(r)?'Can you pass for less?':'Try a different pair on the plot.'
    const credits=r.cost-prior.cost, pts=r.score-prior.score
    const changes=selected({mask:r.mask^prior.mask})
    const diffs=changes.length+Number(r.rows!==prior.rows)+Number(r.model!==prior.model)
    const swap=diffs===2 && changes.length===2 && selected(r).length===selected(prior).length
    const text=swap?data.features[changes.find(k=>prior.mask&(1<<k))].name+' → '+data.features[changes.find(k=>r.mask&(1<<k))].name:diffs!==1?'Multiple changes':
      changes.length?(selected(r).includes(changes[0])?'Added ':'Dropped ')+data.features[changes[0]].name:
      r.rows!==prior.rows?prior.rows+' → '+r.rows+' rows':FieldModels[prior.model].name+' → '+FieldModels[r.model].name
    const fixed=prior.val.filter((p,i)=>p!==data.validation[i][4]&&r.val[i]!==p).length
    const added=prior.val.filter((p,i)=>p===data.validation[i][4]&&r.val[i]!==p).length
    const changesText=fixed+added===0?'All 100 predictions unchanged':fixed+' fixed · '+added+' new errors'
    return `<span>${text}</span> <b>${delta(credits,' cr')} · ${delta(+(pts/100).toFixed(2),' points')}</b><div class="bg-resultDiff">${changesText}</div>`
  }
  function switchPage(result,focus=true){
    predicting=null
    const show=result&&!!shown
    root.dataset.phase=show?'result':'plan'
    $('.bg-main').hidden=show
    $('.bg-intro').hidden=show
    $('#bgReview').hidden=!show
    $('#bgTrials').hidden=!show
    $('#bgHelp').hidden=true
    $('#bgRules').setAttribute('aria-expanded','false')
    $('#bgSwitch').textContent=show?'Plan':'Results'
    $('#bgSwitch').hidden=!shown
    if(!show)$('#bgFeedback').hidden=true
    if(!show&&shown)$('#bgStatus').textContent=''
    if(show && $('#bgGuess'))resetGuess()
    if(focus){
      const target=show?$('#bgReview'):$('#bgTitle')
      target.focus({preventScroll:true})
      window.scrollTo({top:0,behavior:'instant'})
    }
  }
  function resetGuess(){
    predicting=null
    if($('#bgGuess'))$('#bgGuess').hidden=true
    if($('#bgCuts'))$('#bgCuts').hidden=false
  }
  function askDrop(k){
    if(ticket||!shown||!selected(shown).includes(k))return
    const q=$('#bgGuess')
    predicting=k
    $('#bgCuts').hidden=true
    q.hidden=false
    q.innerHTML=`<p>Drop <b>${data.features[k].name}</b>. Predict the accuracy.</p>
      <div class="bg-guess-buttons">${['up','same','down'].map((v,i)=>btn('data-predict="'+v+'"',['↑ Higher','Same','↓ Lower'][i])).join('')}</div>
      ${btn('data-nevermind','Go back')}`
    q.querySelector('button').focus({preventScroll:true})
    if(q.getBoundingClientRect().bottom>innerHeight)q.scrollIntoView({block:'nearest'})
  }
  function runPrediction(pick){
    if(predicting==null||ticket)return
    const k=predicting, prior=shown
    plan=snapshot(prior)
    plan.mask^=1<<k
    if(selected(plan).length===2){axes=selected(plan);graph()}
    resetGuess()
    changed()
    fit(null,prior,pick)
  }
  function reveal(r,prior,pick){
    const labels={up:'higher',same:'same',down:'lower'}
    const actual=r.score>prior.score?'up':r.score<prior.score?'down':'same'
    return {match:pick===actual, pick:labels[pick],actual:labels[actual],old:prior.score}
  }
  function badgeArt(r){
    const target=data.goal
    const premium=pass(r)&&r.cost<=data.stretch
    const title=premium?'Budget ace':pass(r)?'Goal reached':((100*target-r.score)/100).toFixed(2)+' points short'
    return `<span class="bg-medal" data-won="${pass(r)}">${premium?icon('trophy'):pass(r)?icon('check'):''}${title}</span>`
  }
  function spendingPlot(r,win){
    const x=t=>32+24*t.cost,y=t=>16+1.36*(100-t.score/100)
    const cut=16+1.36*(100-data.goal)
    return `<div class="bg-spending"><svg viewBox="0 0 350 193" role="img" aria-label="Credits on the horizontal axis and balanced accuracy on the vertical axis. All trials are listed with exact values.">
       <rect x="32" y="16" width="288" height="${cut-16}" fill="#d2eddf"/>
       ${[0,25,50,75,100].map(n=>`<path stroke="#d7dfd8" d="M32 ${152-1.36*n}h288"/><text x="27" y="${156-1.36*n}" text-anchor="end">${n}</text>`).join('')}
       ${[0,3,6,9,12].map(n=>`<text x="${32+n*24}" y="169" text-anchor="middle">${n}</text>`).join('')}
       <text x="176" y="187" text-anchor="middle">Credits spent</text>
       <path d="M32 ${cut}h288" fill="none" stroke="#0a695c" stroke-dasharray="4 3" stroke-width="1.8"/>
       ${mem.runs.map(t=>`<circle cx="${x(t)}" cy="${y(t)}" r="5.5" fill="${pass(t)?'#086955':'#a84017'}" stroke="#fffef9" stroke-width="1.2"><title>${pair(t)} · ${money(t.cost)} · ${percent(t.score)}</title></circle>`).join('')}
       ${win?`<path d="M${x(win)} ${y(win)-10}l10 10 -10 10 -10 -10Z" fill="none" stroke="#077161" stroke-width="2"/>`:''}
       <circle cx="${x(r)}" cy="${y(r)}" r="8" fill="none" stroke="#152925" stroke-width="2"/>
      </svg><p>Up = more accurate · Left = cheaper</p></div>`
  }
  function renderReview(r,prior){
    shown=r
    if(!r){$('#bgReview').innerHTML='';$('#bgTrials').innerHTML='';return}
    const win=best(),test=r.test
    const counts=a=>data.labels.map((l,i)=>`<span>${mark(i)}${l} <b>${a.correct[i]}/${a.totals[i]}</b></span>`).join('')
    const index=mem.runs.indexOf(r),next=ids.indexOf(id)+1
    const previous=prior || (lastCompared?.record===r?lastCompared.prior:mem.runs[index+1])
    lastCompared={record:r,prior:previous}
    const misses=data.validation.map((p,i)=>[p,i]).filter(([p,i])=>p[4]!==r.val[i])
    const ms=selected(r)
    const guess=outcome?.record===r?outcome:null
    $('#bgReview').innerHTML=`<div class="bg-results">
       <div class="bg-resultMain">
        ${badgeArt(r)}
        <h2 class="bg-read"><strong class="bg-score">${percent(r.score)}</strong><span>${money(r.cost)}</span></h2>
        <p>${pair(r)}</p>
        <p class="bg-results-key"><span>100 cases · Score averages both success rates</span>${counts(r)}</p>
        ${test?`<div class="bg-test"><b>200 test cases · ${percent(test.score)}</b> ${counts(test)}</div>`:''}
        <div id="bgComparison">${compare(r,previous)}</div>
       </div>
       <div class="bg-tune">
         ${guess?`<div class="bg-verdict" role="status"><b>${guess.match?'Called it!':'You picked '+guess.pick+'.'}</b> ${guess.old===r.score?'Same accuracy.':percent(guess.old)+' → '+percent(r.score)}</div>`:''}
         <div id="bgCuts">
         ${ms.length>1?`<h2>Which sensor can go?</h2>
          <div class="bg-dropList">${ms.map(i=>btn('data-drop="'+i+'"',glyph(data.features[i].key)+'<span>Drop '+data.features[i].name+'</span><b>Save '+money(data.features[i].price)+'</b>')).join('')}</div>`:
          `<h2>${pass(r)?'One sensor did it!':'Try a second sensor.'}</h2><p>${pass(r)?'Will it work on fresh cases?':'Look for a pair that separates the shapes.'}</p>`}
         </div><div id="bgGuess" hidden></div>
       </div></div>
       <div class="bg-act">${btn('data-restore="'+index+'"','Edit plan')}
       ${test?'':btn('data-check-bg="'+index+'"','Test on 200 new cases') }
       ${pass(r)?btn('data-bg-next',next===5?'All levels':'Next · '+places[next]+icon('arrow')):''}</div>
       <details class="bg-misses"><summary>Inspect mistakes (${misses.length})</summary>
       ${misses.length?`<div class="bg-scroll" tabindex="0" role="region" aria-label="Missed validation cases"><table><thead><tr><th>Case</th>${ms.map(k=>'<th>'+data.features[k].name+'</th>').join('')}<th>Actual</th><th>Model</th></tr></thead><tbody>
       ${misses.map(([p,i])=>`<tr><td>V${String(i+1).padStart(3,'0')}</td>${ms.map(k=>'<td>'+p[k].toFixed(5)+'</td>').join('')}<td>${data.labels[p[4]]}</td><td>${data.labels[r.val[i]]}</td></tr>`).join('')}</tbody></table></div>`:'Every validation case was classified correctly.'}</details>`
    $('#bgTrials').innerHTML=`<details class="bg-recap"><summary>Your trials (${mem.runs.length})</summary>
      <p>${win?'Best pass · '+money(win.cost)+' at '+percent(win.score):'Goal · '+data.goal+'%'} · Select a trial to review.</p>
      <div id="bgHistoryArea">${spendingPlot(r,win)}<div class="bg-history">${mem.runs.map((t,i)=>`<button type="button" data-restore="${i}" ${r===t?'aria-current="true"':''}><span>${pair(t)}</span><b>${t===win?'Best · ':''}${money(t.cost)}</b><strong>${percent(t.score)}</strong></button>`).join('')}</div>
      </div></details><div class="bg-final-row"><details class="bg-writing"><summary>Explain your plan &amp; download trials</summary>
      <label class="bg-code">Class code (optional) <input id="bgCode" autocomplete="off" maxlength="12" placeholder="Use a code, no names"></label>
      <label for="bgNote"><b>Defend your ${money(r.cost)} plan.</b></label>
      <ul class="bg-prompts"><li>What might the sample miss?</li><li>Why does your model fit the pattern?</li><li>Compare two plans. What changed, stayed fixed and cost less?</li><li>Cite a class count, a mistake and a risk.</li></ul>
      <textarea id="bgNote" maxlength="1200" rows="3"></textarea>
      ${btn('id="bgExport"','Download trials '+icon('download'))}</details>
      ${btn('id="bgReset"','Clear level trials')}</div>
      <div id="bgConfirm" hidden>Clear all saved trials and notes for ${Lessons[id].title} on this device? Other levels and the field campaign will stay intact.<br>
      ${btn('id="bgKeep"','Keep trials')}${btn('id="bgClear"','Clear this level')}</div>`
    $('#bgCode').value=code
    $('#bgNote').value=mem.notes[sig(r)] || ''
  }
  function exportFile(){
    const lines=['LabelRush · '+Lessons[id].title,'Simulated feature budget · Goal '+data.goal+'% · 12 credits per plan',
      ...(code?['Class code · '+code]:[]),'Selected plan · '+pair(shown),(mem.notes[sig(shown)]||"").trim()||'No explanation recorded.',
      'Each class has equal weight. Validation cases are reused. The separate test also stays fixed across plans.']
    for (const r of mem.runs) {
      lines.push('',pair(r)+' · '+money(r.cost),selected(r).map(i=>data.features[i].name+' '+money(data.features[i].price)).join(', ')+', training '+money(price[r.rows]))
      if(r!==shown && mem.notes[sig(r)]?.trim())lines.push('Explanation · '+mem.notes[sig(r)].trim())
      for(const [name,a] of [['Validation',r],['Test',r.test]])if(a)lines.push(name+' · '+percent(a.score)+' · '+data.labels.map((l,i)=>l+' '+a.correct[i]+'/'+a.totals[i]).join(' · '))
      data.validation.forEach((v,i)=>{if(v[4]!==r.val[i])lines.push('V'+String(i+1).padStart(3,'0')+' '+selected(r).map(k=>v[k]).join(', ')+' · '+data.labels[v[4]]+' → '+data.labels[r.val[i]])})
    }
    sendFile(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}),'LabelRush-'+id+'-trials'+(code?'-'+code:'')+'.txt')
  }
  function reportStatus(message){
    if(root.dataset.phase==='result'){
      $('#bgFeedback').hidden=false
      $('#bgFeedback').textContent=message
    }else $('#bgStatus').textContent=message
  }
  function cancel(){
    if(!ticket)return
    const previous=ticket
    ticket=null
    cancelPractice(previous)
    update()
    reportStatus('Training cancelled.')
  }
  async function fit(check,vs,pick){
    if(ticket)return cancel()
    if(job){reportStatus('Wait for the other run to finish.');return}
    const p=snapshot(check || plan),columns=selected(p)
    if(!columns.length || cost(p)>12)return
    if(!check && current()) {
      const match=current()
      if(pick)outcome={record:match,...reveal(match,vs,pick)}
      else if(vs!==match)outcome=null
      renderReview(match,vs===match?undefined:vs)
      update()
      return switchPage(true)
    }
    const rows=check?data.test:data.validation
    const values=x=>columns.map(k=>x[k])
    const inputs=ticket={features:columns.map(k=>data.features[k].key),train:data.train.slice(0,p.rows).map(row=>[...values(row),row[4]]),validation:rows.map(values)}
    update()
    $('#bgStatus').textContent=(state==='ready'?'Training locally…':'Starting Python on this device…')
    if (root.dataset.phase==='result'){
      $('#bgFeedback [data-bg-stop]').focus({preventScroll:true})
      $('#bgFeedback').scrollIntoView({block:'nearest'})
    }
    try {
      const {val}=await fitPlan(p.model,inputs,id)
      if(ticket!==inputs)return
      if(val?.length!==rows.length || !val.every(x=>x===0||x===1))throw Error('Incomplete predictions.')
      const score={...LRModel.evaluate(rows.map(v=>[0,0,v[4]]),val),val}
      const record=check || {...p,...score,cost:cost(p)}
      if(check)check.test=score
      else mem.runs.unshift(record)
      ticket=null
      savePlan()
      $('#bgStatus').textContent=''
      if(!check)outcome=pick?{record,...reveal(record,vs,pick)}:null
      renderReview(record,vs)
      update()
      switchPage(true)
      if(notice())jump($('#bgWarning'))
    } catch(e) {
      if(ticket!==inputs)return
      ticket=null
      update()
      reportStatus(e.message+' Try training again.')
    }
  }
  root.addEventListener('change',e=>{
    if(e.target.id.startsWith('bgAxis')){
      const k=+e.target.id.slice(-1),v=+e.target.value
      if(v===axes[1-k])axes[1-k]=axes[k]
      axes[k]=v
      graph()
    }
    if(e.target.id==='bgModel'){plan.model=+e.target.value;changed()}
  })
  root.addEventListener('input',e=>{
    if(e.target.id==='bgCode'){code=e.target.value.replace(/[^a-zA-Z0-9_-]/g,'').slice(0,12);e.target.value=code}
    if(e.target.id==='bgNote'){mem.notes[sig(shown)]=e.target.value;savePlan()}
  })
  root.addEventListener('click',e=>{
    const dot=e.target.closest('[data-point-bg],[data-preview]')
    if(dot){
      point=+(dot.dataset.pointBg??dot.dataset.preview)
      // Intersecting touch targets need a nearest-center hit test.
      if(dot.dataset.pointBg!=null){
        const moving=$$('[data-point-bg]').some(el=>el.getAnimations().length)
        if(moving){
          let nearest=Infinity
          $$('[data-point-bg]').forEach((el,i)=>{
            const m=el.getScreenCTM(),d=Math.hypot(m.e-e.clientX,m.f-e.clientY)
            if(d<nearest){point=i;nearest=d}
          })
          $$('[data-point-bg]').forEach(el=>el.getAnimations().forEach(a=>a.finish()))
          readPoint()
          return
        }
        const group=$('#bgGraph svg > g')
        const mouse=new DOMPoint(e.clientX,e.clientY).matrixTransform(group.getScreenCTM().inverse())
        let shortest=Infinity
        data.preview.forEach((v,i)=>{
          const distance=Math.hypot(mouse.x-456*v[axes[0]],mouse.y-256*(1-v[axes[1]]))
          if(distance<shortest){point=i;shortest=distance}
        })
      }
      readPoint()
      return
    }
    const b=e.target.closest('button')
    if(!b)return
    const a=b.dataset
    if(a.bgStop!=null)return cancel()
    if(b.id==='bgSwitch'){switchPage(root.dataset.phase==='plan');return}
    if(b.id==='bgPair'){
      plan.mask=(1<<axes[0])|(1<<axes[1])
      changed()
      if(innerWidth<=900)jump($('#bgPlan'))
      return
    }
    if(b.id==='bgRules'||a.bgClose!=null){
      $('#bgHelp').hidden=!$('#bgHelp').hidden
      $('#bgRules').setAttribute('aria-expanded',String(!$('#bgHelp').hidden))
      if($('#bgHelp').hidden)$('#bgRules').focus()
      return
    }
    if(a.bgPlot!=null||a.bgTable!=null){detailsView=a.bgTable!=null;graph()}
    if(a.stepBg){point=(point<0?(+a.stepBg>0?0:63):(point+(+a.stepBg)+64)%64);readPoint()}
    if(a.bgFeature!=null){
      const k=+a.bgFeature
      plan.mask^=1<<k
      if(selected(plan).length===2 && !selected(plan).every(i=>axes.includes(i))){
        axes=selected(plan)
        graph()
      }else if((plan.mask&(1<<k)) && !axes.includes(k)){
        const pinned=selected(plan).find(i=>axes.includes(i))
        axes=pinned==null?[axes[1],k]:[pinned,k]
        graph()
      }
      changed()
    }
    if(a.bgRows!=null){plan.rows=+a.bgRows;changed()}
    if(b.id==='bgTrain')fit(null,shown)
    if(a.checkBg!=null){resetGuess();fit(mem.runs[+a.checkBg])}
    if(a.restore!=null){
      const r=mem.runs[+a.restore]
      const openResult=!!b.closest('.bg-history')
      plan=snapshot(r)
      if(selected(r).length>=2)axes=selected(r).slice(0,2)
      graph()
      renderReview(r)
      changed()
      switchPage(openResult)
    }
    if(a.drop!=null)return askDrop(+a.drop)
    if(a.nevermind!=null){
      const k=predicting
      resetGuess()
      $('[data-drop="'+k+'"]')?.focus()
      return
    }
    if(a.predict!=null)return runPrediction(a.predict)
    if(b.id==='bgExport')exportFile()
    if(b.id==='bgReset'||b.id==='bgKeep'){
      const prompt=$('#bgConfirm')
      prompt.hidden=!prompt.hidden
      if(prompt.hidden)$('#bgReset').focus()
      else $('#bgKeep').focus()
    }
    if(b.id==='bgClear'&&!ticket){
      let failed=false
      try {
        if(localStorage.getItem(storage+id)===original.get(id)) localStorage.removeItem(storage+id)
        else conflict=true
      }catch{failed=true}
      code=''
      dirty.delete(id)
      original.delete(id)
      const otherTab=conflict
      states.delete(id)
      shown=null
      lastCompared=null
      open(id)
      if(failed||otherTab)$('#bgStatus').textContent=failed?'Cleared this tab. The browser prevented access to device storage.':'Kept the newer version saved in another tab.'
    }
    if(a.bgNext!=null){const next=ids[ids.indexOf(id)+1];location.hash=next?'level-'+next:'cover'}
  })
  root.addEventListener('click',e=>{
    if(e.target.closest('#bgSkip')){e.preventDefault();e.stopPropagation();jump($('#bgPlan'))}
  })
  function close(){
    if(root.hidden)return
    cancel()
    code=''
    root.hidden=true
    root.replaceChildren()
    shown=null
    lastCompared=null
    if(conflict&&!dirty.has(id))states.delete(id)
  }
  window.LRBudget=Object.freeze({open,close,badge})
})()
