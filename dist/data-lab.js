// A controlled experiment. Samples and results never enter the campaign save.
;(function () {
  'use strict'
  const root = $('#lab')
  const sets = ['Narrow sweep', 'Rare positives', 'Open survey']
  const letters = ['A', 'B', 'C']
  const prompts = {
    mars: 'Could a sloping line separate cold, low ground from the rest?',
    ocean: 'Look at the shallow sites. Does current speed change which ones have coral?',
    forest: 'Compare the two sides of the plot. Does wetter soil always help?',
    factory: 'Look at both ends of the heat scale. Could one cutoff catch both?',
    lunar: 'Compare bursts at the same radio level. Does gravity change what counts as unusual?',
  }
  const colors = ['#b54720', '#00736f']
  const history = new Map()
  let guided = false, pickedLine = false
  const caseId = i => 'V'+String(i+1).padStart(3,'0')
  const cell = ([x,y]) => Math.min(99,Math.floor(x*100)) + 100*Math.min(99,Math.floor((1-y)*100))
  const last = run => lab.runs.find(r => r.key !== run.key)
  // The guided route shares every observation and model with the free lab.
  const kicker = $('#lab .dl-kicker').innerHTML
  const label = $('#labTitle').textContent
  const intro = $('#lab .dl-intro p').textContent
  function beginLesson() {
    if (world!=='mars') return
    guided=true
    pickedLine=false
    view='plot'
    const prior=lab.runs.find(r=>r.key===5)
    if (prior) lab.runs=[prior,...lab.runs.filter(r=>r!==prior)]
    $('#labGuess').value=''
    choose(1,0)
    $('#labTitle').tabIndex=-1
    $('#labTitle').focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  function leaveLesson() {
    if (!guided) return
    setGuide(false)
    choose(lab.set,lab.method)
  }
  function setGuide(enabled) {
    guided = enabled
    $('#labGuide').hidden = world !== 'mars'
    text('#labGuide',enabled ? 'Leave guide' : 'Guide me on Mars')
    $('#labForecast').hidden = !enabled || key()!==5 || !!result()
    $('#labReturn').hidden=!enabled
    if (!enabled) {
      pickedLine=false
      delete root.dataset.lesson
      delete root.dataset.scored
      html('#lab .dl-kicker',kicker)
      text('#labTitle',label)
      text('#lab .dl-intro p',intro)
      return
    }
    const step = pickedLine ? 4 : (key()===5 ? 1 : key()===10 ? 2 : 3) + Number(!!result())
    root.dataset.lesson=step
    root.toggleAttribute('data-scored',!!result())
    text('#lab .dl-kicker','Mars ice survey   /   '+step+' of 4')
    text('#labTitle', ['Which mistake will it make?', 'How did it miss all the ice?',
      'Can a different model help?', 'Which map would you send?'][step-1])
    text('#lab .dl-intro p',[
      'Look for the two ice sites among 46 rocks. Predict what a model trained on this sample will miss.',
      'Keep the same model. Swap the 48 training sites for a random sample from the whole area.',
      'Keep those sites. Try a model that can draw a curved boundary around the ice.',
      pickedLine ? 'You chose the line. Explain why avoiding one miss could justify five more false alarms.' : 'Inspect the missed site. Then decide how much that mistake matters to your crew.'
    ][step-1])
  }
  let world, data, axes, labels, lab, ticket
  let view = 'plot', row = 0, errorsOnly = false
  const key = () => lab.set * FieldModels.length + lab.method
  const result = () => lab.runs.find(r => r.key === key())
  const sample = () => data.samples[lab.set]
  const pct = fmt
  const title = r => letters[r.set] + ' · ' + FieldModels[r.method].name
  const mark = y => `<i class="dl-mark dl-m${y}" aria-hidden="true"></i>`
  const interval = n => Math.min(3, Math.floor(n * 4))
  const coverage = rows => new Set(rows.map(([x,y]) => interval(y) * 4 + interval(x))).size
  function select(id) {
    if (world === id) return
    cancel()
    world = id
    guided = false
    row = 0
    view = 'plot'
    data = LabSamples[id]
    axes = data.keys.map(k => Market[id].sensors.find(s => s.key === k).name)
    labels = Challenges[id].labels
    if (!history.has(id)) history.set(id, { set: 0, method: 0, runs: [], notes: {} })
    lab = history.get(id)
    $('#labWorld').value = id
    data.samples.forEach((rows,i)=>{
      const n = rows.filter(p=>p[2]===1).length
      const button = $('#labChoices [data-lab-set="'+i+'"]')
      button.querySelector('i').style.setProperty('--first', (100*(rows.length-n)/rows.length)+'%')
      button.setAttribute('aria-label', `${letters[i]} · ${sets[i]}, ${rows.length-n} ${labels[0]}, ${n} ${labels[1]}, ${coverage(rows)} of 16 cells`)
    })
    choose(lab.set, lab.method)
  }
  function choose(set, method, selectedPrice) {
    cancel()
    if (set !== lab.set || errorsOnly) row = 0
    lab.set = set
    lab.method = method
    // History restores this explanation's price. A new recommendation carries
    // the slider value across maps without editing the previous explanation.
    lab.price = selectedPrice ?? lab.notes[key()]?.price ?? lab.price
    setGuide(guided && [5,10,14].includes(key()))
    errorsOnly = false
    $('#labMethod').value = String(method)
    $$('#labChoices button').forEach((el,i) => el.setAttribute('aria-pressed', String(i === set)))
    text('#labClue', [
      `This team kept only ${axes[0].toLowerCase()} readings below 0.42. What can the model learn about the empty side?`,
      `Only two examples carry the “${labels[1]}” label. How could a model look accurate while missing that class?`,
      `Sites were drawn at random across the survey area. ${prompts[world]}`,
    ][set])
    text('#labReason', guided ? (key()===5 ? 'Logistic regression tries to separate rock from ice with a straight line. We’ll test that line on 100 other sites.' : 'Checking the same 100 sites. No campaign credits are spent.') : FieldModels[method].description)
    if (guided && key()===5) text('#labClue', 'A skipped high ground. B reached it but found ice just twice. '+ (result() ? 'Check both classes below.' : 'Predict an error below, then train on B.'))
    $('#labLook')?.remove()
    if (guided && key()===5 && !result()) {
      const narrow=data.samples[0]
      const max=Math.max(...narrow.map(p=>p[0])).toFixed(2)
      const points=narrow.map(([x,y,c])=>c?
        '<path fill="#00736f" d="M'+(x*300)+' '+((1-y)*130)+'l3.6 3.6 -3.6 3.6 -3.6 -3.6Z"/>':
        '<circle fill="#b54720" cx="'+(x*300)+'" cy="'+((1-y)*130+3.6)+'" r="2.8"/>').join('')
      $('#labReason').insertAdjacentHTML('beforebegin','<details id="labLook"><summary>What did survey A miss?</summary>'+
        '<p>A never reached high ground. Its highest elevation was '+max+' out of 1. Survey B reached high ground, but rarely found ice.</p>'+
        '<svg aria-hidden="true" viewBox="-4 -4 308 165"><rect width="300" height="138" fill="#fffefa" stroke="#92a698"/>'+
        '<rect x="126" y="0" width="174" height="138" fill="#e1e6db"/>'+points+
        '<g fill="#163a30" font-size="11"><text x="167" y="72">No readings here</text><text x="0" y="154">0</text><text x="130" y="154">Elevation</text><text x="293" y="154">1</text></g></svg></details>')
    }
    text('#labStatus','')
    renderChart()
    results()
  }

  // The model sees exactly the two displayed readings. Only the UI scores
  // validation predictions. The optional region grid has no evaluation data.
  function cancel() {
    if (!ticket) return
    const ours = ticket
    ticket = null
    cancelPractice(ours)
    busy(false)
    text('#labStatus','')
  }
  function busy(value) {
    $('#labGuess').disabled=value
    const button = $('#labTrain')
    button.setAttribute('aria-busy',String(value))
    html('#labTrain', value ? 'Cancel training' + icon('stop') : 'Train model' + icon('arrow'))
  }
  async function train() {
    if (ticket) {
      cancel()
      return text('#labStatus','Training cancelled. Train again when ready.')
    }
    if (job) return text('#labStatus','Finish the other run first, then try again.')
    const {set,method} = lab
    if (!$('#labForecast').hidden && !$('#labGuess').value) {
      text('#labStatus','Choose a prediction before training, or leave the guide to explore freely.')
      return $('#labGuess').focus()
    }
    const guess = result()?.guess || (!$('#labForecast').hidden ? $('#labGuess').value : '')
    const line = window.LRBoundary?.snapshot()
    const inputs = ticket = {
      features: data.keys, train: sample(), validation: data.validation.map(([x,y])=>[x,y]), map: true
    }
    busy(true)
    text('#labStatus',state === 'ready' ? 'Training on 48 examples…' : 'Starting Python on this device…')
    try {
      const {val,grid} = await new Promise((resolve,reject) => {
        startJob(FieldModels[method].code, {pack:0,mask:0,channels:0},
          {demoInputs:inputs,labWorld:world,resolve,reject})
      })
      if (ticket !== inputs) return
      if (val?.length !== data.validation.length || grid?.length !== 10000 ||
          ![val,grid].every(a=>a.every(v=>v===0 || v===1)))
        throw Error('The model did not return a complete map. Try training again.')
      const score = LRModel.evaluate(data.validation,val)
      const misses = data.validation.flatMap((item,i)=>item[2]===val[i]?[]:[i])
      const run = {key:key(), set,method,line,guess, ...score, val, misses, grid:Uint8Array.from(grid)}
      lab.runs = [run,...lab.runs.filter(r => r.key !== run.key)]
      setGuide(guided)
      view = 'plot'
      row = errorsOnly ? 0 : row
      errorsOnly = false
      renderChart()
      results()
      text('#labStatus','')
      if (!root.closest('[hidden]') && root.getBoundingClientRect().bottom > 0 &&
          $('#labTrain').getBoundingClientRect().top < innerHeight && !document.querySelector('dialog[open]')) {
        const mobile = guided && innerWidth<=900
        const panel = mobile ? $('.dl-report') : guided ? $('#labTitle') : $('#labResults')
        if (guided) panel.tabIndex=-1
        panel.focus({preventScroll:true})
        if (mobile) panel.scrollIntoView({block:'start'})
        else if (guided) window.scrollTo(0,0)
        else panel.scrollIntoView({block:'nearest',behavior:quiet?'instant':'smooth'})
      }
    } catch (e) {
      if (ticket === inputs) text('#labStatus',(e.message || 'Python couldn’t finish.')+' Select Train model to retry.')
    } finally {
      if (ticket === inputs) {
        ticket = null
        busy(false)
      }
    }
  }

  function records() {
    if (!errorsOnly) return sample().map((p,i)=>({p,id:letters[lab.set]+pad(i+1)}))
    const run = result()
    return run.misses.map(i=>({p:data.validation[i],id:'V'+String(i+1).padStart(3,'0'),pred:run.val[i]}))
  }
  function renderChart() {
    const run = result(), all = records(), chosen = sample()
    $('#jumpPair')?.remove()
    if (errorsOnly && last(run)) $('#labChart').insertAdjacentHTML('afterbegin','<button id="jumpPair" class="dl-skip">Compare this site on both maps</button>')
    text('#labCaption',errorsOnly ? 'Validation errors' : letters[lab.set]+' · '+sets[lab.set])
    $$('#lab [data-lab-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.labView===view)))
    html('#labReadout',labels.map((label,y)=>`<span>${mark(y)}${all.filter(({p})=>p[2]===y).length} ${label}</span>`).join('') +
      (errorsOnly ? '<button id="labTraining">Back to training data</button>' :
        `<span title="Number of boxes with at least one example in the 4 by 4 grid">${coverage(chosen)}/16 cells covered</span>`))
    const note = run ? `Striped ≈ ${labels[1]}, plain ≈ ${labels[0]}. Shapes show actual labels.` : 'Readings run from 0 to 1. Select a point or open Rows.'
    if (view === 'plot') {
      html('#labGraph',`<div class="dl-plot"><span>${axes[1]}</span>
        <canvas role="img" aria-label="${axes[1]} against ${axes[0]}. ${note} Use Rows to read all values."></canvas>
        <b>${axes[0]}</b></div><p>${note}</p>`)
    } else {
      html('#labGraph',`<button class="dl-skip">Skip rows to ${errorsOnly?'results':'model'}</button><div class="dl-table" role="region" aria-label="Sample readings" tabindex="0">
        <table><thead><tr><th>ID</th><th>${axes[0]}</th><th>${axes[1]}</th><th>Actual</th>${errorsOnly?'<th>Model</th>':''}</tr></thead>
        <tbody>${all.map(({p,id,pred},i)=>`<tr data-lab-row="${i}"><td><button aria-label="Plot ${id}">${id}</button></td>
          <td>${p[0].toFixed(5)}</td><td>${p[1].toFixed(5)}</td><td>${mark(p[2])}${labels[p[2]]}</td>
          ${errorsOnly?`<td>${labels[pred]}</td>`:''}</tr>`).join('')}</tbody></table></div>
        <p>Pick a row to locate it on the plot. Readings range from 0 to 1.</p>`)
    }
    if (!errorsOnly) $('#labGraph').insertAdjacentHTML('beforeend',`<details class="dl-range"><summary>Coverage and extremes</summary>
      <p>${axes.map((name,i)=>{const a=chosen.map(p=>p[i]);return name+' '+Math.min(...a)+' to '+Math.max(...a)}).join(' · ')}.
      A cell counts if one or more sites fall in it. The 4 × 4 grid shows gaps, but cannot tell us whether labels are reliable or extreme readings are errors.</p></details>`)
    html('#labItem',`<button data-lab-step="-1" aria-label="Previous example">${icon('arrow')}</button>
      <div aria-live="polite"></div><button data-lab-step="1" aria-label="Next example">${icon('arrow')}</button>`)
    window.LRBoundary?.sync({world,set:lab.set,method:lab.method,axes,labels,sample:sample(),validation:data.validation,run,view,errorsOnly,draw,
      plot() { view='plot'; errorsOnly=false; row=0; renderChart(); focusChart() }})
    readRow()
  }
  function readRow() {
    const {p,id,pred} = records()[row]
    html('#labItem div',`<b>${id} ${mark(p[2])}${labels[p[2]]}${errorsOnly?' → '+labels[pred]:''}</b>
      <span>${axes[0]} ${p[0].toFixed(5)}</span><span>${axes[1]} ${p[1].toFixed(5)}</span>
      ${errorsOnly && result().grid[cell(p)]!==pred?`<small>Shading uses the cell center. The model predicts ${labels[pred]} at this exact site.</small>`:''}`)
    if (view==='plot') return draw()
    $$('#labGraph tbody tr').forEach((tr,i)=>tr.toggleAttribute('data-selected',row===i))
    const box=$('#labGraph .dl-table'), tr=$('#labGraph tr[data-selected]')
    box.scrollTop = tr.offsetTop - box.clientHeight / 2
  }
  const dims = canvas => ({left:34,top:11,w:canvas.clientWidth-46,h:canvas.clientHeight-39})
  // Keep the worker's top-down, cell-centred grid. Hatch the second class
  // and trace edges so neither the hue nor the approximate fill is a label.
  function drawRegions(ctx,grid,w,h) {
    const map=document.createElement('canvas')
    map.width=map.height=100
    const g=map.getContext('2d')
    const a=w/100,b=h/100
    ctx.save()
    ctx.beginPath()
    grid.forEach((v,i)=>{
      const x=i%100, y=Math.floor(i/100)
      g.fillStyle=v?'#bce6de':'#f8d7bd'
      g.fillRect(x,y,1,1)
      if (v && (!x || !grid[i-1])) {
        let n=1
        while(x+n<100 && grid[i+n]) n++
        ctx.rect(x*a,y*b,n*a,b+.2)
      }
    })
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(map,0,0,w,h)
    ctx.clip()
    ctx.beginPath()
    for(let i=0;i<w+h;i+=11) {ctx.moveTo(i,0);ctx.lineTo(i-h,h)}
    ctx.strokeStyle='#28736a88'
    ctx.lineWidth=1
    ctx.stroke()
    ctx.restore()
    ctx.beginPath()
    grid.forEach((v,i)=>{
      const x=i%100*a,y=Math.floor(i/100)*b
      if(i%100 && grid[i-1]!==v) {ctx.moveTo(x,y);ctx.lineTo(x,y+b)}
      if(i>=100 && grid[i-100]!==v) {ctx.moveTo(x,y);ctx.lineTo(x+a,y)}
    })
    ctx.strokeStyle='#254940'
    ctx.lineWidth=1.5
    ctx.stroke()
  }
  function draw() {
    const canvas = $('#labGraph canvas')
    if (!canvas || !canvas.clientWidth || !data) return
    const ctx = canvas.getContext('2d'), scale = Math.min(3,devicePixelRatio || 1)
    canvas.width = canvas.clientWidth * scale
    canvas.height = canvas.clientHeight * scale
    ctx.scale(scale,scale)
    const {left,top,w,h} = dims(canvas)
    ctx.translate(left,top)
    const grid = result()?.grid
    ctx.fillStyle = '#fffefa'
    ctx.fillRect(0,0,w,h)
    if (grid) drawRegions(ctx,grid,w,h)
    ctx.strokeStyle = '#153b3145'
    ctx.lineWidth = 1
    ctx.fillStyle = '#435f57'
    ctx.font = '12px monospace'
    for (let i=0;i<=4;i++) {
      const x=w*i/4, y=h-h*i/4
      ctx.beginPath()
      ctx.moveTo(x,0);ctx.lineTo(x,h)
      ctx.moveTo(0,y);ctx.lineTo(w,y)
      ctx.stroke()
      ctx.textAlign='center'
      ctx.fillText(i/4,x,h+18)
      ctx.textAlign='end'
      ctx.fillText(i/4,-7,y+4)
    }
    const all = records()
    function point({p:[x,y,c]},active) {
      ctx.save()
      ctx.translate(x*w,(1-y)*h)
      if (active) {
        ctx.beginPath()
        ctx.arc(0,0,10,0,Math.PI*2)
        ctx.lineWidth=2
        ctx.strokeStyle='#12382f'
        ctx.fillStyle='#ffdc73'
        ctx.fill()
        ctx.stroke()
      }
      ctx.fillStyle=colors[c]
      ctx.strokeStyle='#fffef5'
      ctx.lineWidth=1.5
      ctx.beginPath()
      if (c) {ctx.rotate(Math.PI/4);ctx.rect(-4.3,-4.3,8.6,8.6)}
      else ctx.arc(0,0,5.1,0,Math.PI*2)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    all.forEach((entry,i)=>{if(row!==i) point(entry,false)})
    point(all[row],true)
    window.LRBoundary?.paint(ctx,w,h)
  }
  function pickPoint(e) {
    const {left,top,w,h}=dims(e.target)
    const near=[]
    records().forEach(({p:[x,y]},i)=>{
      const dist=(x*w+left-e.offsetX)**2+((1-y)*h+top-e.offsetY)**2
      if (dist<=18**2) near.push({i,dist})
    })
    if (!near.length) return
    near.sort((a,b)=>a.dist-b.dist)
    const group=near.filter(p=>Math.sqrt(p.dist)<=Math.sqrt(near[0].dist)+4)
    const repeat=e.target.dataset.tap===group.map(p=>p.i).join(',')
    row=group[repeat?(group.findIndex(p=>p.i===row)+1)%group.length:0].i
    e.target.dataset.tap=group.map(p=>p.i).join(',')
    readRow()
    if (group.length>1) $('#labItem div').insertAdjacentHTML('beforeend','<small>Select again to cycle through nearby sites.</small>')
    if ($('#labItem').getBoundingClientRect().bottom>innerHeight) $('#labItem').scrollIntoView({block:'nearest',behavior:'instant'})
  }

  function comparison(run) {
    const prev = last(run)
    const missed = run.totals.map((n,i)=>n-run.correct[i])
    let note
    if (!prev || (prev.set!==run.set && prev.method!==run.method)) {
      note = lab.runs.length > 1
        ? 'Both the dataset and model changed. To separate their effects, keep this model and try a different dataset.'
        : 'Keep this model and switch datasets. Which class do you expect to improve?'
    } else {
      const sameModel = prev.method === run.method
      const fixed = prev.misses.filter(i=>!run.misses.includes(i)).length
      const added = run.misses.filter(i=>!prev.misses.includes(i)).length
      const held = sameModel ?
        `With ${FieldModels[run.method].name}, dataset ${letters[prev.set]} → ${letters[run.set]}` :
        `On dataset ${letters[run.set]}, ${FieldModels[prev.method].name} → ${FieldModels[run.method].name}`
      const before = prev.totals.map((n,i)=>n-prev.correct[i])
      note = `<b>${fixed} fixed · ${added} new ${added===1?'error':'errors'}</b> · ${held}.<br>False alarms ${before[0]} → ${missed[0]} · Misses ${before[1]} → ${missed[1]}.`
      if (guided && run.key===14 && prev.key===10)
        note = `<b>${before[0]-missed[0]} fewer false alarms. ${missed[1]-before[1]} new missed ice site.</b> ${held}.<br>False alarms ${before[0]} → ${missed[0]} · Misses ${before[1]} → ${missed[1]}.`
    }
    const empty = run.correct.indexOf(0)
    if (empty>=0) note = `<strong>It missed every “${labels[empty]}” case.</strong> ` + note
    else if (missed[1] > 0 && missed[0] === 0) note = `It found all “${labels[0]}” cases but missed ${missed[1]} in “${labels[1]}”. ` + note
    if (guided && run.key===5) note = '<strong>It labeled every site rock.</strong> Only 2 of 48 training sites had ice. With so little evidence for ice, the model learned a rule that never predicts it.'
    const forecast=lab.runs.find(r=>r.guess)
    if (forecast===run) note+=`<br><b>Your B prediction · ${safe(forecast.guess)}</b> · ${forecast.totals[1]-forecast.correct[1]} misses, ${forecast.totals[0]-forecast.correct[0]} false alarms.`
    else if (guided && forecast) note+=`<br><small>Earlier prediction for B · ${safe(forecast.guess)}</small>`
    return note
  }
  // Prices model a hypothetical policy. They do not alter fitting or accuracy.
  function maps() {
    if (world!=='mars') return []
    const pair = [10,14].map(k=>lab.runs.find(r=>r.key===k))
    return pair.every(Boolean) ? pair : []
  }
  function losses() {
    return maps().map(r=>{
      const alarms=r.totals[0]-r.correct[0], misses=r.totals[1]-r.correct[1]
      const cost=alarms+misses*(lab.price || 1)
      return {r, alarms, misses, cost}
    })
  }
  function policy() {
    if (!maps().length || ![10,14].includes(key())) return ''
    return '<section id="labPolicy" aria-labelledby="policyTitle">'+
      '<div><h3 id="policyTitle">What is one missed ice site worth?</h3>'+
      '<p>A false alarm wastes one drill. Set a price for missing ice, then see which map costs less.</p>'+
      '<label for="missPrice">One miss costs <strong id="drillPrice"></strong></label>'+
      '<input id="missPrice" type="range" min="1" max="10" step="1" value="'+(lab.price || 1)+'">'+
      '<div class="price-scale"><span>1 drill</span><span>10 drills</span></div></div>'+
      '<div><div id="labLosses"></div><p id="costChoice" aria-live="polite"></p>'+
      '<div class="price-actions"><button data-recommend="10">Choose straight line</button><button data-recommend="14">Choose curve</button></div></div></section>'
  }
  function updatePrice() {
    if (!$('#missPrice')) return
    const price=lab.price=Number($('#missPrice').value)
    const pairs=losses()
    const scale=Math.max(...pairs.map(row=>row.alarms+10*row.misses),1)
    text('#drillPrice',price+(price===1?' drill':' drills'))
    $('#missPrice').setAttribute('aria-valuetext',$('#drillPrice').textContent)
    html('#labLosses',pairs.map(({r,alarms,misses,cost})=>
      '<p><b>'+FieldModels[r.method].name+' · '+pct(r.score)+'</b></p>'+
      '<div class="price-total">'+alarms+' false alarms + '+misses+(misses===1?' miss':' misses')+' × '+price+' <strong>= '+cost+'</strong></div>'+
      '<div aria-hidden="true" class="price-line"><i style="width:'+100*alarms/scale+'%"></i><i style="width:'+100*misses*price/scale+'%"></i></div>'
    ).join(''))
    const diff=pairs[0].cost-pairs[1].cost
    text('#costChoice',diff===0?'Same cost. Which kind of error would you rather avoid?':
      (diff>0?'The curve':'The straight line')+' saves '+Math.abs(diff)+(Math.abs(diff)===1?' drill.':' drills.')+
      (diff>0?' Try raising the cost of a miss.':' Its lower accuracy hides the saving.'))
  }
  function decisionNote(run) {
    if (!maps().includes(run) || !lab.price) return ''
    return ['Hypothetical cost per false alarm = 1 drill. Cost per miss = '+lab.price+' drill(s).',
      ...losses().map(({r,alarms,misses,cost})=>title(r)+'   '+alarms+' false alarms + '+misses+' misses × '+lab.price+' = '+cost+' drills.'),
      'This comparison uses validation cases. It cannot guarantee the cost on new sites.',''].join('\n')
  }
  // Keep the student's explanation with this exact pair, across switches in
  // the current page. The exported note contains only this world's lab work.
  function downloadNote() {
    const run = result()
    if (!run) return
    const rows = lab.runs.map(r=>{
      const group = data.samples[r.set]
      const counts = labels.map((name,y)=>group.filter(p=>p[2]===y).length+' '+name)
      const score = labels.map((name,y)=>r.correct[y]+'/'+r.totals[y]+' '+name)
      return [title(r)+' · '+sets[r.set], 'Training   '+counts.join(' / ')+' · '+coverage(group)+'/16 cells covered',
        r.guess ? 'Prediction before training   '+r.guess : '',
        window.LRBoundary?.summary(r) || '',
        'Validation   '+score.join(' · ')+' · '+pct(r.score)+' balanced accuracy',
        ...r.misses.map(i=>caseId(i)+'   '+data.validation[i].slice(0,2).join(', ')+'   '+labels[data.validation[i][2]]+' → '+labels[r.val[i]])].filter(Boolean).join('\n')
    })
    const note = [
      'LabelRush · '+Lessons[world].title, 'My choice   '+title(run),
      lab.notes[run.key]?.text.trim() || 'No explanation recorded · practice only.',
      'Simulated data · '+axes.join(' × ')+' · 48 training examples per survey',
      'All runs use the same 100 validation cases. Each class contributes half the score.',
      decisionNote(run)+rows.join('\n\n')
    ].join('\n\n')
    sendFile(new Blob([note],{type:'text/plain;charset=utf-8'}),'LabelRush-'+world+'-lab.txt')
  }
  function nextStep(run) {
    const prev=last(run)
    if (guided && run.key===5) return '<button data-next="10">Keep model · train on C</button>'
    if (guided && pickedLine) return '<button data-defend>Review the cost</button>'
    if (guided && run.key===10) return '<button data-next="14">Keep C · train support vector machine</button>'
    if (prev && prev.set!==run.set && prev.method!==run.method)
      return `<button data-next="${run.set*5+prev.method}">Try ${letters[run.set]} with the earlier model</button>`
    if (guided && run.key===14) return '<button data-defend>Set the cost of a miss</button>'
    return ''
  }
  // Two regions on the same instrument. Both crosshairs refer to one validation ID.
  function pairReport(run) {
    const prev=last(run)
    if (!prev) return ''
    const kinds=['New error','Fixed','Still wrong','Still right']
    const rows=data.validation.map((p,i)=>{
      const kind=prev.val[i]===p[2] ? (run.val[i]===p[2]?3:0) : (run.val[i]===p[2]?1:2)
      return {p,i,kind}
    }).sort((a,b)=>a.kind-b.kind)
    return `<details class="dl-pair"><summary>Compare maps · ${rows.filter(r=>r.kind<2).length} changed, ${rows.filter(r=>r.kind>=2).length} unchanged</summary>
      <p>Same 100 validation sites · 48 training sites per run · no credits spent. Ring = selected site. Striped ≈ ${labels[1]}, plain ≈ ${labels[0]}.</p>
      <p id="pairReading" aria-live="polite"></p>
      <div class="dl-maps">${[prev,run].map((r,i)=>`<figure><figcaption>${i?'Now':'Before'} · ${title(r)} · ${pct(r.score)}</figcaption>
        <canvas aria-hidden="true" width="600" height="330"></canvas><b data-call></b>
        ${labels.map((label,j)=>label+' '+r.correct[j]+'/'+r.totals[j]).join(' · ')}</figure>`).join('')}</div>
      <button class="dl-skip">Skip table to explanation</button><div class="dl-table" role="region" aria-label="All 100 validation cases" tabindex="0">
      <table><thead><tr><th>Site</th><th>Change</th><th>${axes[0]}</th><th>${axes[1]}</th><th>Actual</th><th>Before</th><th>Now</th></tr></thead>
      <tbody>${rows.map(({i,p,kind})=>`<tr><td><button data-pair="${i}">${caseId(i)}</button></td><td>${kinds[kind]}</td><td>${p[0].toFixed(5)}</td><td>${p[1].toFixed(5)}</td><td>${labels[p[2]]}</td><td>${labels[prev.val[i]]}</td><td>${labels[run.val[i]]}</td></tr>`).join('')}</tbody></table></div></details>`
  }
  function showPair(i) {
    const now=result(), prev=last(now), [x,y,label]=data.validation[i]
    const mismatch=[prev,now].some(r=>r.grid[cell([x,y])]!==r.val[i])
    text('#pairReading',`${caseId(i)} · ${axes[0]} ${x} · ${axes[1]} ${y} · Actual ${labels[label]} · ${labels[prev.val[i]]} → ${labels[now.val[i]]}`+
      (mismatch?' · Shading uses the cell center. The table shows exact predictions.':''))
    $$('#labResults [data-pair]').forEach(b=>b.closest('tr').toggleAttribute('data-selected',Number(b.dataset.pair)===i))
    $$('.dl-maps canvas').forEach((el,k)=>{
      const c=el.getContext('2d')
      el.nextElementSibling.textContent=caseId(i)+' → '+labels[[prev,now][k].val[i]]
      c.clearRect(0,0,600,330)
      c.save()
      c.translate(64,14)
      drawRegions(c,[prev,now][k].grid,500,250)
      c.fillStyle='#153b31'
      c.font=(el.clientWidth<350?'30':'22')+'px Manrope, sans-serif'; c.textAlign='center'
      c.fillText('0',0,278); c.fillText('1',500,278); c.fillText(axes[0],250,288)
      c.fillText('1',-18,18); c.fillText('0',-18,250)
      c.save(); c.rotate(-Math.PI/2); c.fillText(axes[1],-125,-30); c.restore()
      c.translate(x*500,(1-y)*250)
      c.beginPath(); c.arc(0,0,14,0,Math.PI*2); c.strokeStyle='#ffdc73'; c.lineWidth=7; c.stroke()
      c.strokeStyle='#12382f'; c.lineWidth=3; c.stroke()
      c.fillStyle=colors[label]; c.beginPath()
      if (label) {c.rotate(Math.PI/4);c.rect(-3,-3,6,6)} else c.arc(0,0,4,0,Math.PI*2)
      c.fill();c.restore()
    })
  }
  function results() {
    const panel=$('#labResults')
    const run=result()
    panel.hidden = !lab.runs.length
    if (panel.hidden) return panel.replaceChildren()
    const missedCase=run?.misses.find(i=>data.validation[i][2]===1)
    if (guided && !run) {
      panel.hidden=true
      return panel.replaceChildren()
    }
    html('#labResults',`${run ? `<div class="dl-report">
      <div><h3>${guided ? 'Validation results' : '<span>03</span> Check the fit'}</h3><p>${title(run)} · 100 validation cases</p>
        <div class="dl-measures"><div><strong data-lab-score>${pct(run.score)}</strong>Balanced accuracy</div>
          ${labels.map((label,i)=>`<div><strong data-lab-recall="${i}">${run.correct[i]} / ${run.totals[i]}</strong>${mark(i)}${label} correct</div>`).join('')}
        </div><p>Balanced accuracy averages the two class success rates.</p>
      </div>
      <div><p>${comparison(run)}</p><div class="dl-links">
        ${missedCase!=null?`<button data-lab-back="miss">See missed ${labels[1].toLowerCase()} · ${caseId(missedCase)}</button>`:''}
        ${nextStep(run)}
        <button data-lab-back="plot">See boundary ${icon('chart')}</button>
        ${run.misses.length?`<button data-lab-back="errors">Inspect errors (${run.misses.length}) ${icon('scan')}</button>`:''}
      </div></div></div>` : ''}
      ${run ? (window.LRBoundary?.report(run) || '') : ''}
      ${run && (!guided || root.dataset.lesson==='4') ? policy() : ''}
      ${run ? pairReport(run) : ''}
      ${run ? `<details class="dl-notes">
        <summary>Explain your choice · ${title(run)}</summary>
        <label for="labNote">What did the sample cover? Why does this boundary fit? Cite one class result and one risk.</label>
        <textarea id="labNote" rows="3" maxlength="1600" placeholder="I chose dataset ${letters[run.set]} because…">${safe(lab.notes[run.key]?.text || '')}</textarea>
        <div><button id="labExport">Download lab note ${icon('download')}</button><small>Includes this explanation and all your runs here. Download before reloading.</small></div>
      </details>` : ''}
      <div class="dl-history"><b>${lab.runs.length>1?'Your runs · last viewed first':'Your first run'}</b>
        ${lab.runs.map(r=>`<button data-lab-run="${r.key}" aria-pressed="${run===r}">${title(r)} <b>${pct(r.score)}</b></button>`).join('')}
      </div>${run ? `<div class="dl-independent"><p>Which mistake can you live with? Defend one map, then try unfamiliar data.</p><button data-transfer>Transfer check</button></div>` : ''}`)
    updatePrice()
    const pair = panel.querySelector('.dl-pair')
    if (pair) pair.ontoggle=()=>{ if (pair.open && !pair.querySelector('[data-selected]')) showPair(+pair.querySelector('[data-pair]').dataset.pair) }
  }
  function focusChart() {
    const chart = $('#labChart')
    chart.focus({preventScroll:true})
    chart.scrollIntoView({block:'nearest',behavior:quiet?'instant':'smooth'})
  }
  html('#labWorld',Object.keys(LabSamples).map(id=>`<option value="${id}">${Lessons[id].title}</option>`).join(''))
  html('#labMethod',FieldModels.map((m,i)=>`<option value="${i}">${m.name}</option>`).join(''))
  html('#labChoices',sets.map((name,i)=>`<button data-lab-set="${i}"><b>${letters[i]}</b>${name}<i aria-hidden="true"></i></button>`).join(''))
  busy(false)
  root.addEventListener('input',e=>{
    if (e.target.id==='labGuess' && !ticket) text('#labStatus','')
    if (e.target.id==='missPrice') updatePrice()
    if (e.target.id==='labNote') lab.notes[key()]={text:e.target.value,price:lab.price}
  })
  $('#labMethod').addEventListener('change',e=>choose(lab.set,+e.target.value))
  root.addEventListener('click', e=>{
    if (e.target.matches('#labGraph canvas')) return window.LRBoundary?.consumeClick(e) || pickPoint(e)
    const item=e.target.closest('[data-lab-row]') || e.target.closest('button')
    if (!item) return
    const {labSet,labView,labRow,labStep,labRun,labBack} = item.dataset
    if (item.id==='jumpPair') {
      const i=result().misses[row]
      $('.dl-pair').open=true
      showPair(i)
      return $('[data-pair="'+i+'"]').focus()
    }
    if (item.classList.contains('dl-skip')) {
      if (item.closest('.dl-pair')) return $('.dl-notes summary').focus()
      if (guided) return ($('#labForecast').hidden ? $('.dl-links button') || $('#labTrain') : $('#labGuess')).focus()
      return $(errorsOnly?'#labResults':'#labMethod').focus()
    }
    if (item.id==='labGuide') {
      if (!guided) return beginLesson()
      leaveLesson()
      $('#labGuide').focus()
      return
    }
    if (item.dataset.next!=null) {
      if (ticket) return $('#labTrain').focus()
      const k=+item.dataset.next
      const cached=lab.runs.find(r=>r.key===k)
      if (cached) lab.runs=[cached,...lab.runs.filter(r=>r!==cached)]
      choose(Math.floor(k/5),k%5)
      if (cached) {
        const heading=innerWidth<=900 ? $('.dl-report') : $('#labTitle')
        heading.tabIndex=-1
        heading.focus({preventScroll:true})
        return heading.scrollIntoView({block:'start'})
      }
      $('#labTrain').focus()
      return train()
    }
    if (item.hasAttribute('data-defend') && $('#missPrice')) {
      $('#labPolicy').scrollIntoView({block:'center'})
      return $('#missPrice').focus({preventScroll:true})
    }
    if (item.dataset.recommend) {
      const match = maps().find(r=>r.key===+item.dataset.recommend)
      if (!match) return
      if (match!==result()) {
        lab.runs=[match,...lab.runs.filter(r=>r!==match)]
        pickedLine=guided && match.key===10
        choose(match.set,match.method,lab.price)
      }
      if (lab.notes[match.key]) lab.notes[match.key].price=lab.price
      $('.dl-notes').open=true
      $('#labNote').focus({preventScroll:true})
      return $('.dl-notes').scrollIntoView({block:'center'})
    }
    if (item.hasAttribute('data-defend')) {
      $('.dl-notes').open=true
      return $('#labNote').focus()
    }
    if (item.dataset.pair!=null) return showPair(+item.dataset.pair)
    if (item.id==='labTrain') return train()
    if (item.id==='labExport') return downloadNote()
    if (labSet!=null) return choose(+labSet,lab.method)
    if (labStep) {
      const n = records().length
      row = (row+Number(labStep)+n)%n
      return readRow()
    }
    if (labView) {
      view = labView
      return renderChart()
    }
    if (labRun!=null) {
      const run=lab.runs.find(r=>r.key===+labRun)
      lab.runs=[run,...lab.runs.filter(r=>r!==run)]
      choose(run.set,run.method)
      $('#labResults').focus({preventScroll:true})
      $('#labResults').scrollIntoView({block:'nearest'})
      return
    }
    if (labBack || labRow!=null || item.id==='labTraining') {
      row = Number(labRow || 0)
      if (labRow==null) errorsOnly = labBack==='errors' || labBack==='miss'
      if (labBack==='miss') row=result().misses.findIndex(i=>data.validation[i][2]===1)
      view='plot'
      renderChart()
      focusChart()
    }
  })
  new ResizeObserver(draw).observe($('#labGraph'))
  document.fonts.ready.then(draw)
  window.LRDataLab = Object.freeze({select,cancel,beginLesson,leaveLesson})
})()
