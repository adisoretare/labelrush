// Cover, mission selector and disposable live lesson for the same offline build.
;(function () {
  'use strict'
  const cover = $('#landing'),
    app = $('#fieldApp'),
    guide = $('#coverGuide'),
    navMenu = $('[data-cover=menu]')
  const hero = $('#cover'), practice = $('#practice')
  const nav = $('#landingNav'),
    fullButton = $('[data-cover=wide]')
  const worlds = ['mars', 'ocean', 'forest', 'factory', 'lunar']
  const names = ['Mars ice survey', 'Coral reef watch', 'Forest habitat', 'Factory faults', 'Lunar signals']
  const places = [
    'Ares Basin, Mars',
    'Kestrel Strait',
    'Alder Valley',
    'Production line 04',
    'Far side of the Moon',
  ]
  const skills = [
    'Read the ridges',
    'Follow the current',
    'Look under the canopy',
    'Trace a bad batch',
    'Tune out the static',
  ]
  const dispatches = [
    ['Mars', 'A crew needs water. Which facts are worth paying for?'],
    ['Reef', 'A ship is coming. Can a rough tool map the reef?'],
    ['Forest', 'Diggers are coming. Where are the birds nesting?'],
    ['Factory', 'A cracked part could crash a helicopter. Catch it.'],
    ['Moon', 'A lost lander is calling. Can you hear it?'],
  ]
  let request = 0,
    loading = null
  const siteIds = [0, 24] // Stable examples from the 52-site thermal experiment.
  const isGame = () => ['#play', '#page', '#plan', '#survey'].includes(location.hash)
  function menu(open) {
    navMenu.setAttribute('aria-expanded', String(open))
    nav.classList.toggle('lp-open', open)
  }
  function storyStarted(index) {
    const round = save.rounds[worlds[index]]
    return (
      !!round &&
      (round.total || round.cash !== 12 || round.code !== blankSource || round.pin != null || round.hint)
    )
  }
  function launchLabel(index) {
    if (save.rounds[worlds[index]]?.final) return 'Review result'
    return storyStarted(index) ? 'Resume game' : 'Play campaign'
  }
  // Previewing a different world is deliberately independent of the active save.
  function makeTabs() {
    html('#hrTabs', worlds.map((id,i)=>{
      const record=LRQuest.badge(id), state=record || (storyStarted(i) ? 'Resume' : 'Level '+pad(i+1))
      return `<button type="button" class="hr-tab" id="tab-${id}" data-enter="${i}" ${storyStarted(i)||record?'data-saved':''}>
        ${LRAtlas.seal(id,!!record,'tab')}
        <span><small>${state}</small><b>${dispatches[i][0]}</b></span>
        ${icon('arrow')}
      </button>`
    }).join(''))
    newPlayer()
  }
  // A shared computer needs one clean start between students.
  function newPlayer() {
    const used = [...worlds, 'hive'].some(id => LRQuest.badge(id)) || worlds.some((_, i) => storyStarted(i))
    $('#newPlayer').hidden = !used
    $('#hiveLink').hidden = !LRQuest.ready()
  }
  function askNewPlayer() {
    let box = $('#newPlayerBox')
    if (!box) {
      box = document.createElement('dialog')
      box.id = 'newPlayerBox'
      box.setAttribute('aria-labelledby', 'newPlayerTitle')
      box.innerHTML = '<h2 id="newPlayerTitle">New player?</h2><p>This removes every level, note and campaign save in this browser. Download any reports you need first.</p><form method="dialog"><div><button value="keep" autofocus>Keep playing</button><button value="clear">Clear everything</button></div></form>'
      document.body.append(box)
      box.addEventListener('close', () => {
        if (box.returnValue !== 'clear') return $('#newPlayer').focus()
        LRQuestStore.clearAll()
        // Leave before the open campaign can write its draft back.
        window.LRCleared = true
        location.hash = 'cover'
        location.reload()
      })
    }
    box.returnValue = ''
    box.showModal()
  }
  let preview = 0
  function previewWorld(i) {
    preview=i
    const id=worlds[i], changed=hero.dataset.world!==id
    hero.dataset.world=id
    $$('#hrTabs button').forEach((tab,k)=>tab.toggleAttribute('data-current',k===i))
    $$('.hr-art').forEach(el=>el.toggleAttribute('data-active',el.dataset.scene===id))
    text('#expCount','Level '+pad(i+1))
    text('#hrName',Lessons[id].title)
    text('#hrBrief',dispatches[i][1])
    if (changed && !quiet && !hero.hidden) {
      const el=$('#missionPreview')
      el.getAnimations().forEach(a=>a.cancel())
      el.animate([{opacity:.7,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
        {duration:185,easing:'ease-out'})
    }
  }
  let selected = 0
  function setMission(index, focus = false, turn = false) {
    selected = index
    const art = $('#missionArt')
    art.dataset.painting = worlds[index]
    html('#missionSeal', LRAtlas.seal(worlds[index], passed(index)))
    text('#missionNumber', 'Mission ' + pad(index+1) + ' / 05')
    text('#missionPlace', places[index])
    previewWorld(index)
    LRDataLab.select(worlds[index])
    document.title='LabelRush · '+Lessons[worlds[index]].title
    $$('[data-cover=play] span').forEach(el=>el.textContent=launchLabel(index))
    const reserves = worlds.filter(id => missionReserve(id)).length
    html('#expStatus', `<span>${icon('check')}${passedCount()} of 5 passed</span><span>${icon('trophy')}${reserves} reserve ${reserves === 1 ? 'bonus' : 'bonuses'}</span>`)
    if ((focus || turn) && !quiet)
      art.animate(
        [
          { opacity: 0.55, transform: 'scale(1.02)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 380, easing: 'ease-out' },
      )
    html(
      '#missionRows',
      worlds
        .map((id, i) => {
          const on = i === index,
            label = names[i],
            won = passed(i)
          return `<div class="lp-row" data-selected="${on}">
     <button class="lp-choice" data-choose="${i}" aria-pressed="${on}" aria-controls="activeWorld"><span>${pad(i + 1)}</span>${label}${won ? `<span class="lp-passed">${icon('check')}Passed</span>` : ''}${icon(on ? 'down' : 'arrow')}</button>
     ${
       on
         ? `<div class="lp-world-detail" id="activeWorld">
       <p><b>${skills[i]}.</b> ${Lessons[id].objective}</p>
       <div class="exp-skill">${icon('target')}${Challenges[id].target/100}% balanced accuracy${missionReserve(id) ? ' · Reserve bonus earned' : ''}</div>
       ${save.best[id] ? '<p class="exp-best">Best test ' + fmt(save.best[id].score) +
          (save.efficiency[id] ? ' · Lowest winning spend ' + credit(save.efficiency[id].spent) : '') + '</p>' : ''}
       <button class="lp-text-link" data-play-world="${i}" aria-label="${launchLabel(i)} · ${label}">${launchLabel(i)} ${icon('arrow')}</button>
      </div>`
         : ''
     }
    </div>`
        })
        .join(''),
    )
    if (focus) {
      const current = $(`[data-choose="${index}"]`)
      current.focus({ preventScroll: true })
      if (current.getBoundingClientRect().top < 0 || $('#activeWorld').getBoundingClientRect().bottom > innerHeight)
        current.parentElement.scrollIntoView({ block:'nearest', behavior:quiet?'instant':'smooth' })
    }
  }
  let sim, lastTrial
  function resetDemo() {
    lastTrial = null
    sim = { ...LRLandingDemo.baseline }
    html('#demoModel', modelOptions(FieldModels[sim.method].code))
    html(
      '#samplePacks',
      [0, 10, 50, 200]
        .map(
          (n) =>
            `<button data-rows="${n}" aria-pressed="false">${n ? n + ' sites' : 'None'}<small>${Catalog.prices[n]} cr · ${Power.packLoad[n]} <svg aria-label="power" role="img" width="12" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M14 1 3 14h7l-1 9L21 8h-8z"/></svg></small></button>`,
        )
        .join(''),
    )
    html(
      '#sampleSensors',
      Catalog.market('mars')
        .sensors.map(
          (s) =>
            `<button data-demo="${s.key}" aria-pressed="false">${s.name}<small>${s.price} cr</small></button>`,
        )
        .join(''),
    )
    previewPlan()
  }
  function previewPlan() {
    request++
    LRLandingDemo.cancel()
    loading = null
    $('#demoBoard').removeAttribute('aria-busy')
    $$('[data-demo]').forEach((b, i) => b.setAttribute('aria-pressed', String(!!(sim.channels & (1 << i)))))
    $$('[data-rows]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.rows === sim.pack)))
    const model = FieldModels[sim.method]
    const p = Power.plan('mars', sim, model.code)
    html('#simBudget', powerPanel(p))
    $('#simRun').disabled = p.spent > 12
    html(
      '#simRun',
      (p.spent > 12 ? 'Reduce data cost' : p.ok ? 'Run simulation' : 'Validate only') + icon('arrow'),
    )
    text('#demoMethod', model.name)
    const readings = samples()
    html(
      '#demoResult',
      `<p>${sim.pack + 2} training sites · ${p.sensors} sensor${p.sensors === 1 ? '' : 's'} · 100 validation sites</p>`,
    )
    html(
      '#demoMessage',
      lastTrial
        ? `<b>Last simulation · ${fmt(lastTrial.score)}</b><br>${FieldModels[lastTrial.trial.method].name} · ${lastTrial.trial.pack + 2} sites · ${lastTrial.budget.total} cr · ${lastTrial.budget.load} power<br>Run again to compare on the same 100 sites. <button data-cover="restore">Restore plan</button>`
        : promptFor(readings, p),
    )
  }
  function promptFor(readings,p) {
    if (p.spent > 12) return '<b>Over budget.</b> Remove a sensor or choose fewer labeled sites to get back to 12 credits.'
    if (!p.ok) return '<b>One more decision.</b> You can still validate this plan for free. To deploy it, save '+ credit(-p.left) +' on data or power.'
    const has = key => readings.some(item => item.key === key)
    if (has('height') && has('thermal')) return '<b>Make a prediction.</b> The thermal scans nearly match, but the sites are at different heights. Will the model tell rock from ice?'
    if (has('thermal')) return '<b>Look at the thermal scans.</b> The readings are almost identical. Will elevation help the model tell rock from ice?'
    if (readings.length) return '<b>What would you measure next?</b> The crew found ice on cold nights. Would a thermal scan help separate these sites?'
    return '<b>Only coordinates.</b> Can a model tell rock from ice by location alone? Train once, then add a sensor and compare.'
  }
  function samples(data) {
    const { id, labels, free, probes, validation, target } = Challenges.mars
    const { validation: rows } = Catalog.create(
      { id, labels, free, probes, validation, target, test: [] },
      sim,
      id,
      null,
    )
    const readings = Catalog.sensors(id, sim)
    html(
      '#demoPair',
      siteIds
        .map((i) => {
          const row = rows[i],
            truth = validation[i][2]
          const right = data?.after.val[i] === truth
          return `<article class="lp-sample">
       <div><small>V${String(i + 1).padStart(3, '0')}</small> <b>${labels[truth]}</b></div>
       ${LREvidence.art('mars', truth)}
       ${readings.map((s) => `<p class="at-reading">${s.name} <b>${row[s.key].toFixed(3)}</b>
        <span aria-hidden="true" style="--reading:${(100*row[s.key]).toFixed(2)}%"></span></p>`).join('') || '<p class="lp-unknown">Coordinates only</p>'}
       ${data ? `<p class="lp-outcome ${right ? 'lp-fixed' : ''}">${right ? icon('check') : icon('close')} ${right ? 'Correct' : 'Incorrect'}</p>` : ''}
      </article>`
        })
        .join(''),
    )
    return readings
  }
  async function experiment() {
    if (loading || $('#simRun').disabled) return
    const ticket = ++request
    loading = true
    const trial = { ...sim }
    const reference = lastTrial?.trial ?? LRLandingDemo.baseline
    const prior = Power.plan('mars', reference, FieldModels[reference.method].code)
    const p = Power.plan('mars', trial, FieldModels[trial.method].code)
    $('#demoBoard').setAttribute('aria-busy', 'true')
    $('#simRun').disabled = true
    text('#simRun', 'Training…')
    samples()
    html('#demoMessage', 'Comparing plans on the same sites. <button data-cover="stop">Cancel</button>')
    html(
      '#demoResult',
      `<div class="lp-working">${state === 'ready' ? 'Comparing 100 validation sites…' : 'Starting Python on this device…'}</div>`,
    )
    try {
      const data = await LRLandingDemo.run(trial, reference)
      if (request !== ticket) return
      const { before, after } = data
      const changes = ['pack','channels','method'].filter(k => trial[k] !== reference[k])
      const results = after.val.map((v, i) => {
        const truth = Challenges.mars.validation[i][2]
        return v === before.val[i] ? (v === truth ? 'right' : 'wrong') : v === truth ? 'fixed' : 'new'
      })
      const count = (k) => results.filter((x) => x === k).length
      const description = `100 validation sites. ${count('fixed')} fixed, ${count('new')} new errors, ${count('wrong')} still wrong, ${count('right')} still right`
      samples(data)
      html(
        '#demoResult',
        `<div class="lp-score"><span>Balanced accuracy</span><strong>${fmt(before.score)} ${icon('arrow')} ${fmt(after.score)}</strong></div>
         <small>${lastTrial ? 'Last plan' : 'Starting plan'} → Now &nbsp;·&nbsp; ${prior.total} → ${p.total} cr &nbsp;·&nbsp; ${prior.load} → ${p.load} power</small>
         <div class="lp-matrix" role="img" aria-label="${description}">${results.map((type) => `<i class="lp-mark-${type}"></i>`).join('')}</div>
         <div class="lp-legend"><span>${count('fixed')} fixed</span><span>${count('new')} new errors</span><span>${count('wrong')} still wrong</span><span>${count('right')} still right</span></div>`,
      )
      lastTrial = { trial, budget: p, score: after.score }
      const reserve = hasReserve(p)
      const passed = after.score >= Challenges.mars.target
      const same = !count('fixed') && !count('new')
      const insight = changes.length > 1 ? 'Several settings changed. Vary just one to see its effect.' :
        changes.length === 0 ? 'This repeats the same setup. Try a different sensor.' :
        ({ pack:'Only the number of training sites changed.', channels:'Only the sensor selection changed.', method:'Only the classifier changed.' })[changes[0]]
      const headline = !p.ok
        ? 'Over budget.'
        : !passed
          ? 'Below target.'
          : reserve
            ? 'Reserve bonus earned.'
            : 'Target met.'
      const tip = !p.ok
        ? `This setup needs ${credit(-p.left)} more than you have. Switch to a lower-power model to save on rental.`
        : !passed
          ? same
            ? 'Your predictions didn’t change. Look for a reading that explains why ice is harder to find on a ridge.'
            : 'Would another sensor explain why similarly cold sites give different results? Try a different mix.'
          : reserve
            ? `You kept ${credit(p.left)} and ${p.cap - p.load} power to spare. Can you do it again on unseen sites in the full mission?`
            : `Your setup uses ${p.total} credits and ${p.load} power. Try a smaller pack or a lighter model to keep a reserve.`
      html(
        '#demoMessage',
        `<b class="at-verdict ${p.ok && passed ? 'at-pass' : 'at-rethink'}">${icon(p.ok && passed ? (reserve?'trophy':'check') : 'target')}${headline}</b> ${tip}<div class="lp-demo-actions"><button data-play-world="0">${storyStarted(0) ? 'Open Mars' : 'Play Mars'} ${icon('arrow')}</button><button data-cover="evidence">Inspect changes</button><button data-cover="cancel">Reset demo</button></div>`,
      )
      lastTrial.evidence = { before, after, reference, trial, insight }
      if (
        innerWidth <= 760 &&
        $('#demoBoard').getBoundingClientRect().bottom > innerHeight &&
        $('#simRun').getBoundingClientRect().bottom > 0
      ) {
        $('#demoBoard').scrollIntoView({ block: 'start', behavior: quiet ? 'instant' : 'smooth' })
      }
      if (!quiet)
        $('#demoResult').animate(
          [
            { opacity: 0, transform: 'translateY(7px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 290, easing: 'ease-out' },
        )
    } catch (error) {
      if (ticket !== request || error.name === 'AbortError') return
      html(
        '#demoMessage',
        `<b>Training stopped.</b> ${safe(error.message).slice(0, 200)} <button data-cover="simulate">Retry</button>`,
      )
      text('#demoResult', 'Your game and credits are unchanged.')
    } finally {
      if (ticket === request) {
        loading = null
        $('#demoBoard').removeAttribute('aria-busy')
        $('#simRun').disabled = false
        html('#simRun', (p.ok ? 'Run simulation' : 'Validate only') + icon('arrow'))
      }
    }
  }

  const practicePages = ['#lab', '#demo', '#missions', '#questions']
  let startLesson = false, practiceTarget = null
  function showLanding(initial=false, fromGame=false) {
    const place = /^#(level|bench)-(\w+)$/.exec(location.hash) || []
    const isLevel = place[1]==='level' && (worlds.includes(place[2]) || place[2]==='hive')
    const isBench = place[1]==='bench' && worlds.includes(place[2])
    const onPractice = practicePages.includes(location.hash)
    LRBudget.close()
    LRQuest.close()
    if (isLevel || isBench) {
      hero.hidden=true
      practice.hidden=true
      LRDataLab.cancel()
      if (loading) resetDemo()
      if (isLevel) LRQuest.open(place[2])
      else LRBudget.open(place[2])
      return
    }
    const changing = onPractice === practice.hidden || (hero.hidden && !onPractice)
    if (!onPractice) {
      LRDataLab.cancel()
      if (loading) resetDemo()
    }
    hero.hidden = onPractice
    practice.hidden = !onPractice
    if (initial || fromGame || changing) {
      makeTabs()
      setMission(onPractice && practiceTarget!=null ? practiceTarget : li)
      practiceTarget=null
      if (onPractice) resetDemo()
    }
    const dest = onPractice ? $(location.hash) : hero
    if (startLesson && location.hash==='#lab' && li===0) LRDataLab.beginLesson()
    else if (!onPractice || location.hash!=='#lab' || fromGame) LRDataLab.leaveLesson()
    startLesson = false
    if (!initial) {
      const focus = onPractice ? dest.querySelector('h2') : $('#coverTitle')
      focus.tabIndex = -1
      focus.focus({preventScroll:true})
    }
    if (!onPractice || location.hash==='#lab') window.scrollTo({top:0,behavior:'instant'})
    else dest.scrollIntoView({block:'start',behavior:'instant'})
    if (location.hash==='#challenge') LRFlight.open()
  }
  function toggle(pageIsGame, initial = false) {
    menu(false)
    LRFlight.close()
    if (guide.open) guide.close()
    if (pageIsGame) {
      LRBudget.close()
      LRQuest.close()
      LRDataLab.cancel()
      if (loading) resetDemo()
      cover.hidden = true
      app.hidden = false
      document.title = 'LabelRush · Survey · ' + lesson.title
      $('meta[name=theme-color]').content = '#f4f4ed'
      if (!initial) $('#paper').focus({ preventScroll: true })
      if (location.hash === '#play') window.scrollTo(0, 0)
      requestAnimationFrame(resize)
      return
    }
    const fromGame = !app.hidden
    if (fromGame && job && !job.demoInputs) {
      location.hash = 'play'
      say('Finish or cancel the current run first.')
      return
    }
    if (fromGame) {
      home()
      persist()
    }
    app.hidden = true
    cover.hidden = false
    $('meta[name=theme-color]').content = '#081f25'
    showLanding(initial,fromGame)
  }
  function play(index) {
    LRDataLab.cancel()
    if (loading) resetDemo()
    if (guide.open) guide.close()
    if (index !== li) switchTo(index)
    location.hash = 'play'
  }
  function fitFullscreen() {
    const pressed = !!document.fullscreenElement
    fullButton.title = pressed ? 'Exit full screen' : 'Enter full screen'
    fullButton.setAttribute('aria-label', fullButton.title)
    fullButton.querySelector('span').textContent = pressed ? 'Exit full screen' : 'Full screen'
  }
  async function fullscreen() {
    try {
      $('#landingStatus').hidden = true
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      $('#landingStatus').hidden = false
      text('#landingStatus', 'Full screen is unavailable in this browser window.')
    }
  }
  function init() {
    let swipe
    const stage = $('.hr-view')
    stage.addEventListener('touchstart', e=>{
      swipe = e.touches.length===1 && !e.target.closest('button,a,.lp-top') ? e.touches[0] : null
    },{passive:true})
    // Consume a sideways swipe before the browser starts a fling and swallows
    // the next tap. Leave slow taps, page scrolling and pinch zoom native.
    stage.addEventListener('touchmove',e=>{
      if (!swipe || e.touches.length!==1 || !e.cancelable) return
      const dx=Math.abs(e.touches[0].clientX-swipe.clientX)
      const dy=Math.abs(e.touches[0].clientY-swipe.clientY)
      if (dx>8 && dx>2*dy) e.preventDefault()
    },{passive:false})
    stage.addEventListener('touchcancel', ()=>{swipe=null},{passive:true})
    stage.addEventListener('touchend', e=>{
      const start=swipe
      swipe=null
      if (!start || e.touches.length || nav.classList.contains('lp-open')) return
      const dx=e.changedTouches[0].clientX-start.clientX
      const dy=e.changedTouches[0].clientY-start.clientY
      if (Math.abs(dx)>60 && Math.abs(dx)>2*Math.abs(dy)) {
        previewWorld((preview+(dx<0?1:-1)+worlds.length)%worlds.length)
      }
    },{passive:true})
    const levels = $('#hrTabs')
    $('#newPlayer').addEventListener('click', askNewPlayer)
    function previewEntry(e) {
      const control=e.target.closest('button[data-enter]')
      if (control && +control.dataset.enter!==preview) previewWorld(+control.dataset.enter)
    }
    levels.addEventListener('focusin',previewEntry)
    levels.addEventListener('pointerover',e=>{
      if (e.pointerType==='mouse' && !levels.matches(':focus-within')) previewEntry(e)
    })
    levels.addEventListener('keydown',e=>{
      if (e.altKey||e.ctrlKey||e.metaKey) return
      const i=+e.target.dataset.enter
      const keys={ArrowRight:(i+1)%worlds.length,ArrowLeft:(i+worlds.length-1)%worlds.length,Home:0,End:worlds.length-1}
      if(!Object.hasOwn(keys,e.key)) return
      e.preventDefault()
      levels.querySelector('[data-enter="'+keys[e.key]+'"]').focus()
    })
    $('#missionRows').addEventListener('keydown', e => {
      if (!e.target.matches('[data-choose]') || e.altKey || e.ctrlKey || e.metaKey) return
      const i = Number(e.target.dataset.choose)
      const order = {ArrowDown:(i+1)%worlds.length, ArrowUp:(i+worlds.length-1)%worlds.length, Home:0, End:worlds.length-1}
      if (Object.hasOwn(order,e.key)) {
        e.preventDefault()
        setMission(order[e.key],true)
      }
    })
    $('#demoModel').addEventListener('change', (e) => {
      sim.method = +e.target.value
      previewPlan()
    })
    $('#labWorld').addEventListener('change', e => setMission(worlds.indexOf(e.target.value)))
    document.addEventListener('fullscreenchange', fitFullscreen)
    fullButton.hidden = !document.fullscreenEnabled
    if (location.protocol !== 'file:' && $('#offline-notices')) {
      const download = $('#downloadGame')
      download.href = location.href.split('#')[0]
      download.hidden = false
    }
    window.addEventListener('hashchange', () => {
      if (!isGame() || app.hidden) toggle(isGame())
    })
    document.addEventListener('keydown', (e) => {
      if (!cover.hidden && e.key === 'Escape' && nav.classList.contains('lp-open')) {
        menu(false)
        navMenu.focus()
      }
    })
    document.addEventListener('click', (e) => {
      if (e.target === guide) {
        const bounds = guide.getBoundingClientRect()
        if (
          e.clientX < bounds.left ||
          e.clientX > bounds.right ||
          e.clientY < bounds.top ||
          e.clientY > bounds.bottom
        )
          guide.close()
        return
      }
      const target = e.target.closest('button,a')
      if (!target || target.dataset.cover !== 'menu') menu(false)
      if (!target) return
      const { cover: action, choose, playWorld, demo } = target.dataset
      if (action === 'return' || action === 'lab' || action === 'lesson') {
        if (job) {
          say('Finish or cancel the current run first.')
          return
        }
        startLesson = action === 'lesson'
        location.hash = action === 'return' ? 'cover' : 'lab'
        return
      }
      if (cover.hidden) return
      if (action === 'menu') {
        const open = !nav.classList.contains('lp-open')
        menu(open)
        if (open) nav.querySelector('button').focus({ preventScroll: true })
      }
      if (action === 'wide') fullscreen()
      if (action === 'challenge') {
        LRDataLab.cancel()
        if (guide.open) guide.close()
        if (nav.contains(target) && navMenu.offsetWidth) navMenu.focus({ preventScroll: true })
        if (loading) previewPlan()
        LRFlight.open()
      }
      if (action === 'evidence' && lastTrial?.evidence) LRFlight.inspect(lastTrial.evidence)
      if (action === 'help') {
        if (nav.contains(target) && navMenu.offsetWidth) navMenu.focus({ preventScroll: true })
        guide.showModal()
      }
      if (action === 'close') guide.close()
      if (target.dataset.enter!=null) {
        location.hash='level-'+worlds[+target.dataset.enter]
        return
      }
      if (target.id==='bgCampaign') {
        LRBudget.close()
        return play(worlds.indexOf(target.dataset.world))
      }
      if (target.id==='bgLab') {
        const i=worlds.indexOf(target.dataset.world)
        LRBudget.close()
        practiceTarget=i
        location.hash='lab'
        return
      }
      if (action === 'play') play(selected)
      if (action === 'cancel') {
        resetDemo()
        $('[data-rows]').focus({ preventScroll: true })
        if ($('#demoChoices').getBoundingClientRect().top < 0)
          $('#demoChoices').scrollIntoView({ block: 'start', behavior: quiet ? 'instant' : 'smooth' })
      }
      if (action === 'stop') previewPlan()
      if (action === 'restore' && lastTrial) {
        sim = { ...lastTrial.trial }
        $('#demoModel').value = String(sim.method)
        previewPlan()
        $('#simRun').focus()
      }
      if (action === 'simulate') {
        LRDataLab.cancel()
        experiment()
      }
      if (target.dataset.rows != null) {
        sim.pack = +target.dataset.rows
        previewPlan()
      }
      if (choose != null && Number(choose) !== selected) setMission(Number(choose), true)
      if (target.dataset.turn) setMission((selected+Number(target.dataset.turn)+worlds.length)%worlds.length,false,true)
      if (playWorld != null) play(Number(playWorld))
      if (demo) {
        const i = Catalog.market('mars').sensors.findIndex((s) => s.key === demo)
        if (i >= 0) {
          sim.channels ^= 1 << i
          previewPlan()
        }
      }
      if (
        target.hash &&
        target.origin === location.origin &&
        !target.hasAttribute('download') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.shiftKey &&
        !e.altKey
      ) {
        const section = document.getElementById(target.hash.slice(1))
        if (section) {
          if (guide.open) guide.close()
          e.preventDefault()
          history.pushState(null, '', target.hash)
          showLanding()
        }
      }
    })
    toggle(isGame(), true)
  }
  window.LRLanding = { init, playMars: () => play(0) }
})()
