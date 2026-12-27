// The guided practice and its inspector reuse the simulator's validation-only worker.
// No campaign data, local storage, test scores or user code are used here.
;(function () {
  'use strict'
  const dialog = $('#flight'), body = $('#flightBody')
  const baseline = () => ({ pack: 50, method: 4, channels: 6, mask: 0 })
  const stamp = i => 'V' + String(i+1).padStart(3, '0')
  const name = plan => FieldModels[plan.method].name
  const bill = plan => Power.plan('mars', plan, FieldModels[plan.method].code)
  const metric = val => LRModel.evaluate(Challenges.mars.validation, val)
  const stop = () => {
    serial++
    if (busy) LRLandingDemo.cancel()
    busy = false
  }
  let serial = 0, busy = false, log = [], current, retryPlan, returnToFlight = false

  function close() {
    if (!dialog.open) return
    stop()
    dialog.close()
    body.replaceChildren()
    if (location.hash === '#challenge') history.replaceState(null, '', '#cover')
  }
  function show(content, simulator=false) {
    const breadcrumb = dialog.querySelector('.ft-top span')
    breadcrumb.innerHTML = icon('compass') + ' Mars &nbsp; / &nbsp; ' + (simulator ? 'Simulator' : 'Quick challenge')
    $('#ftClose').setAttribute('aria-label', simulator ? 'Close comparison' : 'Close challenge')
    body.innerHTML = content
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    const title = $('#flightTitle')
    title.focus({ preventScroll:true })
    if (!quiet) body.animate([{ opacity:.64, transform:'translateY(4px)' },{ opacity:1, transform:'none' }],{duration:210,easing:'ease-out'})
  }
  const heading = s => `<h2 id="flightTitle" tabindex="-1">${s}</h2>`
  const button = (action, label, cls='') => `<button data-ft="${action}" class="${cls}">${label}</button>`
  function open() {
    if (dialog.open) return
    log = []
    show(`<div class="ft-sky">
      <div class="ft-eyebrow">${icon('signal')} Ares Basin &nbsp; / &nbsp; Sol 46</div>
      ${heading('One shot at ice.')}
      <p>One drill bit left. The crew’s plan costs <b>13 credits.</b> You have <b>12.</b></p>
    </div>
    <div class="ft-mission ft-launch">
      <div class="ft-goals">
        <p>${icon('target')}<span>Reach <b>90% balanced accuracy</b> on 100 sites.</span></p>
        <p>${icon('flag')}<span>Keep <b>1 credit</b> and <b>1 power unit</b> in reserve.</span></p>
      </div>
      <div class="ft-acts">${button('start','Test the first plan '+icon('arrow'),'ft-go')}<span>Practice leaves your game untouched.</span></div>
    </div>`)
  }
  async function measure(plan) {
    if (busy) return
    busy = true
    retryPlan = plan
    const ticket = ++serial
    show(`<div class="ft-mission ft-pending">
      ${heading(state === 'ready' ? 'Training on Mars.' : 'Starting Python.')}
      <div role="status" class="lp-working">${name(plan)} · ${plan.pack+2} training sites · 100 validation sites</div>
      ${button('cancel','Cancel run','ft-line')}
    </div>`)
    try {
      const result = await LRLandingDemo.measure(plan)
      if (ticket !== serial || !dialog.open) return
      log.push({plan, ...result, power:bill(plan)})
      display()
    } catch (e) {
      if (ticket !== serial) return
      show(`<div class="ft-mission">${heading('Training stopped.')}<p>${safe(String(e.message).slice(0,200))}</p>
        <div class="ft-acts">${button('retry','Try again','ft-go')}${button('close','Back to the game','ft-line')}</div></div>`)
    } finally { if (ticket === serial) busy = false }
  }
  function change(plan, key) {
    return key === 'sites' ? {...plan,pack:10} : {...plan,method:1}
  }
  function option(plan, key) {
    const next = change(plan,key), b = bill(next)
    const title = key === 'sites' ? 'Buy fewer sites' : 'Switch models'
    const note = key === 'sites' ? 'Train on 12 sites instead of 52.' : 'Try Gaussian Bayes on the same sites.'
    return button(key, `${icon(key === 'sites' ? 'map' : 'chip')}<span><b>${title}</b><span>${note}</span><small>${b.total} credits &nbsp;·&nbsp; ${b.load} power</small></span>${icon('arrow')}`, 'ft-option')
  }
  // An orbital mission patch for the completed practice route.
  const patch = `<svg class="ft-patch" aria-hidden="true" viewBox="0 0 94 78" fill="none">
    <circle cx="47" cy="39" r="29" fill="#ffda64" stroke="#feebad" stroke-width="2"/>
    <circle cx="47" cy="39" r="24.5" stroke="#b87726" stroke-width="1.15"/>
    <path d="M24 28C-18 60 17 74 68 45C101 26 94 15 73 18" stroke="#fff1bc" stroke-width="1.6"/>
    <path d="M35 39L44 48L61 29" stroke="#073338" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M19 4l1.9 6.1L27 12l-6.1 1.9L19 20l-1.9-6.1L11 12l6.1-1.9ZM81 49l1.4 4.6L87 55l-4.6 1.4L81 61l-1.4-4.6L75 55l4.6-1.4Z" fill="#fff1bc"/>
    <circle cx="71" cy="7" r="1.8" fill="#ffda64"/><circle cx="16" cy="67" r="1.5" fill="#ffda64"/>
  </svg>`
  function display() {
    const active = log.at(-1), prev = log.at(-2), {plan,power,score} = active
    const end = plan.pack===10 && plan.method===1
    const target = score >= Challenges.mars.target, pass = target && hasReserve(power)
    const question = !prev ? 'What would you change?' : end ? (pass?'Ready for the rover.':'Review the trade-offs.') :
        target ? 'Can you spare a credit?' : 'Can you get back to 90%?'
    const explain = !prev ?
      'You cleared 90%, but the rover has 8 power units. This plan needs 9. What can you cut?' :
      end ? (pass ? 'You cleared 90% with credits and power to spare.' : 'Check the score and the reserve, then try another route.') :
      (target ? 'The new model fits on board. All 12 credits are gone. Will a smaller sample still point the crew to ice?' :
        'You saved power, but the score slipped. Can a different model find ice with the same 12 sites?')
    const next = (plan.pack === 50 ? option(plan,'sites') : '') + (plan.method === 4 ? option(plan,'model') : '')
    const delta = prev ? (score-prev.score)/100 : 0
    const explanation = !prev ? '52 sites · Thermal scan + Elevation' : plan.pack !== prev.plan.pack ? 'Fewer sites, same model' : 'New model, same sites'
    let summary = ''
    if (end) {
      const truth = Challenges.mars.validation
      const corrections = active.val.filter((v,i)=>v!==prev.val[i] && v===truth[i][2]).length
      const introduced = active.val.map((v,i)=>v!==prev.val[i] && v!==truth[i][2]?i:-1).filter(i=>i>=0)
      const first= introduced[0]
      const call=first===undefined ? '' : active.val[first] ?
        'The model predicts ice at '+stamp(first)+'. Would you risk the last drill bit?' :
        'The model predicts rock at '+stamp(first)+'. Would you drive past it?'
      summary = `<div class="ft-summary"><b><span>${corrections} fixed</span><span>${introduced.length} new error${introduced.length===1?'':'s'}</span></b>${call ? '<small>'+call+'</small>' : ''}</div>`
    }
    const table = log.map(({plan:p,score:s,power:b},i)=>`<tr ${i===log.length-1?'class="ft-active"':''}>
      <th scope="row">${pad(i+1)}</th><td>${name(p)}</td><td>${p.pack+2}</td>
      <td>${fmt(s)}</td><td class="${b.total>12?'ft-bad':''}">${b.total}</td><td class="${b.load>8?'ft-bad':''}">${b.load}</td></tr>`).join('')
    show(`<div class="ft-lesson${end && pass?' ft-success':''}">
      <div class="ft-stats">
        <div class="ft-eyebrow">Plan ${pad(log.length)} &nbsp; / &nbsp; 03${end && pass ? patch : ''}</div>
        <strong>${fmt(score)}</strong><span>Balanced accuracy</span>
        <div class="ft-delta">${explanation}${prev?'<br>'+(delta>0?'+':'')+delta.toFixed(2)+' percentage points':''}</div>
        <div class="pw-panel">${resourceGauge(power)}
          <div aria-live="polite" class="pw-line${power.ok?'':' pw-warn'}">${power.ok ?
            credit(power.left)+' left · '+(power.cap-power.load)+' power unit'+(power.cap-power.load===1?'':'s')+' left' :
            'One credit short. Extra power costs '+credit(power.rent)+'.'}</div></div>
      </div>
      <div class="ft-action">${heading(question)}<p>${explain}</p>
       ${next}${summary}
       ${end ? `<div class="ft-acts">${button('inspect','Inspect changes '+icon('arrow'),'ft-go')}${button('other','Try the other order','ft-line')}</div>`:''}
      </div>
    </div>
    <div class="ft-receipt">
     <h3>Same sensors. Same 100 validation sites.</h3>
     <div class="ft-scroll" tabindex="0" role="region" aria-label="Plan history"><table>
      <thead><tr><th>Plan</th><th>Model</th><th>Sites</th><th>Score</th><th>Credits</th><th>Power</th></tr></thead>
      <tbody>${table}</tbody></table></div>
     <div class="ft-acts">${prev&&!end?button('inspect','Inspect changes','ft-line'):''}${prev?button('undo','Undo last step','ft-line'):''}
      ${button('close','Close practice','ft-line')}
      ${end?button('play','Open Mars '+icon('arrow'),'ft-next'):''}</div>
    </div>`)
  }
  function inspect(pair, fromGuide=false) {
    if (!pair?.before || !pair.after) return
    returnToFlight=fromGuide
    const {before,after,trial,reference,insight}=pair
    const labels=Challenges.mars.labels
    const groups={introduced:[],fixed:[],missed:[],both:[]}
    Challenges.mars.validation.forEach((site,i)=>{
      const a=before.val[i]===site[2],b=after.val[i]===site[2]
      groups[a ? (b?'both':'introduced') : (b?'fixed':'missed')].push(i)
    })
    current={...pair,groups}
    const titles={introduced:'New errors',fixed:'Fixed',missed:'Still wrong',both:'Still right'}
    const planRow=(data,plan,label)=>{
      const {totals,correct}=metric(data.val)
      return `<tr><th scope="row">${label}</th><td>${name(plan)}<small>${plan.pack+2} sites · ${Catalog.sensors('mars',plan).map(v=>v.name).join(' + ')||'Coordinates only'}</small></td>
       <td data-title="Rock">${correct[0]}/${totals[0]}</td><td data-title="Ice">${correct[1]}/${totals[1]}</td><td data-title="Score">${fmt(data.score)}</td></tr>`
    }
    const tabs=Object.entries(groups).map(([k,a])=>`<button data-filter="${k}" aria-controls="ftCase" ${!a.length?'disabled':''}><i aria-hidden="true"></i>${titles[k]} <b>${a.length}</b></button>`).join('')
    const diff = (after.score-before.score)/100
    const movement = diff===0 ? 'No score change' :
      (diff>0?'+':'−') + Math.abs(diff).toFixed(2) + ' percentage point' + (Math.abs(diff)===1?'':'s')
    show(`<div class="ft-details">
      <div class="ft-heading"><div>${heading('What changed?')}<p>${safe(insight)}</p></div>
       <div class="ft-score"><span>${fmt(before.score)} ${icon('arrow')} <strong>${fmt(after.score)}</strong></span>
       <small>${movement}</small></div></div>
      <div class="ft-scroll" tabindex="0" role="region" aria-label="Recall by class"><table>
       <thead><tr><th>Plan</th><th>Model and inputs</th><th>${labels[0]}</th><th>${labels[1]}</th><th>Score</th></tr></thead>
       <tbody>${planRow(before,reference,'Before')}${planRow(after,trial,'Now')}</tbody></table></div>
      <p class="ft-help">Balanced accuracy averages the share of rock sites and ice sites identified correctly.</p>
      <div class="ft-tabs" role="group" aria-label="Validation results">${tabs}</div>
      <div id="ftCase">
       <div class="ft-pick">
        <div class="ft-position"><label for="ftSelect">Validation site</label><small id="ftIndex"></small></div>
        <div class="ft-controls">
         <button type="button" data-ft="prev" aria-label="Previous site" aria-controls="ftReading" title="Previous site">${icon('arrow')}</button>
         <select id="ftSelect" aria-describedby="ftIndex" aria-controls="ftReading"></select>
         <button type="button" data-ft="next" aria-label="Next site" aria-controls="ftReading" title="Next site">${icon('arrow')}</button>
        </div>
       </div>
       <div id="ftReading" aria-live="polite" aria-atomic="true"></div>
      </div>
      <div class="ft-acts">${button('back',icon('arrow')+(fromGuide?'Back to challenge':'Back to simulator'),'ft-back ft-line')} ${button('play','Open Mars '+icon('arrow'),'ft-next')}</div>
    </div>`, !fromGuide)
    filter(Object.keys(groups).find(k=>groups[k].length))
  }
  function filter(key) {
    const rows = current.groups[key]
    if (!rows?.length) return
    $$('#flight [data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===key)))
    html('#ftSelect', rows.map(i=>`<option value="${i}">${stamp(i)}</option>`).join(''))
    site(rows[0])
  }
  function site(i) {
    const select = $('#ftSelect')
    select.value = String(i)
    const n = select.selectedIndex+1, count = select.options.length
    text('#ftIndex', n + ' of ' + count)
    // Keep keyboard focus on the last button pressed, even at a group boundary.
    $('#flight [data-ft=prev]').setAttribute('aria-disabled', String(n===1))
    $('#flight [data-ft=next]').setAttribute('aria-disabled', String(n===count))
    const {before,after}=current
    const {validation,labels}=Challenges.mars, truth=validation[i][2]
    const predicted=val=>`<b class="${val===truth?'ft-good':'ft-bad'}">${labels[val]} ${icon(val===truth?'check':'close')}</b>`
    const fact=after.val[i]===truth ?
      truth===1?'The crew found an ice pocket here.':'The crew can avoid wasting a drill bit here.' :
      truth===1?'A miss. The crew could drive past a source of water.':'A false alarm. The crew could waste its last drill bit on rock.'
    html('#ftReading',`<span class="ft-a11y">${stamp(i)}, site ${n} of ${count}. </span>${LREvidence.art('mars',truth)}<div>
     <div class="ft-call"><span>Actual <b>${labels[truth]}</b></span><span>Before ${predicted(before.val[i])}</span><span>Now ${predicted(after.val[i])}</span></div>
     <p>${fact}</p></div>`)
    if (!quiet && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('#ftReading').animate([{opacity:.55},{opacity:1}], {duration:150,easing:'ease-out'})
  }
  function goBack() { if (log.length) display(); else {close(); open()} }
  dialog.addEventListener('cancel',e=>{ e.preventDefault(); close() })
  $('#ftClose').addEventListener('click',close)
  dialog.addEventListener('change',e=>{if(e.target.id==='ftSelect')site(+e.target.value)})
  dialog.addEventListener('click',e=>{
    const trigger=e.target.closest('button')
    if(!trigger)return
    if(trigger.dataset.filter){
      filter(trigger.dataset.filter)
      // On short screens reveal the selected case, keeping the filters in view.
      const bottom = $('#ftCase').getBoundingClientRect().bottom
      const frame = dialog.getBoundingClientRect()
      const room = $('.ft-tabs').getBoundingClientRect().top-frame.top-$('.ft-top').offsetHeight-6
      if(bottom>frame.bottom && room>0)
        dialog.scrollBy({top:Math.min(room,bottom-frame.bottom),behavior:quiet?'instant':'smooth'})
      return
    }
    const action=trigger.dataset.ft
    if(action==='prev'||action==='next'){
      const select=$('#ftSelect')
      const option=select.options[select.selectedIndex+(action==='prev'?-1:1)]
      if(option)site(+option.value)
      return
    }
    if(action==='close')return close()
    if(action==='cancel'){stop();goBack();return}
    if(busy)return
    if(action==='play'){close(); LRLanding.playMars();return}
    if(action==='start')return measure(baseline())
    if(action==='retry')return measure(retryPlan)
    if(action==='back')return returnToFlight?display():close()
    const active=log.at(-1),prev=log.at(-2)
    if(action==='sites'||action==='model')return measure(change(active.plan,action))
    if(action==='undo'){log.pop();display()}
    if(action==='other'){
      const key=log[1].plan.pack===10?'model':'sites'
      log.splice(1)
      measure(change(baseline(),key))
    }
    if(action==='inspect')inspect({before:prev,after:active,reference:prev.plan,trial:active.plan,
      insight:prev.plan.method===active.plan.method?'Only the training sample size changed.':'Only the classifier changed.'},true)
  })
  window.LRFlight={open,close,inspect}
})()
