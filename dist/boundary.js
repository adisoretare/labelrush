// A student's straight line uses the same normalized readings as the fitted model.
// Only completed runs are scored. A new drawing cannot change an earlier result.
;(function () {
  'use strict'
  const panel = document.getElementById('labBoundary')
  const graph = document.getElementById('labGraph')
  const drafts = new Map()
  let lab, state, gesture, frame
  const get = id => panel.querySelector('#bl' + id)
  const active = () => lab.view === 'plot' && !lab.errorsOnly
  const fixed = n => Math.round(n * 100000)
  const unit = n => fixed(Math.min(1, Math.max(0, n))) / 100000
  const equal = (a,b) => a[0] === b[0] && a[1] === b[1]
  const same = (l,r) => l === r || !!(l && r && equal(l.a,r.a) && equal(l.b,r.b) && l.flip === r.flip)
  const point = p => '(' + p.join(', ') + ')'
  const mark = y => '<i class="dl-mark dl-m' + y + '" aria-hidden="true"></i>'
  const diagonal = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 17 17 7"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="5" r="3"/></svg>'

  // Scale five-place readings to exact integers before evaluating the determinant.
  // This includes vertical lines, and avoids treating a rounding error as a side.
  function rule({a,b,flip}) {
    const [x,y] = a.map(fixed), dx = fixed(b[0])-x, dy = fixed(b[1])-y
    const vertical = Math.abs(dy) > Math.abs(dx)
    const sides = vertical ? ['Left','Right'] : ['Above','Below']
    if ((vertical ? dy < 0 : dx < 0) !== flip) sides.reverse()
    const predict = ([u,v]) => {
      const cross = dx*(fixed(v)-y) - dy*(fixed(u)-x)
      return Number(flip ? cross > 0 : cross < 0)
    }
    return {sides,predict}
  }
  function description(line) {
    const {sides} = rule(line)
    return 'A ' + point(line.a) + ' → B ' + point(line.b) + '. ' +
      sides[0] + ' or on the line → ' + lab.labels[0] + '. ' + sides[1] + ' → ' + lab.labels[1] + '.'
  }
  function snapshot() {
    const l = state.line
    return l && {a:[...l.a],b:[...l.b],flip:l.flip}
  }
  function remember(line) {
    if (same(line,state.line)) return
    state.undo.push(state.line)
    if (state.undo.length > 100) state.undo.shift()
    state.line = line
  }
  function change(line, message) {
    state.anchor = null
    if (line && equal(line.a,line.b)) return update('Choose two different points. The previous line is unchanged.')
    remember(line)
    update(message)
  }

  panel.innerHTML = `
    <div class="bl-head">
      <button id="blToggle" aria-expanded="false" aria-controls="blTools">${diagonal}<span></span></button>
      <span id="blSides"></span>
    </div>
    <div id="blTools" hidden>
      <p id="blGuide"></p>
      <div id="blPoints">
        ${['a','b'].map(key=>`<div class="bl-pair"><b>${key.toUpperCase()}</b>
          ${['x','y'].map((axis,i)=>`<label>${axis}<input data-end="${key}" data-axis="${i}" type="number" step="0.00001" min="0" max="1" inputmode="decimal"></label>`).join('')}
        </div>`).join('')}
      </div>
      <div class="bl-actions">
        <button id="blAdd">Add starter line</button>
        <button id="blFlip">Flip sides</button>
        <button id="blUndo">Undo</button>
        <button id="blReset">Reset</button>
        <button id="blSaved">Use scored line</button>
      </div>
    </div>
    <p id="blStatus" role="status"></p>`
  const fields = [...panel.querySelectorAll('input')]
  const toggle = get('Toggle')
  function sync(context) {
    const key = context.world + '/' + context.set
    if (!drafts.has(key)) drafts.set(key,{line:null,undo:[],editing:false,anchor:null})
    state = drafts.get(key)
    gesture = frame = null
    if (context.run?.line && context.run !== lab?.run && same(context.run.line,state.line)) {
      state.editing = false
      state.anchor = null
    }
    lab = context
    const canvas = graph.querySelector('canvas')
    if (canvas) {
      canvas.dataset.baseLabel = canvas.getAttribute('aria-label')
      canvas.addEventListener('pointerdown',begin)
      canvas.addEventListener('pointermove',move)
      canvas.addEventListener('pointerup',end)
      canvas.addEventListener('pointercancel',cancel)
      canvas.addEventListener('lostpointercapture',cancel)
    }
    for (const field of fields) {
      const {end,axis} = field.dataset
      field.setAttribute('aria-label','Endpoint ' + end.toUpperCase() + ', ' + lab.axes[axis] + ' (' + 'xy'[axis] + ')')
    }
    update('',false)
  }
  function update(message, redraw=true) {
    const editing = active() && state.editing
    const saved = lab.run?.line
    const line = lab.errorsOnly ? saved : state.line
    const scored = same(line,saved)
    const canvas = graph.querySelector('canvas')
    const action = editing ? (line ? 'Done' : 'Close') : line ? 'Edit boundary' : 'Draw your boundary'
    toggle.querySelector('span').textContent = action
    toggle.setAttribute('aria-expanded',String(editing))
    get('Tools').hidden = !editing
    get('Points').hidden = !line
    get('Add').hidden = !!line
    get('Flip').hidden = !line
    get('Undo').disabled = !(state.undo.length || state.anchor)
    get('Reset').disabled = !(line || state.anchor)
    get('Saved').hidden = !saved || scored
    get('Guide').textContent = line ?
      'x = ' + lab.axes[0] + ' · y = ' + lab.axes[1] + '. Enter values from 0 to 1.' :
      'For keyboard controls, add a starter line and edit its endpoints.'
    get('Sides').innerHTML = line ? rule(line).sides.map((side,i)=>
      `<span>${mark(i)}${side}${i?'':' or on line'} · ${lab.labels[i]}</span>`).join('') : ''
    if (line) fields.forEach(input=>{input.value = line[input.dataset.end][input.dataset.axis]})
    if (canvas) {
      canvas.classList.toggle('bl-editing',editing)
      canvas.setAttribute('aria-label',canvas.dataset.baseLabel + (line ? ' Dashed line. ' + description(line) : ''))
      const base = graph.querySelector('p')
      if (!base.dataset.note) base.dataset.note = base.textContent
      base.textContent = editing ? (state.anchor ? 'Tap a different point to finish the line.' :
        line ? 'Drag A or B, or draw a new line.' : 'Drag across the plot or tap two points to draw your boundary.') : base.dataset.note
    }
    get('Status').textContent = message || (state.anchor ? 'A ' + point(state.anchor) + ' · Choose point B.' :
      line && !scored ? (saved ? 'Draft changed. Train again to update the comparison.' : 'Dashed line = your rule. Shading = model predictions after training. Compare on the same 100 validation sites.') :
      line ? 'This run used your dashed line.' :
      saved ? 'The last comparison still uses its scored line.' : '')
    if (redraw) lab.draw()
  }
  toggle.addEventListener('click',()=>{
    state.editing = !active() || !state.editing
    state.anchor = null
    if (!active()) return lab.plot()
    update()
    if (state.editing) graph.scrollIntoView({block:'nearest'})
  })
  get('Add').onclick = () => {
    change({a:[.2,.5],b:[.8,.5],flip:false})
    fields[0].focus()
  }
  get('Flip').onclick = () => change({...state.line,flip:!state.line.flip})
  get('Saved').onclick = () => {
    change(lab.run.line)
    toggle.focus()
  }
  get('Undo').onclick = () => {
    if (!state.anchor) state.line = state.undo.pop()
    state.anchor = null
    update()
    if (get('Undo').disabled) toggle.focus()
  }
  get('Reset').onclick = () => {
    change(null)
    get('Add').focus()
  }
  fields.forEach(input=>{
    input.addEventListener('change',()=>{
      const {end,axis} = input.dataset
      const value = input.valueAsNumber
      if (!Number.isFinite(value) || value < 0 || value > 1) return update('Enter a reading from 0 to 1.')
      const p = [...state.line[end]]
      p[axis] = unit(value)
      change({...state.line,[end]:p})
    })
    input.addEventListener('keydown',e=>{
      if (e.key==='Enter') {
        e.preventDefault()
        input.dispatchEvent(new Event('change'))
      }
      if (!['ArrowUp','ArrowDown'].includes(e.key) || !Number.isFinite(input.valueAsNumber)) return
      e.preventDefault()
      input.value = unit(input.valueAsNumber + (e.key==='ArrowUp' ? .01 : -.01))
      input.dispatchEvent(new Event('change'))
    })
  })

  // Use the chart's actual translation and drawing size. Pointer coordinates
  // are CSS pixels, independent of browser zoom and backing-store resolution.
  function location(e) {
    const box = e.currentTarget.getBoundingClientRect()
    const {left,top,w,h} = frame
    const x = (e.clientX-box.left)*e.currentTarget.clientWidth/box.width-left
    const y = (e.clientY-box.top)*e.currentTarget.clientHeight/box.height-top
    return [unit(x/w),unit(1-y/h)]
  }
  function distance(a,b) { return Math.hypot((a[0]-b[0])*frame.w,(a[1]-b[1])*frame.h) }
  function begin(e) {
    if (!active() || !state.editing || gesture || !frame || !e.isPrimary || e.button !== 0) return
    const start = location(e), l = state.line
    let handle
    if (l && !state.anchor) {
      const nearest = distance(l.a,start) <= distance(l.b,start) ? 'a' : 'b'
      if (distance(l[nearest],start) <= (e.pointerType === 'touch' ? 23 : 14)) handle = nearest
    }
    gesture = {id:e.pointerId,start,handle}
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e) {
    if (gesture?.id !== e.pointerId) return
    const {start,handle} = gesture
    const here = location(e)
    if (!gesture.preview && distance(start,here) < 3) return
    gesture.preview = handle ? {...state.line,[handle]:here} :
      {a:state.anchor || start,b:here,flip:state.line?.flip || false}
    lab.draw()
  }
  function end(e) {
    if (gesture?.id !== e.pointerId) return
    move(e)
    const {preview,start,handle} = gesture
    gesture = null
    if (preview) return change(preview)
    if (handle) return
    if (!state.anchor) state.anchor = start
    else if (!equal(state.anchor,start)) return change({a:state.anchor,b:start,flip:state.line?.flip || false})
    else return update('Choose a different point for B.')
    update()
  }
  function cancel(e) {
    if (gesture?.id !== e.pointerId) return
    gesture = null
    lab.draw()
  }
  function consumeClick(e) {
    return e.target === graph.querySelector('canvas') && active() && state.editing
  }
  function paint(ctx,w,h) {
    if (!lab || w<=0 || h<=0) return
    const t = ctx.getTransform()
    frame = {w,h,left:t.e/t.a,top:t.f/t.d}
    const editing = active() && state.editing
    const line = lab.errorsOnly ? lab.run?.line : gesture?.preview || state.line
    const anchor = editing && !gesture?.preview && state.anchor
    if (!line && !anchor) return
    ctx.save()
    const ink = '#153b31', cream = '#fffefa'
    function handle([x,y],letter) {
      ctx.fillStyle = '#ffdb71'
      ctx.strokeStyle = ink
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(x*w,(1-y)*h,10,0,Math.PI*2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = ink
      ctx.font = 'bold 12px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(letter,x*w,(1-y)*h)
    }
    if (line && !equal(line.a,line.b)) {
      const [x,y] = line.a, dx = line.b[0]-x, dy = line.b[1]-y
      // Extend the segment in both directions up to the unit square.
      const bounds = (v,d) => d ? [Math.min(-v/d,(1-v)/d),Math.max(-v/d,(1-v)/d)] : [-Infinity,Infinity]
      const u = bounds(x,dx), v = bounds(y,dy)
      const lo = Math.max(u[0],v[0]), hi = Math.min(u[1],v[1])
      ctx.beginPath()
      ctx.moveTo((x+lo*dx)*w,(1-y-lo*dy)*h)
      ctx.lineTo((x+hi*dx)*w,(1-y-hi*dy)*h)
      ctx.lineWidth = 5
      ctx.strokeStyle = cream
      ctx.stroke()
      ctx.setLineDash([8,4])
      ctx.lineWidth = 2.8
      ctx.strokeStyle = ink
      ctx.stroke()
      ctx.setLineDash([])
      if (editing && !anchor) { handle(line.a,'A'); handle(line.b,'B') }
    }
    if (anchor) handle(anchor,'A')
    ctx.restore()
  }
  const questions = {
    mars:'Can a sloping line catch cold, low sites on Mars? Try Forest next. What if habitat lies in opposite corners?',
    forest:'On Mars, cold and low readings often go together at ice sites. Can a single line catch both groups of forest habitat without including empty ground?',
    ocean:'At the same depth, do the line and model treat slow and fast currents alike?',
    factory:'Can one straight cut catch defects at both ends of the heat scale?',
    lunar:'Which unusual bursts did the line miss? Check the gravity reading at those sites.'
  }
  function compare(run) {
    const predictions = lab.validation.map(rule(run.line).predict)
    const {score,totals,correct} = LRModel.evaluate(lab.validation,predictions)
    const different = predictions.flatMap((p,i)=>p === run.val[i] ? [] : [i])
    const lineOnly = different.filter(i=>predictions[i]===lab.validation[i][2]).length
    return {score,totals,correct,predictions,different,lineOnly}
  }
  function summary(run) {
    if (!run?.line) return ''
    const {score,totals,correct,different,lineOnly} = compare(run)
    return ['My line   ' + description(run.line),
      'Validation   ' + lab.labels.map((name,i)=>correct[i]+'/'+totals[i]+' '+name).join(' · ') +
        ' · ' + fmt(score) + ' balanced accuracy',
      different.length+' disagreements · line alone correct '+lineOnly+' · model alone correct '+(different.length-lineOnly)].join('\n')
  }
  function report(run) {
    if (!run?.line) return ''
    const {score,totals,correct,different,lineOnly,predictions} = compare(run)
    const {labels,validation,axes} = lab
    const count = different.length
    const rows = different.map(i=>{
      const [x,y,actual] = validation[i]
      return `<tr><th scope="row">V${String(i+1).padStart(3,'0')}</th>
        <td>${labels[predictions[i]]}</td><td>${labels[run.val[i]]}</td><td>${mark(actual)}${labels[actual]}</td>
        <td>${x.toFixed(5)}</td><td>${y.toFixed(5)}</td></tr>`
    }).join('')
    return `<section class="bl-report" aria-label="Your boundary comparison">
      <div class="bl-results">
        <div><h3>${diagonal} Your line</h3>
          <div class="dl-measures"><div><strong data-line-score>${fmt(score)}</strong>Balanced accuracy</div>
            ${labels.map((name,i)=>`<div><strong data-line-recall="${i}">${correct[i]} / ${totals[i]}</strong>${mark(i)}${name} correct</div>`).join('')}
          </div>
          <p>${description(run.line)}</p>
        </div>
        <div><b data-line-count="${count}">${count} ${count===1?'disagreement':'disagreements'} on the same ${validation.length} validation cases</b>
          <p>${count?'Only your line was right on '+lineOnly+'. Only the model was right on '+(count-lineOnly)+'.':'Both made the same predictions, including any mistakes.'}</p>
          <p>${questions[lab.world]}</p></div>
      </div>
      ${count?`<details><summary>Inspect disagreements (${count})</summary>
        <div class="dl-table" role="region" aria-label="Validation cases where the line and model disagree" tabindex="0">
          <table aria-label="Predictions on disagreements"><thead><tr>${['ID','Your line','Model','Actual',...axes].map(n=>'<th scope="col">'+n+'</th>').join('')}</tr></thead>
          <tbody>${rows}</tbody></table>
        </div></details>`:''}
    </section>`
  }
  window.LRBoundary = Object.freeze({sync,paint,consumeClick,report,summary,snapshot})
})()
