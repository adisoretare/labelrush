'use strict'
// Only the confirmed purchase and Python source belong to the draft.
// Changing this transient view cannot change a stored run.
let sv
const hasModel = () => r.code.split('\n').some((line) => line.trim() && !line.trim().startsWith('#'))
const svSensors = () => Catalog.market(d.id).sensors
const svAct = (action, label, cls = '', attrs = '') =>
  `<button data-survey="${action}" class="${cls}" ${attrs}>${label}</button>`
const svAttr = (n) => `data-n="${n}"`
const svHead = (title, extra) =>
  `<div class="sv-kicker"><strong>${title}</strong><b>${extra ?? credit(r.cash) + (r.cash === 12 ? '' : ' left')}</b></div>`
const svLinks = (...items) => `<div class="sv-links">${items.filter(Boolean).join('')}</div>`
const svGo = (op, label, attr = '') => svAct(op, label + icon('arrow'), 'sv-cta', attr)
const svErrors = (v) => {
  const { totals, correct } = LRModel.evaluate(d.validation, v.val)
  return { alarms: totals[0] - correct[0], misses: totals[1] - correct[1] }
}
const svBase = (v) => (!v ? null : LRJournal.baseFor(v) || (r.journal?.[v.id] ? null : previous(v)))
const svPin = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10v2l-2 1v5l3 2v2H6v-2l3-2V6L7 5ZM12 15v6"/></svg>`
const svLocator = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7.6"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/><circle cx="12" cy="12" r="1.45" fill="currentColor"/></svg>`
const svStages = ['Plan', 'Train', 'Compare', 'Test']
function svStage() {
  if (r.final) return 3
  if (job && !job.practice) return 1
  if (sv.step === 'result') return 2
  return sv.step === 'methods' || sv.step === 'ready' ? 1 : 0
}
function svProgress(stage) {
  return `<ol class="sv-progress" aria-label="Mission stages">${svStages
    .map((label, i) => `<li${stage === i ? ' aria-current="step"' : ''}><span aria-hidden="true">${i + 1}</span> ${label}</li>`)
    .join('')}</ol>`
}
function svPinMessage() {
  if (r.pin != null) return `${lesson.notes[r.pin][0]} pinned.${r.final ? '' : ' Select to unpin.'}`
  return r.final ? 'Observations from the crew' : 'Pin a clue to guide your sensor choice.'
}
// Keep the return shortcut outside #plan so Skip to mission controls still
// lands immediately before the first planning, confirmation or model choice.
function svShortcuts(stage, jump, v) {
  const prompt = sv.editor ? 'Python editor' : v ? 'Validation evidence' : 'Field report'
  if (!$('#desk .sv-return')) {
    $('#plan').insertAdjacentHTML('beforebegin', svAct('paper', '', 'sv-return', 'aria-controls="paper"'))
    $('#paper .sv-jump').setAttribute('aria-controls', 'plan')
  }
  html('#desk .sv-return', `${icon('down')}${prompt}`)
  html('#paper .sv-jump', `<span>${stage + 1} / 4 · ${jump}</span><b>${credit(r.cash)}${icon('down')}</b>`)
}
const stories = [
  [
    'One drill bit left.',
    'We hit bare rock just metres from an ice core. Choose sensors to help the rover tell ice from rock.',
  ],
  [
    'Passage at low tide.',
    'The supply ship crosses at dawn. Which readings will help the captain tell living coral from bare sand?',
  ],
  [
    'Two kinds of shelter.',
    'The trail crew starts tomorrow. Pick sensors that can find nests in sunny clearings and deep shade.',
  ],
  [
    'The midnight return.',
    'Three crates came back with hairline cracks. Which readings could flag faulty parts before the next shipment?',
  ],
  [
    'A voice in the static.',
    'The loudest signal led us to an empty ridge. Choose sensors to separate the missing lander’s beacon from static.',
  ],
]
function surveyReset(keepEditor = false) {
  basket = purchase(r)
  owner = r
  order = null
  sv = {
    editor: false,
    keepEditor,
    forecast: null,
    step: active() ? 'result' : hasModel() ? 'ready' : r.cash < 12 ? 'methods' : 'shop',
  }
}
function svFocus() {
  const el = $('#plan')
  el.focus({ preventScroll: true })
  const title = el.querySelector('h2')?.textContent
  if (title) say(svStages[svStage()] + '. ' + title + ' ' + credit(r.cash) + ' left.')
  if (el.getBoundingClientRect().top < 0 || el.getBoundingClientRect().top > innerHeight * 0.32)
    el.scrollIntoView({ block: 'start' })
  animateIn(el)
}
function surveyScroll() {
  window.scrollTo(0, 0)
  $('#paper').focus({ preventScroll: true })
  animateIn($('#paper'), 9)
}
function svTransition(step) {
  if (full.open) collapse()
  if (modal.open) modal.close()
  sv.step = step
  sv.editor = false
  surveyRedraw()
  svFocus()
}
function svReport(overlay = false) {
  const [title, lead] = stories[li]
  const place = li === 0 ? 'Ares Basin, sol 46' : lesson.place
  return `<div class="sv-kicker sv-loghead"><strong><span class="sv-folio" aria-hidden="true">${String(li + 1).padStart(2, '0')}</span>Field report</strong><span class="sv-location">${svLocator}${place}</span></div>
 ${
   overlay
     ? `<blockquote>“${lesson.call}”</blockquote>`
     : `<h1>${title}</h1><p class="sv-lead">${lead}</p>
 <div class="sv-land" data-terrain="${d.id}"><div aria-hidden="true"></div>
   <span class="sv-practice">
     <button type="button" data-cover="${d.id === 'mars' ? 'lesson' : 'lab'}">${d.id === 'mars' ? 'Start the Mars lesson' : 'Try a free experiment'}${icon('arrow')}</button>
     <span>${d.id === 'mars' ? 'Learn to train a model for free.' : 'Compare two training datasets.'}</span>
   </span>
 </div>`
 }
 <div class="sv-caption"><span>Test goal <i>/</i> <strong>${d.target / 100}%</strong> balanced accuracy</span><span>${lesson.role} <i>/</i> ${lesson.by}</span></div>
 <div class="sv-pin-message" data-pinned="${r.pin != null}">${svPin}${svPinMessage()}</div>
 <div class="sv-notes" role="group" aria-label="Pin one observation to revisit after training">
 ${lesson.notes.map(([from, line], i) => svAct('pin', `<b>${from}<span class="sv-tack">${svPin}</span></b><span>${line}</span>`, 'sv-note', `${svAttr(i)} aria-pressed="${r.pin === i}" title="${r.pin === i ? 'Unpin' : 'Pin this observation'}" ${r.final ? 'disabled' : ''}`)).join('')}</div>
 ${overlay ? '' : `<div class="pw-objective"><strong>Reserve bonus</strong> Reach the goal with at least 1 credit and 1 power unit left.</div>`}`
}
function report() {
  show(
    lesson.concept,
    `<div class="sv-report">${svReport(true)}</div><p>${lesson.question}</p>` +
      acts(button('hint', 'Ask for a clue'), closeBtn('Back')),
  )
}
function svOrders(short = false) {
  const left = r.cash - priceOf(basket)
  const labels = {
    dust: 'Light blocked by airborne dust',
    height: 'Height above the basin floor',
    thermal: 'Ground temperature at night',
    current: 'Water flow near the seabed',
    swell: 'Waves around the survey boat',
    depth: 'Distance to the seabed',
    moisture: 'Water held in the topsoil',
    canopy: 'Ground shaded by leaves',
    wind: 'Gusts above the treetops',
    vibration: 'Peak shake at the mill entrance',
    pressure: 'Force from the finishing rollers',
    heat: 'Temperature at the furnace exit',
    gravity: 'Density of rock below the site',
    flux: 'Radio energy at the antenna',
    glare: 'Light reflected off crater walls',
  }
  return `<div class="sv-orders">${svSensors()
    .map((s, i) => {
      const owned = !!(r.channels & (1 << i)),
        on = !!(basket.channels & (1 << i))
      const blocked = !on && left < s.price && !short
      if (short && (owned || s.price > r.cash)) return ''
      const state = owned ? 'Owned' : blocked ? `${s.price} cr · ${s.price - left} short` : s.price + ' cr'
      return button(
        'sensor',
        `<span><b>${s.name}</b><small>${labels[s.key] || s.desc}</small></span><span class="sv-price">${state}</span><i>${on ? icon('check') : '+'}</i>`,
        'sv-order',
        `data-k="${i}" aria-pressed="${on}" ${owned || blocked ? 'disabled' : ''}`,
      )
    })
    .join('')}</div>`
}
function svPacks() {
  const price = Catalog.prices
  return `<div class="sv-buys"><div class="pw-label">${r.pack ? 'Upgrade site pack' : 'Add labeled sites'} <span>${r.pack ? 'Pay the difference' : '2 included'}</span></div>
 <div class="sv-packs">${[10, 50, 200]
   .map((n) => {
     const diff = price[n] - price[r.pack],
       owned = n <= r.pack
     const extra = price[n] - price[basket.pack] + priceOf(basket) - r.cash
     return button(
       'pack',
       `${n} sites<small>${owned ? (n === r.pack ? 'Owned' : 'Included') : extra > 0 ? extra + ' cr short' : diff + ' cr'}</small><small class="pw-pack">${Power.packLoad[n]} power</small>`,
       '',
       `data-k="${n}" aria-pressed="${basket.pack === n}" ${owned || extra > 0 ? 'disabled' : ''}`,
     )
   })
   .join('')}</div></div>`
}
function svBill() {
  const fee = priceOf(basket)
  const count = Catalog.sensors(d.id, basket).length
  const inputs = count ? `${count} sensor${count === 1 ? '' : 's'}` : 'coordinates only'
  return `<div class="sv-bill"><span>${rowCount(basket)} sites · ${inputs}</span>
 ${fee ? svAct('clear', `${fee} cr · Clear`, 'sv-price-total', `aria-label="Clear ${credit(fee)} selected. ${credit(r.cash - fee)} would remain."`) : '<b>0 cr</b>'}</div>`
}
function svShop(v) {
  const p = Power.plan(d.id, basket, r.code)
  return (
    `<div class="pw-head"><h2>Mission budget</h2>${svAct('inspectData', icon('scan') + 'Inspect data', 'cd-open', 'aria-haspopup="dialog"')}</div>` +
    powerPanel(p) +
    `<div class="pw-label">Choose sensors <span>1 power each</span></div>` +
    svOrders() +
    svPacks() +
    planModel() +
    `<div class="sv-end">${svBill()}${svGo('review', 'Review mission plan')}${svLinks(button('sites', 'Browse individual sites'), v ? svAct('back', 'Back to run') : hasModel() ? svAct('draft', 'Back to model') : '')}</div>`
  )
}
function svTable(rows) {
  return `<div class="sv-table" role="table">${rows.map((row, i) => `<div role="row">${row.map((x, j) => `<span role="${!i ? 'columnheader' : !j ? 'rowheader' : 'cell'}">${x}</span>`).join('')}</div>`).join('')}</div>`
}
function svConfirm(v) {
  const next = order.next
  const fee = priceOf(next)
  const add = Catalog.sensors(d.id, next)
    .filter((s) => !columns(r).includes(s.key))
    .map((s) => s.name)
  if (next.pack > r.pack) add.unshift(`${next.pack} sites${r.pack ? ` (upgrade from ${r.pack})` : ''}`)
  return (
    svHead(fee ? 'Purchase review' : 'Survey review') +
    powerPanel(Power.plan(d.id, next, r.code), true) +
    `<h2>${fee ? `Spend ${credit(fee)}?` : 'Use the sites you have?'}</h2><p>${fee ? add.join(' · ') : 'Train with your current data for free. You can buy more after you see the errors.'}</p>` +
    svTable([
      ['', 'Owned', 'After'],
      ['Labeled sites', rowCount(r), rowCount(next)],
      ['Features', columns(r).length, columns(next).length],
      ['Cash after data', r.cash, r.cash - fee],
    ]) +
    `<div class="sv-detail"><b>${hasModel() ? safe(modelLabel(r.code)) : 'Model inputs'}</b><p>${columns(next).join(' · ')}</p>${fee ? '<p>Each sensor adds a reading to every site. Purchases stay with this attempt.</p>' : ''}</div>` +
    (v && hasModel()
      ? `<p>Train ${safe(modelLabel(r.code))} on ${rowCount(next)} sites. Validation is free.</p>${svForecast(v)}`
      : '') +
    `<div class="sv-end">${svGo('confirm', fee ? `Buy for ${credit(fee)}${v && hasModel() ? ' and train' : ''}` : 'Continue for free')}
 ${svLinks(svAct('editOrder', 'Edit plan'), fee ? svAct('discard', 'Cancel purchase') : '', fee && v && hasModel() ? svAct('buyOnly', 'Buy without training') : '')}</div>`
  )
}
const svRules = [
  'Draw a straight boundary',
  'Learn typical ranges',
  'Let similar sites vote',
  'Ask yes or no questions',
  'Fit a curved boundary',
]
function modelQuote(m) {
  const p = Power.plan(d.id, r, m.code)
  const label = !p.ok
    ? 'Validation only'
    : p.rent
      ? 'Rent ' + p.rent + ' cr'
      : m.code === r.code
        ? 'Current'
        : 'Onboard'
  return `<span class="pw-quote ${!p.ok ? 'pw-warn' : ''}">${p.model} power<small>${label}</small></span>`
}
function svMethods(v) {
  return (
    svHead('Model selection', 'Free to train') +
    powerPanel(Power.plan(d.id, r), true) +
    `<h2>Which model fits?</h2><p>${rowCount(r)} sites · ${columns(r).join(' · ')}. Each extra power unit costs 1 credit at the final test.</p>
 <div class="sv-methods">${FieldModels.map((m, i) => button('method', `<span><b>${svRules[i]}</b><small>${m.name}</small></span>${modelQuote(m)}`, 'sv-method', svAttr(i))).join('')}</div>` +
    svLinks(
      button('method', 'Python · 4 power', '', svAttr(5)),
      svAct('inspectData', 'Inspect data', '', 'aria-haspopup="dialog"'),
      svAct('shop', 'Manage budget'),
      v ? svAct('back', 'Back to run') : '',
    )
  )
}
function chooseModel() {
  if (job || r.final) return
  if (priceOf(basket)) clearChoices()
  svTransition('methods')
}
function svReview() {
  if (sv.step === 'confirm') return
  order = selectedOrder()
  sv.returnTo = sv.step
  svTransition('confirm')
}
function showEditor() {
  if (job || r.final) return
  modal.close()
  sv.editor = true
  sv.keepEditor = true
  sv.step = 'ready'
  surveyRedraw()
  requestAnimationFrame(() => {
    cm.refresh()
    cm.focus()
    $('#paper').scrollIntoView({ block: 'start' })
  })
}
function svForecast(v) {
  const n = svErrors(v).alarms
  return `<div class="sv-forecast"><b>${n ? `What will happen to the ${n} false alarm${n === 1 ? '' : 's'}?` : 'Will false alarms stay at zero?'}</b>
 <div role="group" aria-label="Optional false alarm forecast">${['Fewer', 'Same', 'More', 'Unsure'].map((x) => svAct('forecast', x, '', `data-choice="${x.toLowerCase()}" aria-pressed="${sv.forecast === x.toLowerCase()}" ${!n && x === 'Fewer' ? 'disabled' : ''}`)).join('')}</div></div>`
}
function svReady(v) {
  const idx = FieldModels.findIndex((m) => m.code === r.code),
    m = FieldModels[idx]
  return (
    svHead('Model draft') +
    powerPanel(Power.plan(d.id, r), true) +
    `<h2>${safe(modelLabel(r.code))}</h2>
 ${m ? `<div class="sv-shape">${methodGraphic(idx)}<p>${m.description}</p></div>` : `<p>${hasModel() ? 'Your Python will run locally.' : 'Write your Python or choose a model to start.'}</p>`}
 <div class="sv-detail"><b>${dataset(r)}</b><p>${columns(r).join(' · ')}</p>${svLinks(svAct('inspectData', 'Inspect data', '', 'aria-haspopup="dialog"'), svAct('shop', 'Manage budget'))}</div>
 ${v ? svForecast(v) : '<p>Train for free and check 100 validation sites. You can try again before the final test on 300 other sites.</p>'}
 <div class="sv-end">${hasModel() ? button('run', 'Train model · Free' + icon('arrow'), 'sv-cta') : button('models', 'Choose a model', 'sv-cta')}
 ${svLinks(hasModel() ? button('models', 'Change model') : '', sv.keepEditor ? svAct('hideEditor', 'Close editor') : button('code', 'View Python'), v ? svAct('back', 'Back to run') : '')}</div>`
  )
}
function svTest(v) {
  return r.final
    ? button('results', 'View test result')
    : button(
        'test',
        !runBudget(v).ok
          ? 'Resolve power shortage'
          : `Test ${runName(v)} on 300 new sites${runBudget(v).rent ? ' · ' + runBudget(v).rent + ' cr' : ''}`,
      )
}
function svExperiment(v) {
  const fee = priceOf(basket)
  const frozen = v.code === r.code && !changedData(r, v)
  const budget = runBudget(v)
  if (!budget.ok && !fee) {
    const limit = Power.cap + 12 - Catalog.cost(d.id, r) - Power.plan(d.id, r, '').load
    const alternatives = FieldModels.filter((m) => Power.draw(m.code) <= limit)
    const canBranch = v.cost + budget.rent <= 12
    return (
      svHead('Deployment check') +
      powerPanel(budget, true) +
      `<h2>Which model fits?</h2>
      <p>${runName(v)} reached ${fmt(v.score)} on validation. Your current data leaves room for a model that draws up to ${limit} power, including any rental you can afford.</p>
      <div class="sv-detail"><b>${alternatives.length} model${alternatives.length === 1 ? '' : 's'} within budget</b><p>${alternatives.map((m) => m.name).join(' · ')}</p></div>
      <div class="sv-end">${button('models', 'Change model' + icon('arrow'), 'sv-cta')}
      ${svLinks(svTest(v), canBranch ? button('fork', 'Recover earlier budget', '', svAttr(v.id)) : button('restart', 'New attempt'), svAct('shop', 'Manage budget'))}</div>`
    )
  }
  const options = svSensors().filter((s, i) => !(r.channels & (1 << i)) && s.price <= r.cash)
  const prompt =
    r.cash === 2 ? 'How would you spend your last two credits?' : 'Which clue would you test next?'
  const intro = !frozen
    ? `Your draft differs from ${runName(v)}. You can train it or branch from the saved run.`
    : options.length
      ? `Try one new measurement with the same model and ${rowCount(v)} training sites. Compare mistakes on the same 100 sites.`
      : lesson.challenge
  const status = svErrors(v)
  const cost = fee ? `Review ${fee}-credit purchase` : 'Review mission plan'
  const offer = options.length
    ? svOrders(true) +
      svForecast(v) +
      `<div class="sv-end">${svGo('review', cost)}${svLinks(button('models', 'Change model'), svAct('shop', 'Manage budget'))}</div>`
    : `<div class="sv-detail"><b>${status.misses} missed · ${status.alarms} false alarm${status.alarms === 1 ? '' : 's'}</b><p>${status.misses || status.alarms ? lesson.stakes[status.misses > status.alarms ? 1 : 0] : 'Every prediction matched. Could you spend less?'}</p></div>
  <div class="sv-end">${button('models', 'Try another model · Free' + icon('arrow'), 'sv-cta')}${svLinks(svAct('shop', 'Manage budget'), button('code', 'Edit Python'))}</div>`
  return (
    svHead('Next experiment') +
    powerPanel(fee ? Power.plan(d.id, basket, r.code) : runBudget(v)) +
    `<h2>${options.length ? prompt : 'What could a different model find?'}</h2><p>${intro}</p>` +
    (!frozen
      ? svLinks(
          button('fork', 'Branch from ' + runName(v), '', svAttr(v.id)),
          svAct('draft', 'Use current draft'),
        )
      : '') +
    offer +
    svLinks(svTest(v))
  )
}
function svReveal(v, base) {
  const c = LRCompare.compareRuns(base, v, d.validation)
  const { fixed, new: lost } = c.counts
  const bad = c.locations.find((z) => z.change === 'new')
  const old = svErrors(base),
    now = svErrors(v)
  const head = !c.changedPredictions
    ? 'All 100 predictions stayed the same.'
    : `${fixed} mistake${fixed === 1 ? '' : 's'} fixed.<br>${lost ? lost + ' new ' + (lost === 1 ? 'one.' : 'ones.') : 'No new mistakes.'}`
  const added = Catalog.sensors(d.id, v).filter((s) => !base.features.includes(s.key))
  const explanation =
    c.isolated === 'features' && added.length === 1 && v.features.length === base.features.length + 1
      ? `You added ${added[0].name.toLowerCase()} for ${credit(v.cost - base.cost)}. Both runs used ${runSource(v).toLowerCase()} on the same ${rowCount(v)} training sites.`
      : c.isolated === 'code' &&
          FieldModels.some((m) => m.code === v.code) &&
          FieldModels.some((m) => m.code === base.code)
        ? `You switched from ${runSource(base).toLowerCase()} to ${runSource(v).toLowerCase()}. Same ${rowCount(v)} sites and features. The model now needs ${Power.draw(v.code)} power.`
        : safe(c.note)
  const summary = LRJournal.summary(v)
  const detail = bad
    ? `<b>A new mistake</b><p>${runName(base)} correctly called ${bad.id} ${d.labels[bad.truth].toLowerCase()}. ${runName(v)} called it ${d.labels[bad.b].toLowerCase()}. What did that cost the crew?</p>${svAct('inspect', 'Inspect ' + bad.id, '', svAttr(bad.index))}`
    : `<b>${fixed ? 'No new mistakes' : 'Nothing changed on these sites'}</b><p>${fixed ? lesson.challenge : 'What else could you change while keeping the training sites fixed?'}</p>`
  const purchaseChange = c.changes.features || c.changes.rows
  return (
    svHead('Result') +
    powerPanel(runBudget(v)) +
    `<h2>${head}</h2><p>${explanation}</p>` +
    svTable([
      ['', runName(base), runName(v)],
      ['Validation', fmt(base.score), fmt(v.score)],
      ['Power draw', runBudget(base).load, runBudget(v).load],
      ['Data cost', base.cost + ' cr', v.cost + ' cr'],
      ['Missed ' + d.labels[1].toLowerCase(), old.misses, now.misses],
      ['False alarms', old.alarms, now.alarms],
    ]) +
    `${summary ? `<p class="sv-prediction">${summary}</p>` : ''}<div class="sv-exception">${detail}</div>
 <div class="sv-end">${button('fork', (purchaseChange ? 'Try a different purchase' : 'Try a different model') + icon('arrow'), 'sv-cta', svAttr(base.id))}${svLinks(svTest(v))}</div>`
  )
}
function svFinal(v) {
  const pass = r.final.score >= d.target,
    base = svBase(v)
  return (
    svHead('Final test', 'Attempt ' + attemptNumber()) +
    (r.final.rent == null ? '' : powerPanel(runBudget(v))) +
    `<h2>${pass ? 'Mission passed.' : 'Test complete.'}</h2><p>${lesson[pass ? 'ending' : 'challenge']}</p>` +
    svTable([
      ['', 'Result', 'Goal'],
      ['Final test', fmt(r.final.score), d.target / 100 + '%'],
      ['Validation', fmt(v.score), '—'],
    ]) +
    `<div class="sv-detail"><b>${runName(v)} · ${runSource(v)}</b><p>You tested on 300 sites. Your 100 validation sites are still available to inspect.</p></div>
 <div class="sv-end">${button('results', 'View test result' + icon('arrow'), 'sv-cta')}${svLinks(button('fork', base ? 'Try another path from ' + runName(base) : 'Branch from ' + runName(v), '', svAttr((base || v).id)), button('missions', 'All missions'))}</div>`
  )
}
function surveyPlan() {
  const v = active(),
    base = svBase(v)
  const busy = job && !job.practice
  const run = busy
    ? button('stop', 'Cancel training', 'sv-cta')
    : button('run', 'Train model · Free' + icon('arrow'), 'sv-cta')
  const views = {
    shop: svShop,
    methods: svMethods,
    confirm: svConfirm,
    ready: svReady,
    result: base ? svReveal : svExperiment,
  }
  const body = busy
    ? svHead('Training') +
      powerPanel(Power.plan(d.id, job)) +
      `<h2>Checking 100 sites…</h2><p>${safe(modelLabel(job.code))} · ${dataset(job)}</p><div class="sv-loading"></div>${run}`
    : r.final
      ? svFinal(v)
      : views[sv.step](v, base)
  const jump = busy
    ? 'Training'
    : r.final
      ? 'Test result'
      : {
          shop: 'Mission budget',
          confirm: 'Review purchase',
          methods: 'Choose a model',
          ready: 'Model draft',
          result: base ? 'Compare results' : 'Next experiment',
        }[sv.step]
  const stage = svStage()
  svShortcuts(stage, jump, v)
  html(
    '#plan',
    `<div class="sv-sheet" data-view="${r.final ? 'final' : busy ? 'working' : sv.step}">${svProgress(stage)}${body}</div>` +
      (!busy && v
        ? `<div class="sv-actions">
 ${v.log && !sv.keepEditor ? `<details class="sv-detail sv-console"><summary>${runName(v)} output</summary><pre>${safe(v.log)}</pre></details>` : ''}
  ${sv.step === 'result' && !r.final ? svLinks(svAct('draft', 'Model draft'), base ? svAct('shop', 'Manage budget') : '', base ? button('models', 'Change model') : '') : ''}
 ${svLinks(svAct('notes', 'Field notes'), button('history', 'Run history'), r.runs.length > 1 ? button('compare', 'Compare') : '')}
 </div>`
        : ''),
  )
  html('#editorRun', run)
}
function surveyRedraw() {
  const v = active()
  text('#attemptIndex', 'Attempt ' + attemptNumber())
  $('#brief').hidden = !!v || sv.editor
  $('#evidence').hidden = !v || sv.editor
  $('#panel0').hidden = !sv.keepEditor && !sv.editor
  $('#editorLog').hidden = !v?.log
  text('#editorLog', v?.log || '')
  if (!v && !sv.editor) {
    const el = $('#brief'),
      key = [d.id, r.pin ?? '-', r.final ? 'closed' : 'open'].join(':')
    if (el.dataset.key !== key) {
      el.dataset.key = key
      html('#brief', svReport())
    }
  }
  if (v && !sv.editor) LREvidence.render(v, svBase(v), r.pin ?? null)
  if (!v) $('#evidence').replaceChildren()
  readout()
  if (sv.keepEditor) requestAnimationFrame(() => cm.refresh())
}
document.addEventListener('click', (e) => {
  const action = e.target.closest('button[data-survey]')
  if (!action || action.disabled || route !== 'home') return
  const { survey, n, choice } = action.dataset
  if (survey === 'paper') {
    const paper = $('#paper')
    paper.focus({ preventScroll: true })
    paper.scrollIntoView({ block: 'start' })
    return
  }
  if (survey === 'jump') return svFocus()
  if (job) return
  const v = active()
  switch (survey) {
    case 'pin': {
      if (r.final) return
      r.pin = r.pin === +n ? null : +n
      persist()
      if (!v) $('#brief').dataset.key = [d.id, r.pin ?? '-', 'open'].join(':')
      $$('[data-survey=pin]').forEach((x) => {
        const selected = +x.dataset.n === r.pin
        x.setAttribute('aria-pressed', String(selected))
        x.title = selected ? 'Unpin' : 'Pin this observation'
      })
      $$('.sv-pin-message').forEach((x) => {
        x.dataset.pinned = String(r.pin != null)
        x.innerHTML = svPin + svPinMessage()
      })
      if (v && !sv.editor) LREvidence.render(v, svBase(v), r.pin ?? null)
      say(r.pin == null ? 'Observation unpinned.' : lesson.notes[+n][0] + ' pinned. Your order is unchanged.')
      break
    }
    case 'review':
      svReview()
      break
    case 'editOrder':
      order = null
      svTransition(sv.returnTo || 'shop')
      break
    case 'discard':
      clearChoices()
      svTransition(sv.returnTo || 'shop')
      break
    case 'clear':
      clearChoices()
      $('#plan [data-do=sensor]:enabled, #plan [data-do=pack]:enabled')?.focus()
      break
    case 'confirm':
    case 'buyOnly':
      if (!order || order.round !== r || order.key !== Catalog.key(r) || r.final || !action.isConnected)
        return
      if (priceOf(order.next)) buy(action, survey === 'confirm' && !!v && hasModel())
      else {
        order = null
        svTransition(hasModel() ? 'ready' : 'methods')
      }
      break
    case 'forecast':
      sv.forecast = sv.forecast === choice ? null : choice
      $$('#plan [data-choice]').forEach((x) =>
        x.setAttribute('aria-pressed', String(x.dataset.choice === sv.forecast)),
      )
      break
    case 'shop':
      svTransition('shop')
      break
    case 'hideEditor': {
      sv.keepEditor = false
      const wasEditor = sv.editor
      if (full.open) collapse()
      if (wasEditor) svTransition('ready')
      else surveyRedraw()
      break
    }
    case 'draft':
      clearChoices()
      svTransition('ready')
      break
    case 'back':
      clearChoices()
      svTransition('result')
      break
    case 'notes':
      LRJournal.open(v)
      break
    case 'inspectData':
      CampaignData.open()
      break
    case 'inspect':
      LREvidence.inspect(v, svBase(v), +n)
      break
  }
})
