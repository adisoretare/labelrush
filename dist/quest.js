// A level as an expedition: map, station, readings, model, rover, refit.
// Training goes through the same local Python worker as every other activity.
// Only readings from sensors on board enter the fit. Validation answers stay
// here until the predictions are back.
;(function () {
  'use strict'
  const { worlds, rules, finds: findText } = LRWorlds, S = LRQuestStore, A = LRArt, F = LRField
  const Odds = window.QuestOdds
  const root = document.getElementById('quest')
  const order = ['mars', 'ocean', 'forest', 'factory', 'lunar'], places = { mars: 'Mars', ocean: 'Reef', forest: 'Forest', factory: 'Factory', lunar: 'Moon' }
  const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)]
  const tints = { mars: [[255, 137, 77], [92, 224, 211]], ocean: [[238, 202, 137], [255, 122, 106]], forest: [[196, 163, 107], [142, 224, 122]], factory: [[150, 180, 190], [255, 132, 66]], lunar: [[150, 145, 190], [255, 214, 92]], hive: [[255, 205, 86], [118, 190, 235]] }
  let id, w, d, s, field, beat = 0, item = null, ticket = null, grid = null, spotted = -1, tool = null, split = false, outcome = null, playing = 0, hold = null, before = null, guess = null, filter = null, table = false, trainNote = '', practice = null, warned = false, menu = null, allRules = false

  // ---------- small helpers
  const num = n => Math.floor(n / 100)
  const show = n => Math.round(n * 100)
  const btn = (act, label, cls = '', more = '') => `<button type="button" class="${cls}" data-q="${act}" ${more}>${label}</button>`
  const main = (act, label, more = '') => btn(act, `<span>${label}</span>${icon('arrow')}`, 'q-main', more)
  const say = (t, face = w.crew, who = w.name) => `<div class="q-say">${A.portrait(face)}<div><small>${who}</small><p>${t}</p></div></div>`
  const f = k => d.features[k]
  const names = () => w.names || d.labels
  const sites = () => d.train.slice(0, s.rows)
  const spots = group => S.places(id)[group]
  const left = () => S.purse - S.cost(id, s)
  const aboard = () => S.picked(s.mask)
  const known = () => S.picked(s.known)
  const words = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] || String(n)
  const caps = t => t[0].toUpperCase() + t.slice(1)
  const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)
  const dot = k => `<i class="qm-key k${k}" aria-hidden="true"><b></b></i>`
  const fill = t => {
    const n = 12, found = d.train.slice(0, n).filter(r => r[4]).length
    return t.replace('{n}', n).replace('{found}', words(found)).replace('{Found}', caps(words(found))).replace('{Other}', caps(words(n - found))).replace('{sites}', w.sites)
  }
  const coins = n => `<span class="q-cost" role="img" aria-label="${plural(n, 'credit')}">${A.coin()}<b>${n}</b></span>`
  const currentRun = () => s.runs.find(r => S.sig(r) === S.sig(s))
  const lastRun = () => s.runs.find(r => S.sig(r) === s.last)
  const title = () => w.title || Lessons[id].title
  function save() {
    if (!S.store(id) && !warned) { warned = true; toast('This browser is blocking saves. Download your report before closing.') }
  }
  let toastTimer
  function toast(t) {
    const n = $('#qToast')
    if (!n) return
    n.textContent = t; n.hidden = false
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { n.hidden = true }, 4200)
  }

  // ---------- frame
  const trail = [['map', 'Map', 'map'], ['shop', 'Station', 'market'], ['compare', 'Readings', 'scan'], ['model', 'Model', 'flask'], ['send', 'Send', 'play'], ['refit', 'Improve', 'reset']]
  const reachable = st => st === 'map' || st === 'shop' || (st === 'compare' && s.known) || (st === 'model' && s.mask) || (['send', 'refit'].includes(st) && s.last)
  // A reopened result still knows which plan it is being compared with.
  const comeBack = () => { before = s.runs.find(r => S.sig(r) === s.prev) || null }
  function open(world) {
    id = world; w = worlds[id]
    S.forget(id)
    d = S.data(id); s = S.load(id)
    comeBack()
    beat = 0; item = null; ticket = null; grid = null; spotted = -1; tool = null; split = false; outcome = null; guess = null; filter = null; table = false; trainNote = ''; practice = null; warned = false; menu = null; allRules = false
    root.hidden = false
    root.dataset.world = id
    document.title = title() + ' · LabelRush'
    root.innerHTML = `<header class="q-hud">
      <a href="#cover" class="q-home" aria-label="All levels">${icon('arrow')}<span>Levels</span></a>
      <h1 id="qTitle" tabindex="-1">${title()}${S.season(id) > 1 ? ` <small>Season ${S.season(id)}</small>` : ''}</h1>
      <div class="q-purse" id="qPurse" role="status"></div>
      ${btn('notebook', `${icon('book')}<span class="sr">Notebook</span><span id="qFound"></span>`, 'q-tool', 'id="qBook"')}
      ${btn('more', icon('list'), 'q-tool', 'aria-label="More tools" id="qMore"')}
    </header>
    <div class="q-trail" role="navigation" aria-label="Expedition steps">${trail.map(([k, t, i]) => btn('go', `${icon(i)}<span>${t}</span>`, '', `data-stage="${k}"`)).join('')}</div>
    <main class="q-stage" id="qStage">
      <div class="q-scene" id="qScene"><div class="q-paint" aria-hidden="true"></div>
        <div id="qField" class="qf" tabindex="0" role="group" aria-roledescription="site map"></div><div id="qOver"></div></div>
      <section class="q-panel" id="qPanel" aria-live="off"></section>
    </main>
    <p id="qToast" role="status" hidden></p><p class="sr" id="qLive" role="status"></p>
    <dialog id="qSheet" aria-labelledby="qSheetTitle"></dialog>`
    field = F.create($('#qField'), { pick: i => tap(i), tool: onTool, settled: onSettled })
    $('#qSheet').addEventListener('click', e => { if (e.target === $('#qSheet')) $('#qSheet').close() })
    if (!s.briefed) s.stage = 'brief'
    draw(true)
    warm()
  }
  // Start Python while the player explores, so the first training run is quick.
  function warm() { if (state === 'idle' && !job) try { boot() } catch {} }
  function close() {
    if (root.hidden) return
    stop()
    clearTimeout(hold); playing++
    field?.destroy(); field = null
    root.hidden = true
    root.replaceChildren()
  }
  function hud() {
    const n = left()
    $('#qPurse').innerHTML = `<span class="q-coins" aria-hidden="true">${Array.from({ length: S.purse }, (_, i) => A.coin(i >= n)).join('')}</span><b>${n}</b><span> left</span><span class="sr"> of ${S.purse} credits</span>${s.mask || s.rows > 12 ? '' : `<small>${S.rowPrice[12]} paid for notes</small>`}`
    $('#qFound').innerHTML = w.finds.length ? `${w.finds.filter(k => s.finds[k]).length}/${w.finds.length}<span class="q-wide"> finds</span>` : 'Notes'
    $$('.q-trail button').forEach(b => {
      const st = b.dataset.stage, on = st === s.stage
      b.toggleAttribute('data-on', on)
      on ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')
      b.disabled = !reachable(st) || !!ticket
    })
  }
  function go(stage, focus = true) {
    if (ticket) return
    clearTimeout(hold); playing++
    if (s.stage === 'shop' && stage !== 'shop') { s.fresh = 0; s.freshRows = false }
    if (stage !== 'send') { outcome = null; filter = null }
    table = false
    $('#qToast').hidden = true
    s.stage = stage
    if (stage !== 'brief') s.briefed = true
    save(); draw(focus)
  }
  function draw(focus) {
    root.dataset.stage = s.stage
    hud()
    const over = $('#qOver')
    over.innerHTML = ''
    ;({ brief, map, shop, compare, model, send, refit })[s.stage]()
    if (focus) { ($('.q-panel [data-focus]') || $('#qTitle')).focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); $('#qPanel').scrollTop = 0 }
  }
  const panel = html => { $('#qPanel').innerHTML = html }

  // ---------- 1 briefing
  function brief() {
    const again = S.season(id) > 1, gap = d.gone >= 0 ? `The ${f(d.gone).name.toLowerCase()} is out for repair this season.` : d.short ? `Nobody could write up ${d.short} ${w.sites} this season. You can have ${[12, 48, 144].filter(n => n !== d.short).join(' or ')}.` : ''
    const lines = again ? [`Season ${S.season(id)}. We’ve surveyed ${w.place} again. The rules of the place haven’t changed, but every ${w.site} is new.`, gap ? `One problem. ${gap} What will you do instead?` : `Everything is in stock. Last season’s plan is on board. Will it work a second time?`] : w.brief
    const last = beat >= lines.length, spent = S.cost(id, s)
    root.toggleAttribute('data-talk', !last)
    $('#qOver').innerHTML = ''
    panel(last ? `<div class="q-job" data-focus tabindex="-1"><small>Your job</small><h2>${w.job1}<br><em>${w.job2}</em></h2>
        <ul><li>${dot(1)}<span><b>Score ${d.goal} or more</b>on 100 ${w.sites} the ${w.who} hasn’t seen. ${names()[1]} and ${names()[0].toLowerCase()} count equally.</span></li>
        <li>${A.coin()}<span><b>${S.purse} credits</b>${again && s.mask ? `What’s on board from last season uses ${spent}. You have ${left()} left.` : `Notes on 12 ${w.sites} we already know cost ${S.rowPrice[12]}. You have ${S.purse - 2} left.`} ${w.save}</span></li></ul>
        ${main('go', 'Open the map', 'data-stage="map"')}</div>` :
      `<div data-focus tabindex="-1">${say(fill(lines[beat]), w.crew, w.name + ' · ' + w.job)}</div>
        <div class="q-row">${beat ? btn('beat', 'Back', 'q-quiet', 'data-step="-1"') : btn('beat', 'Skip', 'q-quiet', 'data-step="9"')}<span class="q-steps" role="img" aria-label="${beat + 1} of ${lines.length}">${lines.map((_, i) => `<i ${i === beat ? 'data-on' : ''}></i>`).join('')}</span>${main('beat', 'Next', 'data-step="1"')}</div>`)
  }

  // ---------- 2 map
  const asSites = (rows, at, extra = () => ({})) => rows.map((r, i) => ({ v: r, label: r[4], at: at[i], ...extra(r, i) }))
  function map() {
    field.show({ kind: 'map', tray: w.tray, sites: asSites(sites(), spots('train')), key: 'train' })
    $('#qField').setAttribute('aria-label', `Map of ${s.rows} ${w.sites}. Use the arrow keys to visit each one.`)
    // Keep the key off the marks. Use the emptier top corner.
    const [W] = field.size, top = side => field.spots.filter(([x, y]) => y < 64 && (side ? x > W - 170 : x < 170)).length
    $('#qOver').innerHTML = legend(top(0) > top(1) ? 'far' : '') + `<p class="q-caption">${painted()}</p>`
    if (spotted >= 0) field.pick(spotted)
    mapPanel()
  }
  const painted = () => w.tray ? 'Each mark is one part from the tray.' : 'Site positions come from the survey. The scenery is painted.'
  const legend = (flat = '') => `<div class="q-legend ${flat}">${[1, 0].map(k => `<span>${dot(k)}${names()[k]}</span>`).join('')}</div>`
  function card(r, i, verdict = '') {
    return `<article class="q-card"><div class="q-core">${LREvidence.art(id === 'hive' ? 'forest' : id, r[4])}<div><small>${caps(w.site)} ${i + 1}</small><h2>${dot(r[4])}${w.truth[r[4]]}</h2>${verdict}</div></div>
      <ul class="q-reads">${d.features.map((x, k) => s.known >> k & 1 ? `<li>${A.instrument(x.key)}<span>${x.name}</span>${gauge(k, r[k])}</li>` : `<li data-off>${A.instrument(x.key)}<span>${x.name}</span><em>not measured</em></li>`).join('')}</ul></article>`
  }
  const nearest = r => { const ks = aboard(); return sites().map(v => [ks.reduce((n, k) => n + (v[k] - r[k]) ** 2, 0), v[4]]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(v => names()[v[1]].toLowerCase()).join(', ') }
  const gauge = (k, v) => `<span class="q-gauge" title="${w.ends[f(k).key].join(' to ')}"><i style="left:${show(v)}%"></i></span><b class="q-read">${show(v)}</b>`
  function stepper() {
    return `<div class="q-step">${btn('step', icon('arrow'), '', 'data-step="-1" aria-label="Previous ' + w.site + '"')}<span>${spotted < 0 ? `${s.rows} ${w.sites}` : `${spotted + 1} of ${s.rows}`}</span>${btn('step', icon('arrow'), '', 'data-step="1" aria-label="Next ' + w.site + '"')}</div>`
  }
  function mapPanel() {
    const list = sites(), r = list[spotted]
    const talk = !r ? `These are the ${s.rows} ${w.sites} in your notes. We already know what each one was. <b>Tap one.</b>` :
      !s.known ? 'We know <b>what</b> we found here. We never measured <b>why</b>. Let’s get a sensor.' :
      s.tapped < 5 ? `Each sensor you pay for fills in one reading at every ${w.site}.` : 'Seen enough? Line the readings up and look for a pattern.'
    panel(`${say(talk)}${r ? card(r, spotted) : ''}${stepper()}
      <div class="q-foot">${s.known ? main('go', 'Compare readings', 'data-stage="compare"') + btn('go', 'Station', 'q-quiet', 'data-stage="shop"') : main('go', 'Visit the station', 'data-stage="shop"')}</div><p class="q-fine q-small">${painted()}</p>`)
  }
  function tap(i) {
    spotted = i
    field.pick(i)
    if (s.stage === 'send') return sendPanel()
    s.tapped++
    const r = sites()[i]
    if (!r) return
    $('#qLive').textContent = `${w.site} ${i + 1}. ${names()[r[4]]}. ` + known().map(k => `${f(k).name} ${show(r[k])}`).join(', ')
    if (s.stage === 'map') mapPanel()
    if (s.stage === 'compare') comparePanel()
    if (s.stage === 'model' && !practice) modelPanel()
  }

  // ---------- 3 station
  // The peek uses the first four of each group from a separate free set.
  const peeks = () => [0, 1].flatMap(g => d.preview.filter(r => r[4] === g).slice(0, 4))
  function shop() {
    field.show({ kind: 'map', sites: [], key: 'none' })
    const onRack = k => s.mask >> k & 1
    $('#qOver').innerHTML = `<div class="q-station"><div class="q-window" aria-hidden="true"></div>
      <div class="q-shelf" role="group" aria-label="Sensors for rent">${d.features.map((x, k) => `<button type="button" data-q="item" data-item="${k}" aria-pressed="${item === k}" ${onRack(k) || k === d.gone ? 'data-gone' : ''}>${A.instrument(x.key)}<span class="q-tag"><b>${x.name}</b>${onRack(k) ? `<em>on board</em>` : k === d.gone ? `<em>in repair</em>` : coins(x.price)}</span></button>`).join('')}
        <button type="button" data-q="item" data-item="notes" aria-pressed="${item === 'notes'}">${A.notebook(s.rows)}<span class="q-tag"><b>${caps(w.site)} notes</b><em>${s.rows} ${w.sites}</em></span></button></div>
      <div class="q-rack" role="group" aria-label="On board"><small>On board</small>${A.notebook(s.rows)}${[0, 1, 2, 3].map(n => { const k = aboard()[n]; return `<span class="q-slot" ${k == null ? '' : 'data-full'}>${k == null ? '' : A.instrument(f(k).key)}</span>` }).join('')}<span class="q-sum"><b>${S.cost(id, s)}</b> of ${S.purse} spent</span></div></div>`
    shopPanel()
  }
  function shopPanel() {
    const next = s.known ? main('go', 'Compare readings', 'data-stage="compare"') : ''
    if (item === 'notes') return panel(`<div data-focus tabindex="-1"><h2>${caps(w.site)} notes</h2><p>The model learns from ${w.sites} you already know. More notes, more examples.</p></div>
      <div class="q-books">${[12, 48, 144].map(n => {
        const on = n === s.rows, diff = S.rowPrice[n] - S.rowPrice[s.rows], lock = n < s.rows && !s.freshRows && !returned('rows'), out = n === d.short
        return `<button type="button" data-q="rows" data-size="${n}" aria-pressed="${on}" ${diff > left() || lock || out ? 'disabled' : ''}>${A.notebook(n)}<b>${n} ${w.sites}</b><span>${out ? 'none this season' : on ? 'you have these' : diff > 0 ? '+' + diff + ' credits' : lock ? 'return after the run' : 'get ' + -diff + ' back'}</span></button>`
      }).join('')}</div><div class="q-foot">${next}</div>`)
    if (item == null) return panel(`${say('Rent what you think matters. <b>Tap a sensor</b> to see what it does.')}
      ${w.clues.length ? `<div class="q-clues"><small>What the crew noticed</small>${w.clues.slice(0, s.trip ? 3 : 2).map(c => `<p>${c}</p>`).join('')}</div>` : ''}
      <p class="q-fine">Gear is rented for one run. When the ${w.who} comes back, you can return anything for a full refund.</p>`)
    const k = item, x = f(k), on = s.mask >> k & 1, price = x.price
    const twin = w.twin.includes(x.key) && d.features.find(o => o.key !== x.key && w.twin.includes(o.key))
    const undo = s.fresh >> k & 1, back = on && !undo && returned(k)
    panel(`<div data-focus tabindex="-1" class="q-item"><h2>${x.name}</h2><p>${x.description}</p>${twin ? `<p class="q-twin">${twin.price > x.price ? `The ${twin.name.toLowerCase()} measures the same thing more exactly, for ${twin.price}.` : `The ${twin.name.toLowerCase()} is a rougher version, for ${twin.price}.`}${d.gone >= 0 && f(d.gone) === twin ? ' It’s in repair.' : ''}</p>` : ''}</div>
      ${s.known >> k & 1 ? `<p class="q-fine">${icon('check')} You have this reading for every ${w.site} in your notes.</p>` : peek(k)}
      <div class="q-foot">${k === d.gone ? `<p class="q-warn">In repair this season. You can’t rent it.</p>${next}` : on ? next + (undo ? btn('undo', `Put it back`, 'q-quiet', `data-k="${k}"`) : back ? btn('undo', `Return it for ${price}`, 'q-quiet', `data-k="${k}"`) : '')
        : price > left() ? `<p class="q-warn">You need ${price - left()} more. ${s.runs.length ? 'Return something first.' : ''}</p>${next}`
        : `<button type="button" class="q-main q-buy" data-q="buy" data-k="${k}"><span>Rent it</span>${coins(price)}</button>${s.known ? btn('go', 'Compare readings', 'q-quiet', 'data-stage="compare"') : ''}`}</div>`)
  }
  function peek(k) {
    const [lo, hi] = w.ends[f(k).key], rows = peeks()
    return `<figure class="q-peek"><figcaption>A free peek at eight other ${w.sites}. So few can mislead.</figcaption>${legend('flat')}<div class="q-peekline">${rows.map((r, i) => `<i class="qm-key k${r[4]}" style="left:${show(r[k])}%;${r[4] ? 'bottom:54%' : 'top:54%'}"><b></b></i>`).join('')}</div><div class="q-ends"><span>◂ ${lo}</span><span>${hi} ▸</span></div>
      <p class="sr">${rows.map(r => `${names()[r[4]]} ${show(r[k])}`).join(', ')}</p></figure>`
  }
  // Anything that has been out on a run can be returned.
  const returned = k => {
    const run = lastRun()
    return !!run && (k === 'rows' ? run.rows === s.rows : !!(run.mask >> k & 1))
  }
  function buy(k) {
    if (s.mask >> k & 1 || k === d.gone || f(k).price > left()) return
    s.mask |= 1 << k; s.known |= 1 << k; s.fresh |= 1 << k
    grid = null
    s.axes = [...s.axes.filter(a => s.mask >> a & 1), k].slice(-2)
    save(); tone(620, .09); tone(880, .12, .07)
    fly(k)
    shop(); hud()
    toast(`${f(k).name} is on board. ${left()} credits left.`)
  }
  function fly(k) {
    const from = $('#qPurse'), to = $(`[data-item="${k}"]`)
    if (quiet || !from || !to) return
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), n = f(k).price
    for (let i = 0; i < n; i++) {
      const c = document.createElement('span')
      c.className = 'q-fly'; c.innerHTML = A.coin()
      root.append(c)
      c.animate([{ transform: `translate(${a.left + a.width / 2}px,${a.top}px)` }, { transform: `translate(${(a.left + b.left) / 2}px,${Math.min(a.top, b.top) + 10}px)`, offset: .45 }, { transform: `translate(${b.left + b.width / 2}px,${b.top + b.height * .6}px) scale(.6)` }], { duration: 560, delay: i * 80, easing: 'ease-in', fill: 'both' }).onfinish = () => c.remove()
    }
  }
  function giveBack(k) {
    if (s.fresh >> k & 1) { s.known &= ~(1 << k); s.axes = s.axes.filter(a => a !== k) }   // never opened, so nothing learned
    s.mask &= ~(1 << k); s.fresh &= ~(1 << k); grid = null
    save(); shop(); hud()
  }
  function setRows(n) {
    const up = n > s.rows
    s.rows = n; s.freshRows = up; grid = null; s.cuts = {}
    save(); shop(); hud(); toast(`Your notes now cover ${n} ${w.sites}.`)
  }

  // ---------- 4 readings
  const label = k => ({ name: f(k).name, ends: w.ends[f(k).key] })
  function plotView(extra = {}) {
    const ks = s.axes.length ? s.axes : known().slice(0, 1)
    return { kind: ks.length > 1 ? 'spread' : 'line', ks, labels: ks.map(label), groups: names(), tints: tints[id], sites: asSites(sites(), spots('train')), key: 'train', ...extra }
  }
  const laneNames = k => { const e = w.ends[f(k).key]; return [caps(e[1]), caps(e[0])] }
  function compare() {
    s.axes = s.axes.filter(k => s.known >> k & 1)
    if (!s.axes.length) s.axes = known().slice(0, 1)
    const two = s.axes.length > 1
    if (split && two) {
      field.show({ ...plotView(), kind: 'line', ks: [s.axes[0]], labels: [label(s.axes[0])], split: s.axes[1], lanes: laneNames(s.axes[1]) })
    } else {
      split = false
      const kind = tool === 'zone' && !two ? 'zone' : two ? 'line' : 'cut'
      const start = kind === 'line' ? { line: s.line || [.12, .5, .88, .5] } : {}
      field.show(plotView({ tool: { kind, ...start } }))
      if (kind === 'line' && !s.line) tool = 'line'
    }
    if (spotted >= 0) field.pick(spotted)
    $('#qField').setAttribute('aria-label', two ? `${f(s.axes[1]).name} against ${f(s.axes[0]).name} for ${s.rows} ${w.sites}` : `${s.rows} ${w.sites} lined up by ${f(s.axes[0]).name}`)
    $('#qOver').innerHTML = legend()
    comparePanel()
  }
  function showTable() {
    const old = $('.q-table')
    if (!table) return old?.remove()
    old ? old.outerHTML = tableView() : $('#qOver').insertAdjacentHTML('beforeend', tableView())
    $('.q-table [data-on]')?.scrollIntoView({ block: 'nearest' })
  }
  // The learned rule in words, for anyone who can't see the striped ground.
  function ruleWords() {
    if (!grid || grid.none || aboard().length > 2) return ''
    const g = turned(grid), hot = names()[1].toLowerCase(), runs = a => { const out = []; a.forEach((v, i) => { if (v && !a[i - 1]) out.push([i, i]); if (v) out.at(-1)[1] = i }); return out.map(([p, q]) => p === 0 && q === 99 ? 'at every reading' : p === 0 ? `below ${q + 1}` : q === 99 ? `above ${p}` : `from ${p} to ${q + 1}`).join(' and ') || 'nowhere' }
    if (g.length === 100) return `It calls ${hot} ${runs(g)} on ${f(s.axes[0]).name.toLowerCase()}.`
    const [x, y] = s.axes.map(k => f(k).name.toLowerCase())
    return `Where it calls ${hot}. ` + [10, 30, 50, 70, 90].map(v => `At ${x} ${v}, ${y} ${runs(Array.from({ length: 100 }, (_, i) => g[(99 - i) * 100 + v]))}.`).join(' ')
  }
  const oddWords = (n, total) => n === 0 ? 'Nothing mixed up' : `${n} of ${total} mixed up`
  function comparePanel() {
    const two = s.axes.length > 1, n = s.rows, k0 = s.axes[0], mix = split ? null : field.mixed()
    const kind = field.view.tool, all = known()
    const best = !two && kind === 'cut' ? F.bestCut(field.view.sites || asSites(sites(), spots('train')), k0) : null
    let talk
    if (split) talk = `Look at the top half, then the bottom half. Is the pattern the same?`
    else if (two) talk = s.line ? (mix === 0 ? 'Clean split. Now find a model that can do the same.' : mix / n > .3 ? 'Still badly mixed. Could <b>any</b> straight border fix that?' : 'Not bad. Can you get more of them on the right side?') : `Now each ${w.site} has two readings, so it can move up as well as across. <b>Drag the border</b> to split the groups, or go straight to a model.`
    else if (kind === 'zone') talk = 'Two gates make a safe zone. <b>Slide both</b> until one group is inside.'
    else if (s.cuts[k0] == null) talk = `Every ${w.site} just lined up by ${f(k0).name.toLowerCase()}. <b>Slide the gate</b> to split the two groups.`
    else if (s.cuts[k0] <= best) talk = best / n > .28 ? `That’s the best this reading can do. ${caps(names()[0].toLowerCase())} and ${names()[1].toLowerCase()} are mixed all along it.` : best === 0 ? 'A perfect split on these. Will it hold on new ones?' : `That’s the best single gate. ${all.length < 2 ? 'Would a second reading sort out the rest?' : 'Now add a second reading.'}`
    else talk = `You’re at ${s.cuts[k0]} mixed up. There’s a better spot.`
    if (!two && !split && n === 12 && s.cuts[k0] != null && s.cuts[k0] <= Math.max(best, 3)) talk += ' With only 12, luck can look like a pattern.'
    const r = sites()[spotted]
    panel(`${say(talk || '')}
      <div class="q-pick" role="group" aria-label="Readings to compare">${all.map(k => `<button type="button" data-q="axis" data-k="${k}" aria-pressed="${s.axes.includes(k)}">${A.instrument(f(k).key)}<span><b>${f(k).name}</b><small>${s.cuts[k] != null ? `alone, ${s.cuts[k]} mixed up` : two && s.axes.includes(k) ? 'tap to see it alone' : s.axes.includes(k) ? 'on its own now' : 'tap to add it'}${s.mask >> k & 1 ? '' : ' · not on board'}</small></span>${s.axes.length > 1 && s.axes.includes(k) ? `<em>${s.axes[0] === k ? '↔' : '↕'}</em>` : ''}</button>`).join('')}</div>
      ${two ? legend('flat') : ''}${`<div class="q-meter" ${split || (two && !s.line) ? 'hidden' : ''}><b id="qMix">${mix == null ? '' : oddWords(mix, n)}</b><span><i id="qMixBar" style="width:${mix == null ? 0 : 100 * (1 - mix / n)}%"></i></span></div>
      ${toolSlider(kind)}
      <div class="q-toggles">${!two && w.tools.includes('zone') ? btn('zone', tool === 'zone' ? 'Use one gate' : 'Use two gates', 'q-chip') : ''}${two && w.tools.includes('split') ? btn('split', split ? 'Back to one crowd' : `Split by ${f(s.axes[1]).name.toLowerCase()}`, 'q-chip') : ''}${btn('table', table ? 'Back to the picture' : 'Show as a table', 'q-chip')}</div>
      ${r ? `<p class="q-one">${dot(r[4])}<b>${caps(w.site)} ${spotted + 1}</b> ${s.axes.map(k => `${f(k).name} ${show(r[k])}`).join(' · ')}</p>` : ''}`}
      <div class="q-foot">${s.mask ? main('go', 'Choose a model', 'data-stage="model"') : main('go', 'Visit the station', 'data-stage="shop"')}${s.mask ? btn('go', 'Station', 'q-quiet', 'data-stage="shop"') : ''}</div>`)
    showTable()
  }
  function toolSlider(kind) {
    if (kind === 'cut') return `<label class="q-slide">Gate<input type="range" min="0" max="100" value="${show(field.tool.cut)}" data-gate="0" aria-label="Gate position on ${f(s.axes[0]).name}" aria-valuetext="${show(field.tool.cut)}. ${oddWords(field.mixed(), s.rows)}"></label>`
    if (kind === 'zone') return `<div class="q-slide two">${[0, 1].map(i => `<label>${i ? 'High gate' : 'Low gate'}<input type="range" min="0" max="100" value="${show(field.tool.zone[i])}" data-gate="${i}"></label>`).join('')}</div>`
    return ''
  }
  function tableView() {
    const ks = known(), k0 = s.axes[0]
    const rows = sites().map((r, i) => [r, i]).sort((a, b) => a[0][k0] - b[0][k0])
    return `<div class="q-table" tabindex="0" role="region" aria-label="All readings"><table><thead><tr><th>${caps(w.site)}</th><th>Found</th>${ks.map(k => `<th ${k === k0 ? 'aria-sort="ascending"' : ''}>${f(k).name}</th>`).join('')}</tr></thead><tbody>${rows.map(([r, i]) => `<tr ${i === spotted ? 'data-on' : ''}><td>${i + 1}</td><td>${dot(r[4])}${names()[r[4]]}</td>${ks.map(k => `<td>${show(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  }
  function onTool(kind, st, mix) {
    const n = s.rows, m = $('#qMix')
    if (m) { m.textContent = oddWords(mix, n); $('#qMixBar').style.width = 100 * (1 - mix / n) + '%' }
    if (kind === 'cut' || kind === 'zone') $$('[data-gate][type=range]').forEach((i, g) => { const v = show(kind === 'cut' ? st.cut : st.zone[g]); if (document.activeElement !== i) i.value = v; i.setAttribute('aria-valuetext', `${v}. ${oddWords(mix, n)}`) })
  }
  function onSettled(kind, st, mix) {
    if (s.stage !== 'compare') return
    const at = document.activeElement?.dataset?.gate, end = document.activeElement?.dataset?.end
    if (kind === 'cut' || kind === 'zone') s.cuts[s.axes[0]] = Math.min(s.cuts[s.axes[0]] ?? 999, mix)
    if (kind === 'line') s.line = st.line.map(n => Math.round(n * 1000) / 1000)
    save(); comparePanel()
    if (at != null) $(`[data-gate="${at}"][type=range]`)?.focus({ preventScroll: true })
    else if (end != null) $(`[data-end="${end}"]`)?.focus({ preventScroll: true })
  }
  function axis(k) {
    if (s.axes.includes(k)) s.axes = [k]   // tapping one of a pair shows it alone
    else s.axes = [...s.axes, k].slice(-2)
    split = false; s.line = null; tool = tool === 'zone' ? 'zone' : null
    save(); compare()
  }

  // ---------- 5 model
  // The worker paints the lower-numbered sensor across. Turn its grid when the
  // player has put that sensor up the side.
  const turned = g => g.length === 100 || s.axes[0] < s.axes[1] ? g : g.map((_, i) => g[(99 - i % 100) * 100 + 99 - Math.floor(i / 100)])
  function drawFit() {
    // Two readings can be drawn flat. Show the pair on board when there are more.
    const on = aboard(), kept = s.axes.filter(k => on.includes(k))
    s.axes = kept.length === Math.min(2, on.length) ? kept : on.slice(0, 2)
    field.show(plotView({ grid: on.length <= 2 && grid && !grid.none ? turned(grid) : null }))
  }
  function model() {
    if (w.practice && s.tried == null && !s.runs.length) { practice = practice || { at: 0, right: 0, calls: [] }; return tryFirst() }
    practice = null
    if (w.lazy && !s.lazy) return lazyFirst()
    if (!aboard().length) return go('shop')
    drawFit()
    $('#qOver').innerHTML = legend()
    modelPanel()
  }
  // Five rules at once is a lot to meet. The first Mars run starts with two.
  const shown = () => id === 'mars' && !s.trip && !allRules && [0, 2].includes(s.model) ? [0, 2] : [0, 1, 2, 3, 4]
  function modelPanel() {
    const on = aboard(), ready = !!grid && grid.sig === S.sig(s), busy = !!ticket, name = FieldModels[s.model].name
    panel(`${say(busy ? (state === 'ready' ? 'Learning from your notes…' : 'Waking up the computer. The first time takes a few seconds.') :
      ready ? (on.length > 2 ? `Trained. With ${words(on.length)} readings the rule can’t be drawn flat, but it works the same way.` : grid.every(v => v === grid[0]) ? `It found no border in these readings, so it will call every ${w.site} <b>${names()[grid[0]].toLowerCase()}</b>.` : `This is the rule it learned from your ${s.rows} ${w.sites}. The striped ground is what it will call <b>${names()[1].toLowerCase()}</b>.`) :
      trainNote || (s.runs.length ? 'Pick how it should decide.' : `A <b>model</b> is a rule learned from examples. Which rule suits the pattern you saw?`))}
      ${ready ? `<p class="sr">${ruleWords()}</p>` : ''}${on.length > 1 ? legend('flat') : ''}<div class="q-rules" role="radiogroup" aria-label="Model">${shown().map(i => [rules[i], i]).map(([r, i]) => `<button type="button" role="radio" aria-checked="${s.model === i}" tabindex="${s.model === i ? 0 : -1}" data-q="rule" data-n="${i}" ${busy ? 'disabled' : ''}>${A.rule(i)}<span><b>${r.title}</b>${s.model === i ? `<span>${fill(r.how)}</span><small>Engineers call it ${name.replace(/^(?!Gaussian)./, c => c.toLowerCase())}.</small>` : ''}</span></button>`).join('')}</div>${shown().length < 5 && !busy ? btn('rules', 'Three more ways to decide', 'q-quiet') : ''}
      ${busy ? '' : btn('table', table ? 'Back to the picture' : 'Show as a table', 'q-chip')}
      <div class="q-foot">${busy ? btn('stop', 'Cancel', 'q-quiet') : ready ? main('launch', w.send) : main('train', `Train on ${s.rows} ${w.sites}`)}</div>`)
    showTable()
  }
  function tryFirst() {
    const on = aboard(), p = practice, rows = d.preview.slice(0, 5), done = p.at >= rows.length
    if (!on.length) return go('shop')
    const kept = s.axes.filter(k => on.includes(k)), ks = s.axes = kept.length ? kept : on.slice(0, 2)
    const list = asSites(sites(), spots('train'), () => ({ state: 'ghost' }))
    rows.slice(0, p.at + (done ? 0 : 1)).forEach((r, i) => list.push({ v: r, label: r[4], at: [0, 0], state: i < p.at ? (p.calls[i] === r[4] ? 'right' : 'wrong') : 'ask' }))
    field.show({ ...plotView(), sites: list, key: 'try' })
    $('#qOver').innerHTML = legend()
    panel(done ? `${say(`You called ${p.right} of ${rows.length} right, just from readings. That’s all a <b>model</b> does. It learns a rule from your notes, then calls every new ${w.site}.`)}
      <div class="q-foot">${main('tried', 'Teach the ' + w.who)}</div>` :
      `${say(p.at ? (p.calls[p.at - 1] === rows[p.at - 1][4] ? `Right. It was ${names()[rows[p.at - 1][4]].toLowerCase()}. Next one.` : `It was ${names()[rows[p.at - 1][4]].toLowerCase()}. The readings can fool you. Next one.`) : `You try first. Here’s a new site, marked <b>?</b>. Look at its neighbors. Would you drill?`)}
      <ul class="q-reads">${ks.map(k => `<li>${A.instrument(f(k).key)}<span>${f(k).name}</span>${gauge(k, rows[p.at][k])}</li>`).join('')}</ul>
      <div class="q-foot q-two">${btn('call', `${dot(1)} Ice, drill`, 'q-main alt', 'data-n="1"')}${btn('call', `${dot(0)} Rock, drive on`, 'q-main alt', 'data-n="0"')}</div>${btn('tried', 'Skip this', 'q-quiet')}`)
    $('#qLive').textContent = done ? '' : `New site. ${ks.map(k => `${f(k).name} ${show(rows[p.at][k])}`).join(', ')}. The three known sites most like it: ${nearest(rows[p.at])}.`
  }
  // Moon only. A detector with no learning at all still sounds impressive.
  function lazyFirst() {
    const rare = d.validation.filter(r => r[4]).length, right = 100 - rare
    const step = practice?.lazy || 0
    drawFit()
    $('#qOver').innerHTML = legend()
    practice = { lazy: step }
    panel(step ? `${say(`It says <b>“static”</b> every single time. It never learned anything.`)}
      <div class="q-lazy"><p><b>${right}</b> of 100 right</p><p><b>0</b> of ${rare} beacons</p></div><p>That’s why your score counts both groups. Being right about static isn’t enough.</p><div class="q-foot">${main('lazy', 'Build a better one')}</div>` :
      `${say(`Before you start: our old detector was right <b>${right} times out of 100</b>. Head office loves it. Would you keep it?`)}
      <div class="q-foot q-two">${btn('lazy', 'Keep it', 'q-main alt')}${btn('lazy', 'Test it first', 'q-main alt')}</div>`)
  }

  // ---------- training
  async function train(plan = S.plan(s), then) {
    if (ticket) return
    if (job) return toast('Another run is still finishing. Try again in a moment.')
    const ks = S.picked(plan.mask)
    if (!ks.length || S.cost(id, plan) > S.purse) return
    const pickRow = r => ks.map(k => r[k])
    const inputs = ticket = { features: ks.map(k => f(k).key), train: d.train.slice(0, plan.rows).map(r => [...pickRow(r), r[4]]), validation: d.validation.map(pickRow), map: ks.length <= 2, how: true }
    trainNote = ''
    draw(false)
    try {
      const m = await fitPlan(plan.model, inputs, id)
      if (ticket !== inputs) return
      if (!Array.isArray(m.val) || m.val.length !== 100) throw Error('The model did not return 100 answers.')
      ticket = null
      if (m.grid) { grid = m.grid; grid.sig = S.sig(plan) } else { grid = []; grid.sig = S.sig(plan); grid.none = true }
      const run = { ...S.plan(plan), ...S.score(d.validation, m.val), cost: S.cost(id, plan), ...(m.how ? { how: m.how } : {}) }
      const old = s.runs.findIndex(r => S.sig(r) === S.sig(run))
      if (old >= 0) { run.test = s.runs[old].test; s.runs.splice(old, 1) }
      s.runs.unshift(run)
      then ? then(run) : (hud(), modelReady())
    } catch (e) {
      if (ticket !== inputs) return
      ticket = null
      trainNote = `Training stopped. Your gear and notes are safe. <b>Try again.</b>`
      if (e.name !== 'AbortError') $('#qLive').textContent = e.message
      if (s.stage === 'refit') { toast('Training stopped. Your plan is unchanged.'); refitMove = null }
      draw(false)
    }
  }
  function modelReady() {
    drawFit()
    $('#qField').dataset.reveal = ''
    setTimeout(() => $('#qField')?.removeAttribute('data-reveal'), 900)
    modelPanel()
    $('#qPanel .q-main')?.focus({ preventScroll: true })
    // The run is not logged until it goes out. Keep it in memory only.
    hold = null
  }
  function stop() {
    if (!ticket) return
    const t = ticket
    ticket = null
    cancelPractice(t)
    trainNote = 'Cancelled. Nothing was lost.'
    if (!root.hidden && field) draw(false)
  }

  // ---------- 6 send
  const kindOf = (truth, call) => call ? (truth ? 'hit' : 'waste') : (truth ? 'miss' : 'clear')
  function launch() {
    const run = currentRun()
    if (!run) return train(undefined, () => { hud(); launch() })
    const lastSent = s.trip ? lastRun() : null
    before = s.last && s.last !== S.sig(run) ? lastRun() : before
    s.prev = before ? S.sig(before) : null
    s.last = S.sig(run); s.fresh = 0; s.freshRows = false
    if (S.sig(run) !== S.sig(lastSent || {})) s.trip++   // sending the same plan again isn't a new try
    if (S.passes(id, run) && !s.landed) { s.landed = s.trip; s.sharp = Math.min(s.sharp || 99, s.trip) }
    prove(run)
    outcome = null; filter = null; spotted = -1
    s.stage = 'send'; save()
    root.dataset.stage = 'send'
    hud(); send(true)
  }
  function send(animate) {
    const run = lastRun(), at = spots('validation')
    if (!run) return go('model')
    const old = before && S.sig(before) !== S.sig(run) ? before : null
    const list = asSites(d.validation, at, (r, i) => ({ state: kindOf(r[4], run.val[i]) }))
    const paint = state => field.show({ kind: 'map', tray: w.tray, sites: list.map((x, i) => ({ ...x, state: state(x, i) })), key: 'send' })
    $('#qField').setAttribute('aria-label', `100 new ${w.sites}. Use the arrow keys to visit each one.`)
    $('#qOver').innerHTML = ''
    if (!animate || quiet) { paint(x => x.state); field.ride.innerHTML = ''; outcome = run; marksDiff(run, old); return sendPanel(true) }
    // Phase one: the model's calls. Phase two: the truth, left to right.
    const token = ++playing
    paint(() => 'unknown')
    sendPanel(false, { phase: 0, hit: 0, clear: 0, waste: 0, miss: 0 })
    field.ride.innerHTML = A.vehicle(id)
    const xs = field.spots.map(p => p[0]), [W, H] = field.size, T0 = performance.now(), sweep = 1500, reveal = 2300
    const tally = { hit: 0, clear: 0, waste: 0, miss: 0 }, stateOf = list.map(() => 0)
    const tick = now => {
      if (token !== playing || !field) return
      const t = now - T0
      const x1 = Math.min(1, t / sweep) * W, x2 = Math.max(0, Math.min(1, (t - sweep - 250) / reveal)) * W
      const lead = t < sweep + 250 ? x1 : x2
      field.ride.style.transform = `translate(${lead}px,${H * (.5 + .16 * Math.sin(lead / 70))}px) rotate(${10 * Math.cos(lead / 70)}deg)`
      let changed = false
      list.forEach((x, i) => {
        if (stateOf[i] === 0 && xs[i] <= x1) { stateOf[i] = 1; field.nodes[i].dataset.state = run.val[i] ? 'call1' : 'call0' }
        if (stateOf[i] === 1 && t > sweep + 250 && xs[i] <= x2) { stateOf[i] = 2; field.nodes[i].dataset.state = x.state; tally[x.state]++; changed = true }
      })
      if (changed) for (const k in tally) { const n = $(`[data-tally="${k}"]`); if (n) n.textContent = tally[k] }
      if (t > sweep && !$('.q-panel [data-phase="2"]')) $('.q-panel [data-phase]')?.setAttribute('data-phase', '2')
      if (t < sweep + reveal + 420) requestAnimationFrame(tick)
      else finish()
    }
    const finish = () => { if (token !== playing) return; playing++; field.ride.innerHTML = ''; paint(x => x.state); outcome = run; marksDiff(run, old); sendPanel(true); S.passes(id, run) ? (tone(520, .1), tone(660, .1, .1), tone(880, .2, .2)) : tone(260, .2) }
    skipSend = finish
    requestAnimationFrame(tick)
  }
  let skipSend = () => {}
  function marksDiff(run, old) {
    if (!old) return
    field.nodes.forEach((n, i) => {
      const t = d.validation[i][4], was = old.val[i] === t, is = run.val[i] === t
      if (was !== is) n.dataset.diff = is ? 'fixed' : 'new'
      else delete n.dataset.diff
    })
  }
  const counts = run => ({ hit: run.correct[1], miss: run.totals[1] - run.correct[1], clear: run.correct[0], waste: run.totals[0] - run.correct[0] })
  function scale(run) {
    const a = 100 * run.correct[1] / run.totals[1], b = 100 * run.correct[0] / run.totals[0], v = run.score / 100, ok = S.passes(id, run)
    const X = n => Math.max(0, (n - 50) * 2)   // 50 is what guessing earns, so the bar starts there
    return `<div class="q-scale" data-ok="${ok}" role="img" aria-label="Score ${num(run.score)}. ${names()[1]} ${Math.floor(a)} percent right, ${names()[0]} ${Math.floor(b)} percent right. Goal ${d.goal}.">
      <div class="q-scaleline" style="--g:${X(d.goal)}%"><i class="flag" style="left:${X(d.goal)}%"><span>goal ${d.goal}</span></i><i class="qm-key k1" style="left:${X(a)}%"><b></b></i><i class="qm-key k0" style="left:${X(b)}%"><b></b></i><i class="mid" style="left:${X(v)}%"></i><small>50</small><small>100</small></div>
      <p>${dot(1)}<b>${Math.floor(a)}%</b> and ${dot(0)}<b>${Math.floor(b)}%</b> right. Score is halfway.</p></div>`
  }
  const tallies = (c, live) => `<div class="q-tally" ${live ? 'data-phase="1"' : ''}>${['hit', 'clear', 'waste', 'miss'].map(k => `<button type="button" data-q="filter" data-kind="${k}" aria-pressed="${filter === k}" ${live ? 'disabled' : ''}><i class="qm-key big ${k === 'hit' || k === 'miss' ? 'k1' : 'k0'}" data-state="${k}"><b></b></i><b data-tally="${k}">${c[k]}</b><span>${w.out[k]}</span></button>`).join('')}</div>`
  function sendPanel(fresh, live) {
    if (live) return panel(`${say(w.going)}${tallies(live, true)}<div class="q-foot">${btn('skip', 'Skip to the result', 'q-quiet')}</div>`)
    const run = lastRun(), c = counts(run), ok = S.passes(id, run), win = S.best(id, s.runs), r = d.validation[spotted]
    const old = before && S.sig(before) !== S.sig(run) ? before : null
    const next = order[order.indexOf(id) + 1]
    const mark = run.cost <= d.stretch && ok && holds(run)
const odds = chance(run), honor = (on, art, name, how) => `<span ${on ? 'data-on' : ''}>${icon(art)}<b>${name}</b><small>${how}</small><i class="sr">${on ? 'earned' : 'not yet'}</i></span>`
    const honors = ok ? `<div class="q-honors">${honor(mark, 'coins', 'Lean', d.stretch + ' credits')}${honor(s.sharp && s.sharp <= 3, 'target', 'Sharp', 'in 3 runs')}${honor(run.test && holds(run) && odds >= steady, 'flag', 'Steady', run.test ? `${odds} of ${Odds.drawn}` : 'untested')}</div>` : ''
    if (r) return panel(`<article class="q-card"><div class="q-core">${LREvidence.art(id === 'hive' ? 'forest' : id, r[4])}<div><small>New ${w.site} ${spotted + 1}</small><h2>${dot(r[4])}${w.truth[r[4]]}</h2><p>The model said <b>${run.val[spotted] ? w.mark.toLowerCase() : w.skip.toLowerCase()}</b>. ${run.val[spotted] === r[4] ? 'Good call.' : 'Wrong call.'}</p></div></div>
      <ul class="q-reads">${S.picked(run.mask).map(k => `<li>${A.instrument(f(k).key)}<span>${f(k).name}</span>${gauge(k, r[k])}</li>`).join('')}</ul></article>
      ${run.val[spotted] !== r[4] ? `<p>${why(r, run)}</p>` : ''}<div class="q-step">${btn('step', icon('arrow'), '', `data-step="-1" aria-label="Previous"`)}<span>${filter ? w.out[filter] : 'All 100'}</span>${btn('step', icon('arrow'), '', 'data-step="1" aria-label="Next"')}</div><div class="q-foot">${btn('unpick', 'Back to the result', 'q-main alt')}</div>`)
    const tip = advise(run)
    const moved = S.sig(s) !== S.sig(run)
    panel(`${moved ? `<p class="q-stale">This result is for ${planWords(run)}. You’ve changed the plan since.</p>` : ''}<div class="q-verdict" data-ok="${ok}" data-focus tabindex="-1"><small>${ok ? (!run.test ? 'Passed on 100 new ' + w.sites : !holds(run) ? 'Passed, then slipped' : odds < steady ? 'Passed, but not steady' : mark ? 'Lean and steady' : 'Mission complete') : 'Not there yet'}</small><h2>${ok ? (holds(run) ? w.win : 'It didn’t hold up on new ' + w.sites + '.') : w.lose}</h2>
      <p class="q-big"><b>${num(run.score)}</b><span>score</span>${coins(run.cost)}<span>spent, run ${s.trip}</span></p>${ok ? `<p class="q-saved">${w.spare(S.purse - run.cost, c.waste)}</p>` : ''}${honors}</div>
      ${valleys(run)}
      ${guess ? `<p class="q-guess" data-right="${guess.right}">${guess.text}</p>` : ''}
      ${old ? `<p class="q-diff">${diff(run, old)}</p>` : ''}
      ${tallies(c)}
      ${newFind()}
      <div class="q-tip">${say(tip.text)}</div>
      ${scale(run)}
      ${w.lazy ? `<p class="q-fine">Plain count: ${run.correct[0] + run.correct[1]} of 100 right.</p>` : ''}
      <div class="q-foot">${footer(run, ok, mark, tip, next)}</div>`)
    if (fresh) $('#qLive').textContent = `Score ${num(run.score)}, ${ok ? 'goal reached' : 'below the goal of ' + d.goal}. ${['hit', 'clear', 'waste', 'miss'].map(k => w.out[k] + ' ' + c[k]).join(', ')}.`
    if (fresh && document.activeElement === document.body) $('.q-panel [data-focus]')?.focus({ preventScroll: true })
    guess = null
  }
  function footer(run, ok, mark, tip, next) {
    const onward = id === 'hive' ? ['exam', 'Defend your plan'] : ['next', next ? 'Next: ' + places[next] : 'Final challenge']
    if (!ok) return (tip.act ? main(tip.act, tip.label) : main('go', tip.label, `data-stage="${tip.stage}" ${tip.item ? `data-item="${tip.item}"` : ''}`)) + (S.best(id, s.runs) && !tip.act ? btn('best', 'Go back to my best plan', 'q-quiet') : '') + (id === 'hive' ? btn('exam', 'Defend this plan anyway', 'q-quiet') : '')
    const shaky = chance(run) < steady, test = !run.test && (mark || shaky)
    const first = test ? main('valleys', 'Stress-test it') : run.test && (shaky || !holds(run)) ? main('go', 'Find a safer plan', 'data-stage="refit"') : !mark ? main('go', 'Do it for less', 'data-stage="refit"') : main(...onward)
    const again = run.test && holds(run) && id !== 'hive' ? btn('season', 'New season', 'q-quiet') : ''
    const links = [!run.test && !test ? btn('valleys', 'Stress-test', 'q-quiet') : '', mark && !(run.test && shaky) || test ? btn('go', 'Improve', 'q-quiet', 'data-stage="refit"') : '', mark && run.test && holds(run) && !shaky ? '' : btn(onward[0], onward[1], 'q-quiet'), id === 'hive' ? '' : btn('report', 'Report', 'q-quiet'), again]
    return first + `<div class="q-row wrap">${links.join('')}</div>`
  }
  function diff(run, old) {
    const fixed = run.val.filter((v, i) => v === d.validation[i][4] && old.val[i] !== v).length
    const broke = run.val.filter((v, i) => v !== d.validation[i][4] && old.val[i] === d.validation[i][4]).length
    const price = run.cost - old.cost, money = price ? `${Math.abs(price)} ${Math.abs(price) === 1 ? 'credit' : 'credits'} ${price < 0 ? 'cheaper' : 'more'}` : 'the same price'
    return fixed + broke === 0 ? `<b>The same 100 calls</b>, for ${money}.` : `On the same 100 ${w.sites}: <b>${fixed} fixed</b>, <b>${plural(broke, 'new mistake')}</b>, ${money}.`
  }
  // A plain reason for one call, read from the rule that made it.
  function why(r, run) {
    const ks = S.picked(run.mask), row = v => ks.map(k => v[k]), notes = d.train.slice(0, run.rows).map(v => [...row(v), v[4]]), called = run.val[d.validation.indexOf(r)]
    const told = LRWhy.explain(run.how, run.model, notes, row(r), called, { site: w.site, sites: w.sites, names: names().map(n => n.toLowerCase()), features: ks.map(k => f(k).name.toLowerCase()), show, words })
    if (told) return told
    // An older save has no rule in it. Say only what the notes show.
    const alike = notes.map(v => [ks.reduce((sum, _, i) => sum + (v[i] - r[ks[i]]) ** 2, 0), v.at(-1)]).sort((a, b) => a[0] - b[0]).slice(0, 5).filter(v => v[1] !== r[4]).length
    return `Of the five known ${w.sites} with the closest readings, ${words(alike)} ${alike === 1 ? 'was' : 'were'} ${names()[1 - r[4]].toLowerCase()}.`
  }
  // Counted in advance on 200 surveys from the same generator. See balance/choose_draws.py.
  const chance = run => Odds.pass[id]?.[S.sig(run)] ?? 0
  const steady = 150
  const holds = run => !run.test || run.test.score >= d.goal * 100
  // Did the rule get nearly all of its own notes right? Then the picture looked fine.
  const neat = run => { const ks = S.picked(run.mask), notes = d.train.slice(0, run.rows).map(v => [...ks.map(k => v[k]), v[4]]), rule = LRWhy.rule(run.how, run.model, notes); return !!rule && notes.filter(v => rule.call(v) !== v.at(-1)).length <= run.rows * .1 }
  // Coaching follows the result. A failing plan is never told to buy less first.
  function advise(run) {
    const n = S.picked(run.mask).length, c = counts(run), ok = S.passes(id, run)
    if (ok && !holds(run)) return { text: `It passed on the first 100, then slipped to <b>${num(run.test.score)}</b> on 200 more. A pass with no margin can be luck. Would you pay for a safer plan?` }
    if (ok && !run.test && chance(run) < steady) return { text: `It passed on these 100. That can be luck. Let’s see how it does on new surveys before we call it safe.` }
    if (ok && run.test && chance(run) < steady) return { text: `On fresh surveys it reaches ${d.goal} only ${chance(run)} times in ${Odds.drawn}. <b>Steady</b> means ${steady}. What would you change to be safer?` }
    if (ok && run.cost > d.stretch) return { text: `That works. But is every sensor on board earning its rent? <b>Lean</b> means passing for ${d.stretch} credits.` }
    if (ok && !run.test) return { text: `${run.cost} credits, and nothing cheaper passes here. But ${s.runs.length > 1 ? `we tried ${s.runs.length} plans on` : 'we checked it on just'} these 100 ${w.sites}. A stress test tries it somewhere new.` }
    if (ok) return { text: `Lean and Steady. ${s.sharp <= 3 ? 'And you got there by reading the evidence, not by guessing.' : 'You can defend every credit of that.'}` }
    const was = before && before !== run && before.rows === run.rows && before.model === run.model && (before.mask & run.mask) === run.mask && before.score - run.score >= 500 ? S.picked(before.mask ^ run.mask) : []
    if (was.length === 1) return { text: `${f(was[0]).name} was doing real work. Now you know what it’s worth.`, act: 'putback', label: 'Go back to the better plan' }
    const silent = c.hit === 0 ? 1 : c.clear === 0 ? 0 : -1, seen = d.train.slice(0, run.rows).filter(r => r[4] === 1).length
    // Which change would help? Asked of the same 200 surveys the stress test uses,
    // so the advice names the real cause without naming the answer.
    const at = p => Odds.pass[id]?.[S.sig(p)] ?? 0, more = [48, 144].find(r => r > run.rows && r !== d.short)
    const notes = more ? at({ ...run, rows: more }) - at(run) : 0, rule = Math.max(...rules.map((_, m) => at({ ...run, model: m }))) - at(run), low = names()[silent < 0 ? 1 : silent].toLowerCase()
    if (n === 1 && S.best(id, s.runs)) return { text: `One reading isn’t enough here. You already have a plan that passes.`, act: 'best', label: 'Go back to my best plan' }
    if (n === 1) return { text: `One reading isn’t enough on new ${w.sites}. What else might matter?`, stage: 'shop', label: 'Find a second clue' }
    if (rule >= 25 && rule > notes) return { text: (silent >= 0 ? `It called everything ${names()[1 - silent].toLowerCase()}. ` : '') + (run.model === 0 ? (neat(run) ? `One line split your ${run.rows} ${w.sites}, but it got ${c.miss + c.waste} new ones wrong. Maybe the pattern isn’t straight after all.` : 'Look at the pattern again. Could one straight line ever split it?') : 'Look at where it went wrong. Could a different rule follow this pattern better?'), stage: 'model', label: 'Try another model' }
    if (notes >= 25) return { text: run.rows === 12 ? (silent >= 0 ? `It called everything ${names()[1 - silent].toLowerCase()}. It has only seen ${words(silent ? seen : 12 - seen)} ${low} ${w.sites}. That’s not much to learn from.` : `Twelve ${w.sites} can fool you. We tried this plan with ${Odds.drawn} other sets of twelve. It reached ${d.goal} ${at(run) ? `only ${at(run)} times` : 'not once'}. More notes would steady it.`) : `The pattern looks right, but the edge is blurry. More notes would sharpen it.`, stage: 'shop', item: 'notes', label: 'Get more notes' }
    const same = w.twin.slice(0, 2).map(key => d.features.findIndex(x => x.key === key))
    if (same.every(k => run.mask >> k & 1)) return { text: `${f(same[0]).name} and ${f(same[1]).name.toLowerCase()} both measure ${w.twin[2]}. The second tells you little that’s new. What else might matter?`, stage: 'refit', label: 'Change one thing' }
    if (run.score < 8500) return { text: `Line these readings up again. Does each one help tell ${names()[1].toLowerCase()} from ${names()[0].toLowerCase()}?`, stage: 'compare', label: 'Check the readings' }
    return { text: `${c.miss > c.waste ? w.cost.miss : w.cost.waste} Tap a few mistakes. What do they share?`, stage: 'refit', label: 'Change one thing' }
  }
  // 200 further sites, shown as four groups so the wobble is visible.
  function valleys(run) {
    if (!run.test) return ''
    const four = [0, 1, 2, 3].map(q => S.score(d.test.slice(q * 50, q * 50 + 50), run.test.val.slice(q * 50, q * 50 + 50)).score), up = four.filter(n => n >= d.goal * 100).length
    const n = chance(run), tested = s.runs.filter(r => r.test).length
    return `<div class="q-valleys"><b>200 more ${w.sites}: score ${num(run.test.score)}</b><div>${four.map(v => `<span data-ok="${v >= d.goal * 100}" style="--h:${v / 100}%"><i></i>${num(v)}</span>`).join('')}</div><p>${up === 4 ? `All four groups of 50 reach ${d.goal}.` : `${caps(words(up))} of four groups of 50 ${up === 1 ? 'reaches' : 'reach'} ${d.goal}. Scores wobble.`}</p>
      <b>${Odds.drawn} whole new surveys: passed ${n}</b><div class="q-odds" role="img" aria-label="${n} of ${Odds.drawn}"><i style="width:${100 * n / Odds.drawn}%"></i><i class="bar" style="left:${100 * steady / Odds.drawn}%"></i></div><p>We trained this plan from scratch on ${Odds.drawn} simulated surveys. Steady means ${steady} or more.</p>${tested > 1 ? `<p class="q-fine">You’ve now checked ${tested} plans on those 200 ${w.sites}, so they’re no longer a surprise. Trust the fresh surveys more.</p>` : ''}</div>`
  }
  async function testAll() {
    const run = lastRun()
    if (!run || run.test || ticket || job) return
    const ks = S.picked(run.mask), pickRow = r => ks.map(k => r[k])
    const inputs = ticket = { features: ks.map(k => f(k).key), train: d.train.slice(0, run.rows).map(r => [...pickRow(r), r[4]]), validation: d.test.map(pickRow) }
    hud(); toast(`Visiting 200 more ${w.sites}…`)
    try {
      const m = await fitPlan(run.model, inputs, id)
      if (ticket !== inputs) return
      ticket = null
      run.test = S.score(d.test, m.val)
      $('#qToast').hidden = true
      save(); hud(); sendPanel()
      $('#qPanel').scrollTop = 0
      $('.q-panel [data-focus]')?.focus({ preventScroll: true })
      $('#qLive').textContent = `Score ${num(run.test.score)} on 200 more ${w.sites}. Passed on ${chance(run)} of ${Odds.drawn} fresh surveys.`
    } catch { if (ticket === inputs) { ticket = null; hud(); toast('That check stopped. Your result is safe.') } }
  }

  // ---------- finds: only what the player's own runs prove
  function prove(run) {
    s.shown = null
    const add = (k, t) => { if (!s.finds[k]) { s.finds[k] = t; if (!s.shown || w.finds.indexOf(k) >= 0 && w.finds.indexOf(k) < w.finds.indexOf(s.shown)) s.shown = k } }
    const n = v => num(v.score)
    const tw = w.twin.slice(0, 2).map(key => d.features.findIndex(x => x.key === key))
    for (const o of s.runs) {
      if (o === run) continue
      const same = [o.mask === run.mask, o.rows === run.rows, o.model === run.model]
      if (same[1] && same[2] && !same[0]) {
        const [a, b] = S.picked(o.mask).length < S.picked(run.mask).length ? [o, run] : [run, o], gap = b.mask ^ a.mask
        if ((a.mask & b.mask) === a.mask && S.picked(gap).length === 1) {
          const x = f(S.picked(gap)[0]).name.toLowerCase(), same100 = a.val.every((v, i) => v === b.val[i])
          if (a.score >= b.score) add('dud', same100 ? `Without ${x}, the model made the same 100 calls and saved ${plural(f(S.picked(gap)[0]).price, 'credit')}.` : `Without ${x}, the score went from ${n(b)} to ${n(a)}, and you saved ${plural(f(S.picked(gap)[0]).price, 'credit')}.`)
          if (b.score < a.score) add('more', `Adding ${x} cost more, and the score fell from ${n(a)} to ${n(b)}.`)
          if (S.picked(a.mask).length === 1 && b.score - a.score >= 1000) add('pair', `${f(S.picked(a.mask)[0]).name} alone scored ${n(a)}. Adding ${x} took it to ${n(b)}.`)
        }
        const [rich, cheap] = tw.map(k => [o, run].find(v => v.mask >> k & 1 && !(v.mask >> tw.find(q => q !== k) & 1)))
        if (rich && cheap && rich !== cheap && (rich.mask ^ cheap.mask) === (1 << tw[0] | 1 << tw[1])) {
          const saved = rich.cost - cheap.cost, R = f(tw[0]).name.toLowerCase(), C = f(tw[1]).name.toLowerCase()
          if (S.passes(id, cheap)) add('twin', `Swapping the ${R} for the ${C} saved ${saved} credits and still scored ${n(cheap)}.`)
          else if (S.passes(id, rich)) add('worth', `With the ${C} it scored ${n(cheap)}. With the ${R} it scored ${n(rich)}. Here the extra ${saved} credits bought something.`)
        }
      }
      if (same[0] && same[1] && !same[2] && Math.abs(o.score - run.score) >= 500) {
        const [a, b] = o.score < run.score ? [o, run] : [run, o]
        add('shape', `Same readings, same notes. “${rules[a.model].title}” scored ${n(a)}. “${rules[b.model].title}” scored ${n(b)}.`)
      }
      if (same[0] && same[2] && !same[1]) {
        const [a, b] = o.rows < run.rows ? [o, run] : [run, o]
        if (b.score - a.score >= 1000 || (S.passes(id, b) && !S.passes(id, a))) add('rows', `With ${a.rows} ${w.sites} it scored ${n(a)}. With ${b.rows} it scored ${n(b)}.`)
        if (b.score < a.score) add('more', `Going from ${a.rows} to ${b.rows} ${w.sites} cost more, and the score fell from ${n(a)} to ${n(b)}.`)
      }
    }
    const right = run.correct[0] + run.correct[1]
    if (run.totals[1] < 30 && right >= 70 && run.correct[1] < run.totals[1] / 2) add('fooled', `It was right ${right} times out of 100 and caught ${run.correct[1]} of ${run.totals[1]} ${id === 'lunar' ? 'beacons' : names()[1].toLowerCase()}.`)
  }
  function newFind() {
    if (!s.shown || !s.finds[s.shown]) return ''
    const k = s.shown
    return `<div class="q-find"><small>${icon('bulb')} You found something out</small><b>${findText[k][0]}</b><p>${s.finds[k]}</p></div>`
  }

  // ---------- 7 improve
  let refitMove = null
  function refit() {
    const run = lastRun()
    if (!run) return go('model')
    field.show({ kind: 'map', sites: [], key: 'none' })
    $('#qOver').innerHTML = chart(run)
    refitPanel(run)
  }
  function chart(run) {
    const win = S.best(id, s.runs), lo = Math.min(40, ...s.runs.map(r => Math.floor(r.score / 1000) * 10)), X = c => 9 + (c - 2) * 8.6, Y = v => 88 - (v / 100 - lo) / (100 - lo) * 76
    const harm = r => w.weigh ? (r.totals[1] - r.correct[1]) * s.weigh + r.totals[0] - r.correct[0] : 0
    const list = w.weigh ? [...s.runs].sort((a, b) => harm(a) - harm(b)) : s.runs
    return `<div class="q-log"><div class="q-chart"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect x="5" y="${Y(10000)}" width="92" height="${Y(d.goal * 100) - Y(10000)}" class="zone"/><path d="M5 ${Y(d.goal * 100)}H97" class="goal"/></svg>
      <span class="q-axisy">goal ${d.goal}</span>${[2, 4, 6, 8, 10, 12].map(c => `<span class="q-axisx" style="left:${X(c)}%">${c}</span>`).join('')}<span class="q-axist">credits spent</span>
      ${s.runs.map((r, i) => `<button type="button" class="q-pin" data-q="recall" data-n="${i}" data-ok="${S.passes(id, r)}" ${r === run ? 'aria-current="true"' : ''} ${r === win ? 'data-win' : ''} style="left:${X(r.cost)}%;top:${Y(r.score)}%" aria-label="${planWords(r)}. ${r.cost} credits, score ${num(r.score)}"></button>`).join('')}</div>
      <ol class="q-runs" tabindex="0" aria-label="Your runs">${list.map(r => `<li ${r === run ? 'data-on' : ''}><button type="button" data-q="recall" data-n="${s.runs.indexOf(r)}">${S.picked(r.mask).map(k => A.instrument(f(k).key)).join('')}<span>${planWords(r)}</span>${w.weigh ? `<em title="Harm from mistakes">harm ${harm(r)}</em>` : ''}${coins(r.cost)}<b data-ok="${S.passes(id, r)}">${num(r.score)}</b></button></li>`).join('')}</ol>
      ${w.weigh ? `<label class="q-weigh"><span>One ${w.weigh[0]} hurts as much as <b>${s.weigh}</b> ${w.weigh[1]}${s.weigh === 1 ? '' : 's'}.</span><input type="range" min="1" max="20" value="${s.weigh}" data-weigh aria-label="How many ${w.weigh[1]}s equal one ${w.weigh[0]}"></label>` : ''}</div>`
  }
  const planWords = r => S.picked(r.mask).map(k => f(k).name).join(' + ') + `, ${r.rows} ${w.sites}, ${rules[r.model].title.toLowerCase()}`
  // Every offer changes exactly one thing from the last run.
  function moves(run) {
    const out = [], on = S.picked(run.mask), ok = S.passes(id, run)
    const tw = w.twin.slice(0, 2).map(key => d.features.findIndex(x => x.key === key))
    const has = tw.map(k => run.mask >> k & 1)
    const add = (label, plan, art, group) => { const c = S.cost(id, plan); if (c <= S.purse && S.offered(id, plan)) out.push({ label, plan, art, group, diff: c - run.cost, seen: s.runs.some(r => S.sig(r) === S.sig(plan)) }) }
    if (has[0] !== has[1]) { const [from, to] = has[0] ? tw : [tw[1], tw[0]]; add(`Swap <i>${f(from).name}</i> for <i>${f(to).name}</i>`, { ...S.plan(run), mask: run.mask ^ (1 << from) ^ (1 << to) }, A.instrument(f(to).key), 'swap') }
    if (on.length > 1) on.forEach(k => add(`Return <i>${f(k).name}</i>`, { ...S.plan(run), mask: run.mask ^ (1 << k) }, A.instrument(f(k).key), 'less'))
    const packs = [12, 48, 144].filter(n => n !== d.short), fewer = packs.filter(n => n < run.rows).at(-1), extra = packs.find(n => n > run.rows)
    if (fewer) add(`Go back to ${fewer} ${w.sites}`, { ...S.plan(run), rows: fewer }, A.notebook(fewer), 'less')
    if (extra) add(`Learn from ${extra} ${w.sites}`, { ...S.plan(run), rows: extra }, A.notebook(extra), 'more')
    const rank = ok ? ['less', 'swap', 'more'] : ['more', 'swap', 'less']
    return out.sort((a, b) => rank.indexOf(a.group) - rank.indexOf(b.group))
  }
  let offers = []
  function refitPanel(run) {
    const ok = S.passes(id, run)
    offers = moves(run)
    if (refitMove) return panel(`<div data-focus tabindex="-1"><h2>${refitMove.label}</h2><p>${refitMove.diff ? `${plural(Math.abs(refitMove.diff), 'credit')} ${refitMove.diff < 0 ? 'back' : 'more'}.` : 'Same price.'} Everything else stays the same.</p></div>
      ${ticket ? say('Learning, then heading out…') : `<p class="q-ask">What will happen to the score?</p><div class="q-calls">${[['up', 'Better'], ['same', 'No change'], ['down', 'Worse']].map(([k, t]) => btn('bet', t, 'q-main alt', `data-bet="${k}"`)).join('')}</div>`}
      <div class="q-foot">${ticket ? btn('stop', 'Cancel', 'q-quiet') : btn('nobet', 'Pick something else', 'q-quiet')}</div>`)
    panel(`<div data-focus tabindex="-1"><h2>${ok ? 'Can you do it for less?' : 'Change one thing'}</h2><p>${ok ? `This plan costs ${run.cost}. ` : `This plan scored ${num(run.score)}. `}Change one thing, so you know what made the difference.</p></div>
      <div class="q-moves">${offers.map((m, i) => btn('move', `${m.art}<span>${m.label}${m.seen ? '<small>tried</small>' : ''}</span><b data-dir="${Math.sign(m.diff)}" aria-hidden="true">${m.diff > 0 ? '−' + m.diff : '+' + -m.diff}</b><span class="sr">${m.diff < 0 ? 'Get back' : 'Pay'} ${plural(Math.abs(m.diff), 'credit')}</span>`, '', `data-n="${i}"`)).join('')}
      ${btn('go', `${A.rule((run.model + 2) % 5)}<span>Try a different model</span><b>0</b>`, '', 'data-stage="model"')}
      ${btn('go', `${A.coin()}<span>Rent another sensor</span>${icon('arrow')}`, '', 'data-stage="shop"')}</div>
      <div class="q-foot">${btn('go', 'Back to the result', 'q-quiet', 'data-stage="send"')}</div>`)
  }
  function bet(call) {
    const m = refitMove, run = lastRun()
    if (!m || !run) return
    const old = run
    const finishMove = r => {
      Object.assign(s, S.plan(r)); s.known |= r.mask; s.axes = S.picked(r.mask).slice(0, 2); s.line = null; s.cuts = r.rows === old.rows ? s.cuts : {}
      const real = r.score > old.score ? 'up' : r.score < old.score ? 'down' : 'same', name = { up: 'went up', same: 'did not change', down: 'went down' }[real]
      guess = { right: call === real, text: `${call === real ? 'You called it.' : 'Surprise.'} The score ${name}${real === 'same' ? '' : `, ${num(old.score)} to ${num(r.score)}`}.` }
      before = old; refitMove = null
      launch()
    }
    train(m.plan, finishMove)
  }
  function recall(n) {
    const run = s.runs[n]
    if (!run) return
    Object.assign(s, S.plan(run)); s.last = S.sig(run); s.fresh = 0; s.freshRows = false; s.axes = S.picked(run.mask).slice(0, 2); s.line = null; before = null; s.prev = s.shown = null; grid = null
    save(); go('send')
  }

  // ---------- notebook, report, menu
  function sheet(titleText, body, cls = '') {
    const n = $('#qSheet')
    n.className = cls
    n.innerHTML = `<div class="q-sheethead"><h2 id="qSheetTitle">${titleText}</h2>${btn('shut', icon('close'), 'q-tool', 'aria-label="Close"')}</div><div class="q-sheetbody">${body}</div>`
    if (!n.open) n.showModal()
  }
  const often = k => { const o = Odds.lessons[id]?.[k]; return o ? `<p class="q-often">On ${Odds.drawn} fresh surveys, ${o[0]} ${o[1]} times.</p>` : '' }
  function notebook() {
    const extra = Object.keys(s.finds).filter(k => !w.finds.includes(k))
    sheet('Notebook', `<p class="q-lead">${w.question}</p><ul class="q-finds">${[...w.finds, ...extra].map(k => `<li ${s.finds[k] ? 'data-on' : ''}>${icon(s.finds[k] ? 'bulb' : 'help')}<div><b>${s.finds[k] ? findText[k][0] : findText[k][1]}</b>${s.finds[k] ? `<p>${s.finds[k]}</p>${often(k)}` : ''}</div></li>`).join('')}</ul>
      ${w.finds.length ? `<p class="q-fine">A find is written here when your own runs prove it.</p>` : ''}${w.clues.length ? `<div class="q-clues"><small>What the crew noticed</small>${w.clues.slice(0, s.trip ? 3 : 2).map(c => `<p>${c}</p>`).join('')}</div>` : ''}`)
  }
  let code = ''
  // Every reason offered here is one the player's own runs support. Nothing is
  // chosen for them, and a sentence left open stays out of the report.
  function reasons(run) {
    const on = S.picked(run.mask), off = [0, 1, 2, 3].filter(k => !on.includes(k)), c = counts(run), low = k => f(k).name.toLowerCase()
    const list = asSites(d.train.slice(0, run.rows), spots('train')), muddle = k => F.bestCut(list, k) / run.rows
    const like = o => o !== run && o.rows === run.rows && o.model === run.model
    const keep = [], add = s.runs.filter(o => like(o) && (o.mask & run.mask) === o.mask && S.picked(o.mask ^ run.mask).length === 1 && o.score < run.score)[0]
    if (on.length > 1 && S.passes(id, run)) keep.push('together their readings split the groups')
    if (on.length > 1 && on.some(k => s.cuts[k] != null && muddle(k) > .15)) keep.push('one reading alone left too many mixed up')
    if (add) keep.push(`adding ${low(S.picked(add.mask ^ run.mask)[0])} took the score from ${num(add.score)} to ${num(run.score)}`)
    if (s.runs.length > 1 && S.best(id, s.runs) === run) keep.push('it was the cheapest plan I tried that reached the goal')
    keep.push('it was my best idea so far')
    const twins = w.twin.slice(0, 2).map(key => d.features.findIndex(x => x.key === key))
    const left = off.sort((a, b) => (s.known >> b & 1) - (s.known >> a & 1)).map(k => {
      const why = [], other = twins.includes(k) && twins.find(t => t !== k && on.includes(t)), more = s.runs.find(o => like(o) && o.mask === (run.mask | 1 << k))
      if (s.known >> k & 1 && muddle(k) > .28) why.push('the groups looked mixed all along it')
      if (more && more.score <= run.score) why.push(more.score === run.score ? 'the score stayed the same without it' : `the score was lower with it, ${num(more.score)}`)
      if (other !== false && other != null) why.push(`it measures ${w.twin[2]}, like my ${low(other)}`)
      if (k === d.gone) return [k, ['it was in repair this season']]
      if (run.cost + f(k).price > S.purse) why.push('I couldn’t afford it with the rest')
      else if (S.passes(id, run)) why.push(`it costs ${f(k).price}, and my plan reached the goal without it`)
      if (!(s.known >> k & 1)) why.push('I never opened it, so I can’t say what it shows')
      if (!why.length) why.push('I haven’t tried it with these sensors yet')
      return [k, why]
    })
    const fits = ['the groups sit on two sides', 'one group stays near its usual values', 'places with similar readings turned out alike', 'the pattern has a corner or a safe zone', 'the border needs to bend']
    const beat = s.runs.filter(o => o.mask === run.mask && o.rows === run.rows && o.model !== run.model && o.score < run.score).sort((a, b) => b.score - a.score)[0]
    const rule = [fits[run.model], ...(beat ? [`it beat “${rules[beat.model].title.toLowerCase()}”, ${num(run.score)} to ${num(beat.score)}`] : []), 'I wanted to try it. I haven’t compared it yet']
    const worry = [['miss', c.miss], ['waste', c.waste]].filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${w.out[k].toLowerCase()}`)
    const risk = [...(run.test && chance(run) < steady ? [`it passed only ${chance(run)} of ${Odds.drawn} fresh surveys`] : []), ...(s.runs.length > 1 ? [`I tried ${s.runs.length} plans on the same 100 ${w.sites}, so this one may be lucky`] : []), 'new places may not look like the ones it learned from', `${w.sites} near the border are hard to call`]
    return { on, keep, left, rule, worry, risk, c }
  }
  function report() {
    const run = lastRun() || s.runs[0]
    if (!run) return
    const q = reasons(run), low = k => f(k).name.toLowerCase()
    const opts = (list, name) => `<select data-part="${name}" aria-label="${name}"><option value="">choose one</option>${list.map(t => `<option>${t}</option>`).join('')}</select>`
    const thing = names()[1].toLowerCase().replace(/^nests$/, 'nest'), where = ['low', 'high', 'in the middle', 'spread all along']
    sheet(`Report to ${w.name.split(' ')[0]}`, `<label class="q-write">Why should we trust this plan? Say it your way first. Where did the ${thing} marks sit? What did you give up?<textarea id="qNote" maxlength="1200" rows="4">${safe(s.notes[S.sig(run)] || '')}</textarea></label>
      <details class="q-help"><summary>Help me with the words</summary>
      <div class="q-sentence">${q.on.map(k => `<p>On ${low(k)}, the ${thing} marks were mostly ${opts(where, `Where the ${thing} marks sit on ${low(k)}`)}<i>.</i></p>`).join('')}
      <p>I paid for ${q.on.map(low).join(' and ')} because ${opts(q.keep, 'Why these sensors')}<i>.</i></p>
      ${q.left.map(([k, why]) => `<p>I left out ${low(k)} because ${opts(why, 'Why you left out ' + low(k))}<i>.</i></p>`).join('')}
      <p>I chose “${rules[run.model].title.toLowerCase()}” because ${opts(q.rule, 'Why this rule')}<i>.</i></p>
      <p data-fact>It got ${run.correct[1]} of ${run.totals[1]} ${names()[1].toLowerCase()} and ${run.correct[0]} of ${run.totals[0]} ${names()[0].toLowerCase()} right.</p>
      ${q.worry.length ? `<p>I’d worry most about the ${opts(q.worry, 'The mistake you would worry about')}<i>.</i></p>` : ''}
      <p>It could still go wrong because ${opts(q.risk, 'What could still go wrong')}<i>.</i></p></div>
      <p class="q-fine">Where the marks sit is for you to judge. The other reasons are ones your own runs support.</p>
      ${btn('compose', 'Add to my report', 'q-chip', 'disabled')}</details>
      <div class="q-chosen" id="qChosen">${chosen(s.chosen[S.sig(run)])}</div>
      <label class="q-code">Class code, no names <input id="qCode" maxlength="12" autocomplete="off" value="${safe(code)}"></label>
      <div class="q-foot">${btn('download', `<span>Download report</span>${icon('download')}`, 'q-main')}</div>`)
    $('#qSheet').dataset.sig = S.sig(run)
    $('.q-sentence').addEventListener('change', () => { $('[data-q=compose]').disabled = !$$('.q-sentence select').some(n => n.value) })
  }
  function compose() {
    const said = $$('.q-sentence p').filter(p => { const n = p.querySelector('select'); return n ? n.value : 'fact' in p.dataset })
    const t = said.map(p => [...p.childNodes].map(n => n.nodeName === 'SELECT' ? n.value : n.textContent).join('')).join(' ')
    // Chosen sentences stay apart from the player's own, here and in the file.
    s.chosen[$('#qSheet').dataset.sig] = t.slice(0, 1200); save()
    $('#qChosen').innerHTML = chosen(t); $('#qNote').focus()
  }
  const chosen = t => t ? `<b>Added from the list</b><p>${safe(t)}</p>` : ''
  function keepNote() { const key = $('#qSheet').dataset.sig; if (key) { s.notes[key] = $('#qNote').value; save() } }
  // The first part is for people, in the game's own words. The check data below
  // it lets the marking page recount every result and spot an edited file.
  function exportFile() {
    const run = s.runs.find(r => S.sig(r) === $('#qSheet').dataset.sig) || lastRun()
    if (!run) return
    const note = (s.notes[S.sig(run)] || '').trim() || 'No explanation recorded.', ks = S.picked(run.mask), c = counts(run)
    const said = r => S.picked(run.mask).map(k => `${f(k).name} ${show(r[k])}`).join(', ')
    const line = r => `${num(r.score)} for ${plural(r.cost, 'credit')} · ${planWords(r)}${r === run ? ' · this plan' : ''}`
    const people = ['LabelRush report · ' + title() + (S.season(id) > 1 ? ' · Season ' + S.season(id) : ''), `Goal ${d.goal} · ${S.purse} credits`, ...(code ? ['Code ' + code] : []), '',
      'MY PLAN', `${ks.map(k => `${f(k).name} ${f(k).price}`).join(' + ')} + notes on ${run.rows} ${w.sites} ${S.rowPrice[run.rows]} = ${plural(run.cost, 'credit')}`, `Rule: ${rules[run.model].title}. Engineers call it ${FieldModels[run.model].name.toLowerCase()}.`, '',
      'WHAT HAPPENED', `Score ${num(run.score)} on 100 ${w.sites} the model hadn’t learned from. ${S.passes(id, run) ? 'It reached the goal.' : 'It missed the goal.'}`,
      `${w.out.hit}: ${c.hit} of ${run.totals[1]}. ${w.out.clear}: ${c.clear} of ${run.totals[0]}.`, `${w.out.waste}: ${c.waste}. ${w.out.miss}: ${c.miss}.`,
      ...(s.runs.length > 1 ? [`I tried ${s.runs.length} plans on the same 100 ${w.sites}.`] : []),
      ...(run.test ? [`Stress test: score ${num(run.test.score)} on 200 more ${w.sites}. This plan passed ${chance(run)} of ${Odds.drawn} fresh surveys. ${chance(run) >= steady ? 'That is steady.' : `Steady means ${steady}, so it isn’t steady yet.`}`] : ['Stress test: not done.']), '',
      'IN MY OWN WORDS', note, '', ...(s.chosen[S.sig(run)] ? ['CHOSEN FROM A LIST IN THE GAME', s.chosen[S.sig(run)], ''] : []), `WHERE THE MARKS SIT · for checking the pattern, on ${run.rows} ${w.sites}`, ...ks.map(k => `${f(k).name}: ${[1, 0].map(g => { const a = d.train.slice(0, run.rows).filter(v => v[4] === g).map(v => show(v[k])).sort((a, b) => a - b), at = p => a[Math.round(p * (a.length - 1))]; return `half of ${names()[g].toLowerCase()} from ${at(.25)} to ${at(.75)}` }).join(', ')}.`), '', 'WRONG CALLS',
      ...(c.waste + c.miss ? d.validation.flatMap((v, i) => v[4] === run.val[i] ? [] : [`${caps(w.site)} ${i + 1} · ${said(v)} · It was ${names()[v[4]].toLowerCase()}. The model said ${(run.val[i] ? w.mark : w.skip).toLowerCase()}. ${why(v, run).replace(/<[^>]*>/g, '')}`]) : ['None.']), '',
      'ALL MY RUNS', ...s.runs.map(line), '', `WHAT THE MODEL LEARNED FROM · ${run.rows} ${w.sites}`, ...d.train.slice(0, run.rows).map((r, i) => `${i + 1} · ${said(r)} · ${names()[r[4]]}`), '', 'All people, places and readings are invented.', '']
    const money = n => n + ' cr', pct = n => (n / 100).toFixed(2) + '%', plan = r => S.picked(r.mask).map(k => f(k).name).join(' + ') + ' · ' + r.rows + ' rows · ' + FieldModels[r.model].name
    const check = ['CHECK DATA · for Review.html. Please don’t edit below this line.', 'LabelRush · ' + title(), 'Simulated feature budget · Goal ' + d.goal + '% · 12 credits per plan', ...(code ? ['Class code · ' + code] : []), 'Selected plan · ' + plan(run), note, 'Each class has equal weight. Validation cases are reused. The separate test also stays fixed across plans.']
    for (const r of s.runs) {
      check.push('', plan(r) + ' · ' + money(r.cost), S.picked(r.mask).map(k => f(k).name + ' ' + money(f(k).price)).join(', ') + ', training ' + money(S.rowPrice[r.rows]))
      if (r !== run && s.notes[S.sig(r)]?.trim()) check.push('Explanation · ' + s.notes[S.sig(r)].trim())
      for (const [name, a] of [['Validation', r], ['Test', r.test]]) if (a) check.push(name + ' · ' + pct(a.score) + ' · ' + d.labels.map((l, i) => l + ' ' + a.correct[i] + '/' + a.totals[i]).join(' · '))
      d.validation.forEach((v, i) => { if (v[4] !== r.val[i]) check.push('V' + String(i + 1).padStart(3, '0') + ' ' + S.picked(r.mask).map(k => v[k]).join(', ') + ' · ' + d.labels[v[4]] + ' → ' + d.labels[r.val[i]]) })
    }
    sendFile(new Blob([[...people, ...check].join('\n')], { type: 'text/plain;charset=utf-8' }), 'LabelRush-' + id + '-report' + (code ? '-' + code : '') + '.txt')
  }
  function more() {
    sheet('More', `<div class="q-menu">${btn('rebrief', 'Replay the briefing')}${s.runs.length ? btn('again', 'Start a fresh expedition<small>Your notebook and best plan stay</small>') : ''}${s.runs.length ? btn('report', 'Write or download your report') : ''}${s.landed || S.season(id) > 1 ? btn('season', `${S.season(id) < S.seasonCount ? 'Start season ' + (S.season(id) + 1) : 'Back to season 1'}<small>Same place, new survey. Does your plan still work?</small>`) : ''}
      ${id === 'hive' ? '' : `<a href="#level-hive">Final challenge<small>Winter hives, no clues</small></a><p class="q-menuhead">Extra activities. These use other data and other rules.</p><button type="button" id="bgLab" data-world="${id}">Data lab<small>Compare three surveys</small></button><button type="button" id="bgCampaign" data-world="${id}">Field campaign<small>Python, power limits and a one-time test</small></button>`}
      <button type="button" data-transfer>Transfer check<small>Samples and models on unfamiliar data</small></button>      ${btn('sound', prefs.sound ? 'Turn sound off' : 'Turn sound on')}
      ${S.legacy(id) ? btn('legacy', 'Download notes from the earlier version') : ''}${id === 'hive' ? '' : `<p class="q-menuhead">For teachers and testing</p><a href="#bench-${id}" id="qBench">Workbench<small>The same plans with every control on one page</small></a>`}${btn('wipe', 'Clear this level', 'q-danger')}</div><p class="q-fine">All readings are simulated for teaching. Progress stays in this browser.</p>`)
  }

  // ---------- events
  const act = {
    season: () => { $('#qSheet').close(); S.nextSeason(id); open(id) },
    beat: a => { beat = Math.max(0, beat + +a.step); brief(); $('.q-panel [data-focus]')?.focus({ preventScroll: true }) },
    go: a => { $('#qSheet').close(); refitMove = null; if (a.stage === 'shop') item = a.item || null; go(a.stage) },
    step: a => {
      const pool = s.stage === 'send' ? d.validation.map((r, i) => i).filter(i => !filter || kindOf(d.validation[i][4], lastRun().val[i]) === filter) : sites().map((_, i) => i)
      if (!pool.length) return
      const at = pool.indexOf(spotted), i = pool[(at + +a.step + pool.length + (at < 0 && +a.step < 0 ? 1 : 0)) % pool.length]
      tap(i); $(`[data-q=step][data-step="${a.step}"]`)?.focus({ preventScroll: true })
    },
    item: a => { item = a.item === 'notes' ? 'notes' : +a.item; $$('.q-shelf button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.item === a.item))); shopPanel(); $('#qPanel').scrollTop = 0 },
    buy: a => { buy(+a.k); $('.q-panel .q-main')?.focus({ preventScroll: true }) },
    undo: a => { giveBack(+a.k); $('.q-panel .q-main')?.focus({ preventScroll: true }) },
    rows: a => { if (+a.size !== s.rows) setRows(+a.size) },
    axis: a => { axis(+a.k); $(`[data-q=axis][data-k="${a.k}"]`)?.focus({ preventScroll: true }) },
    zone: () => { tool = tool === 'zone' ? null : 'zone'; compare() },
    split: () => { split = !split; compare(); $('[data-q=split]')?.focus({ preventScroll: true }) },
    table: () => { table = !table; s.stage === 'model' ? modelPanel() : comparePanel(); $('[data-q=table]')?.focus({ preventScroll: true }) },
    rules: () => { allRules = true; modelPanel(); $('[data-q=rule][data-n="1"]').focus({ preventScroll: true }) },
    rule: a => { if (+a.n !== s.model) { s.model = +a.n; grid = null; trainNote = ''; save(); drawFit() } modelPanel(); $(`[data-q=rule][data-n="${a.n}"]`)?.focus({ preventScroll: true }) },
    call: a => { const r = d.preview[practice.at]; practice.calls.push(+a.n); if (+a.n === r[4]) practice.right++; practice.at++; tryFirst(); $('.q-panel .q-main')?.focus({ preventScroll: true }) },
    tried: () => { s.tried = practice?.right ?? 0; practice = null; save(); model(); $('.q-panel .q-main')?.focus({ preventScroll: true }) },
    lazy: () => { if (practice?.lazy) { s.lazy = true; practice = null; save(); model() } else { practice = { lazy: 1 }; lazyFirst() } $('.q-panel .q-main')?.focus({ preventScroll: true }) },
    train: () => train(), stop: () => { refitMove = null; stop() }, launch: () => launch(), skip: () => skipSend(),
    filter: a => {
      filter = filter === a.kind ? null : a.kind
      field.nodes.forEach((n, i) => n.toggleAttribute('data-dim', !!filter && kindOf(d.validation[i][4], lastRun().val[i]) !== filter))
      const first = filter ? d.validation.findIndex((r, i) => kindOf(r[4], lastRun().val[i]) === filter) : -1
      if (first >= 0) tap(first); else { spotted = -1; field.pick(-1); sendPanel() }
    },
    unpick: () => { spotted = -1; filter = null; field.pick(-1); field.nodes.forEach(n => n.removeAttribute('data-dim')); sendPanel(); $('.q-panel [data-focus]')?.focus({ preventScroll: true }) },
    putback: () => { if (before) recall(s.runs.indexOf(before)) },
    best: () => { const b = S.best(id, s.runs); if (b) recall(s.runs.indexOf(b)) },
    valleys: () => testAll(), recall: a => recall(+a.n),
    move: a => { refitMove = offers[+a.n]; refitPanel(lastRun()); $('.q-panel [data-focus]')?.focus({ preventScroll: true }) },
    nobet: () => { refitMove = null; refitPanel(lastRun()) }, bet: a => bet(a.bet),
    next: () => { const n = order[order.indexOf(id) + 1]; if (id === 'hive') return LRExam.open(api); location.hash = n ? 'level-' + n : 'level-hive' },
    exam: () => LRExam.open(api),
    notebook, more, report, compose, download: exportFile, shut: () => $('#qSheet').close(),
    again: () => { $('#qSheet').close(); Object.assign(s, { mask: 0, rows: 12, fresh: 0, freshRows: false, last: null, prev: null, shown: null, trip: 0, landed: 0, axes: [], cuts: {}, line: null }); before = null; grid = null; item = null; spotted = -1; go('map'); toast('Twelve credits. Fresh start.') },
    rebrief: () => { $('#qSheet').close(); beat = 0; s.stage = 'brief'; draw(true) },
    sound: () => { prefs.sound = !prefs.sound; try { store.preferences() } catch {} more(); tone(620, .1) },
    legacy: () => sendFile(new Blob([S.legacy(id)], { type: 'text/plain;charset=utf-8' }), 'LabelRush-' + id + '-earlier-notes.txt'),
    wipe: () => sheet('Clear this level?', `<p>This removes your runs, notes and finds for ${title()} on this device. Other levels stay as they are.</p><div class="q-row">${btn('shut', 'Keep them', 'q-main alt')}${btn('wiped', 'Clear it', 'q-main q-danger')}</div>`),
    wiped: () => { S.clear(id); const world = id; close(); open(world) },
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-q]')
    if (b && !b.disabled) act[b.dataset.q]?.(b.dataset)
    if (e.target.closest('#qSheet a,#bgLab,#bgCampaign,[data-transfer]')) $('#qSheet').close()
  })
  root.addEventListener('input', e => {
    const t = e.target
    if (t.dataset.gate != null) {
      const v = +t.value / 100
      if (field.view.tool === 'zone') { const z = [...field.tool.zone]; z[+t.dataset.gate] = +t.dataset.gate ? Math.max(v, z[0] + .02) : Math.min(v, z[1] - .02); field.set('zone', z) } else field.set('cut', v)
    }
    if (t.dataset.weigh != null) { s.weigh = +t.value; if (s.runs.length > 1 && !s.finds.weigh) s.finds.weigh = 'You put a price on each mistake. That can change which plan looks best.'; save(); hud(); $('#qOver').innerHTML = chart(lastRun()); $('[data-weigh]').focus({ preventScroll: true }) }
    if (t.id === 'qNote') keepNote()
    if (t.id === 'qCode') { code = t.value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12); t.value = code }
  })
  root.addEventListener('change', e => { if (e.target.dataset.gate != null) onSettled(field.view.tool, field.tool, field.mixed()) })
  root.addEventListener('keydown', e => {
    const r = e.target.closest('[role=radio]')
    if (!r || !['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(e.key)) return
    e.preventDefault()
    const list = shown()
    act.rule({ n: list[(list.indexOf(s.model) + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : list.length - 1)) % list.length] })
  })
  // Another tab changed this level. Take the newer version unless a run is going.
  window.addEventListener('storage', e => {
    if (root.hidden || !id || ticket || (e.key && e.key !== S.questKey + S.slot(id) && e.key !== S.trialsKey + S.slot(id))) return
    S.forget(id); s = S.load(id); comeBack(); grid = null; practice = null
    draw(false); toast('Updated from another tab.')
  })
  function badge(world) {
    const p = S.progress(world), n = S.season(world)
    if (n > 1) return `Season ${n}${p.win ? ' · ' + p.win.cost + ' credits' : ''}`
    return p.win ? (p.ace ? 'Best · ' : 'Passed · ') + p.win.cost + ' credits' : p.started ? 'Resume' : null
  }
  const api = { get id() { return id }, get world() { return w }, get data() { return d }, get save() { return s }, store: save, sheet, lastRun, counts, sites, $, $$, btn, main, say, dot, gauge, coins, num, show, planWords, code: () => code, setCode: c => { code = c }, title }
  // The final challenge appears on the home page once one level has been passed.
  const ready = () => order.some(k => S.season(k) > 1 || S.progress(k).win) || S.season('hive') > 1 || S.progress('hive').started
  window.LRQuest = Object.freeze({ open, close, badge, ready, advise: (world, run) => { const keep = [id, w, d, s]; id = world; w = worlds[world]; d = S.data(world); s = { runs: [run] }; const out = advise(run); [id, w, d, s] = keep; return out } })
})()
