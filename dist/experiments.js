'use strict'
const credit = (n) => `${n} credit${n === 1 ? '' : 's'}`
function recalls(v, test = false) {
  const info = LRModel.evaluate(test ? d.test : d.validation, test ? v.test : v.val)
  return `<div class="recalls">${[1, 0].map((k) => `<div class="bar"><span>${d.labels[k]}</span><code>${info.correct[k]} / ${info.totals[k]}</code></div>`).join('')}</div>`
}
// Plot retained runs in order. Even in a closed round, these are validation scores.
function validationTrend(compact = false) {
  const runs = r.runs
  if (runs.length < 2) return ''
  const selected = active()
  const floor = Math.min(5000, ...runs.map((v) => Math.floor(v.score / 1000) * 1000))
  const y = (score) => ((10000 - score) * 100) / (10000 - floor)
  const points = runs.map((v, i) => ({
    x: (i * 100) / (runs.length - 1),
    y: y(v.score),
    label: `${runName(v)} · ${fmt(v.score)}${v === selected ? ' (selected)' : ''}`,
    current: v === selected,
  }))
  const line = points.map((p) => `${p.x},${p.y}`).join(' ')
  const goal = d.target / 100 + '%'
  const description = `Validation scores in run order. Test target ${goal}. ${points.map((p) => p.label).join(', ')}`
  return `<div class="runTrend ${compact ? 'mini' : 'detail'}" role="img" aria-label="${safe(description)}">
    ${compact ? '' : `<div class="trendLegend"><b>Validation</b><span>Test target ${goal}</span></div>`}
    <div class="trendPlot" aria-hidden="true">
      ${compact ? '' : `<span class="trendScale">100%</span><span class="trendScale floor">${floor / 100}%</span>`}
      <span class="trendGoal" style="top:${y(d.target)}%" title="Test target ${goal}"></span>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polygon points="0,100 ${line} 100,100"/>
        <polyline points="${line}" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/>
      </svg>
      ${points.map((p) => `<span class="trendDot${p.current ? ' selected' : ''}" style="left:${p.x}%;top:${p.y}%" title="${safe(p.label)}"></span>`).join('')}
    </div>
    ${compact ? '' : `<div class="trendLabels"><span>${runName(runs[0])}</span><span>${runName(runs.at(-1))}</span></div>`}
  </div>`
}
function runResources(v) {
  const data = `${credit(v.cost)} for data`
  if (r.final && r.final.rent === undefined) return data
  const p = runBudget(v)
  const blocked = !p.ok && !r.final ? ` · ${credit(-p.left)} short` : ''
  return `${data} · ${p.load}/${p.cap} power${p.rent ? ` · ${p.rent} cr rental` : ''}${blocked}`
}
function historyMarkup() {
  const star = best()
  return `<div class="bar"><h2>Experiments</h2><small>${r.runs.length} retained / ${r.total} runs</small></div>
 ${validationTrend()}
 ${r.runs.length < 2 ? '<p>Run a second version to compare mistakes.</p>' : button('compare', 'Compare runs')}
 <div class="history">${r.runs
   .slice()
   .reverse()
   .map((v) => {
     const prev = previous(v)
     return button(
       'version',
       `<span><b>${runName(v)}</b> · ${runSource(v)} <strong>${fmt(v.score)}</strong></span>
   <small>${dataset(v)} ${v === star ? '· Highest validation' : ''} ${v === active() ? (r.final ? '· Tested' : '· Selected') : ''}</small>
   <small>${runResources(v)}</small>
   ${prev ? `<small>${delta(v.score - prev.score)} percentage points vs ${runName(prev)}</small>` : ''}`,
       'version',
       `data-n="${v.id}" aria-pressed="${v === active()}"`,
     )
   })
   .join('')}</div>`
}
function historyDialog() {
  show('Run history', historyMarkup() + acts(closeBtn('Back')), true)
}
function version(v) {
  if (!v) return
  const attr = `data-n="${v.id}"`
  show(
    runName(v) + ' · ' + fmt(v.score),
    `<p>${runSource(v)} · ${dataset(v)}<br>${runResources(v)}</p><code>${v.features.join(', ')}</code>` +
      recalls(v) +
      (v.imported
        ? '<p>External code unknown. The saved CSV predictions travel with this run.</p>'
        : `<pre>${safe(v.code)}</pre>`) +
      (v.log ? `<pre>${safe(v.log)}</pre>` : '') +
      `<details><summary>Training IDs</summary><p>${v.rowIds.join(', ')}</p></details>` +
      acts(
        button('fork', icon('reset') + 'Branch from this run', '', attr),
        button('downloadrun', 'Export ' + runName(v), '', attr),
        r.runs.length > 1 ? button('compare', 'Compare', '', attr) : '',
      ) +
      (!r.final
        ? `<p>Selection changes the error plot and the run to test. Loading code changes only your draft.</p>` +
          acts(
            !v.imported ? button('load', 'Load code', '', attr) : '',
            button('selectrun', 'Use ' + runName(v) + ' for test', 'primary', attr),
          )
        : ''),
  )
}
function selectRun(v) {
  if (!v || r.final) return
  r.active = v.id
  home()
  surveyReset()
  persist()
  render()
  term()
  surveyScroll()
  say(`${runName(v)} selected for test. Draft unchanged.`)
}
const marks = { fixed: 'fixed', new: 'new', stillWrong: 'still wrong', stillCorrect: 'still correct' }
function diffPanel(a, b, c, expanded = false) {
  const any = c.changes.code
  let src = ''
  if (any === null) src = '<p>External code unknown.</p>'
  else if (!any) src = `<pre>${safe(a.code)}</pre>`
  else {
    const diff = LRCompare.lineDiff(a.code, b.code, expanded ? Infinity : 3)
    if (diff.mode === 'side-by-side')
      src = `<div class="two"><pre>${safe(a.code)}</pre><pre>${safe(b.code)}</pre></div>`
    else
      src =
        `<pre>${diff.lines.map((l) => `<span class="${l.type}">${l.type === 'skip' ? `… ${l.count} unchanged lines …` : (l.type === 'remove' ? '− ' : l.type === 'add' ? '+ ' : '  ') + safe(l.text)}</span>`).join('\n')}</pre>` +
        (diff.lines.some((l) => l.type === 'skip') ? button('moreLines', 'Show all lines') : '')
  }
  return `<details class="panel source" ${isPhone() ? '' : 'open'}><summary>${any === null ? 'Source unavailable' : any ? 'Python changes' : 'Same Python　 / 　 ' + runSource(a)}</summary>${src}</details>`
}
function compare(selected = active()) {
  const parent = LRJournal.baseFor(selected)
  const pair = parent ? [parent, selected] : LRCompare.defaultPair(r.runs, selected.id)
  if (!pair) return
  let [a, b] = pair,
    mode = 'changes',
    filter = ''
  function draw(focus) {
    const c = LRCompare.compareRuns(a, b, d.validation)
    const added = b.features.filter((k) => !a.features.includes(k))
    const sensor = Catalog.market(d.id).sensors.find((s) => s.key === added[0])
    const title =
      c.isolated === 'features' && added.length === 1 && sensor
        ? `What changed when you added ${sensor.name.toLowerCase()}?`
        : 'How did the mistakes change?'
    const card = (
      v,
      which,
      other,
    ) => `<article class="panel paircard"><div class="bar"><select id="side${which}" aria-label="Run ${which}">${r.runs.map((o) => `<option value="${o.id}" ${o === v ? 'selected' : ''} ${other === o ? 'disabled' : ''}>${which} · ${runName(o)}</option>`).join('')}</select></div>
   <strong class="${v.score > other.score ? 'good' : ''}">${fmt(v.score)}</strong>
   <div class="accuracyMeter" aria-hidden="true" style="--score:${v.score / 100}%"></div>
   <code>${v.features.join(', ')}</code><small>${runSource(v)} · ${rowCount(v)} rows</small><small>${runResources(v)}</small>${recalls(v)}</article>`
    const q = LRCompare.observation(c, d.labels)
    const question = `<details class="panel question"><summary>Check your reading</summary>
    <p>${safe(q.prompt)}</p>${q.options.map((s, i) => button('answer', safe(s), '', `data-n="${i}"`)).join('')}<p class="answer" role="status"></p></details>`
    let lead = !c.changedPredictions
      ? 'All 100 validation predictions stayed the same.'
      : !c.delta
        ? 'The score tied. The mistakes moved.'
        : `${c.counts.fixed} mistake${c.counts.fixed === 1 ? '' : 's'} fixed, ${c.counts.new} new error${c.counts.new === 1 ? '' : 's'}.`
    if (d.id === 'lunar' && c.net[1] > 0 && c.net[0] > 0)
      lead = `${b.model === 'DecisionTreeClassifier' ? 'The tree' : 'Run B'} caught ${c.net[1]} more anomalies and made ${c.net[0]} fewer false alarms.`
    openPage(
      'comparison',
      title,
      levels[li][1] + ' 　 / 　 100 validation locations',
      `<div class="insight"><div><strong aria-label="${delta(c.delta)} percentage points" class="${c.delta < 0 ? 'bad' : c.delta > 0 ? 'good' : ''}">${delta(c.delta)} pp</strong><small>Percentage points</small></div><div><b>${lead}</b><small>${safe(c.note)}</small></div></div>
   <div class="comparisonGrid">
   <div class="panel compareMap"><div class="bar"><div class="tabs">${['changes', 'a', 'b'].map((m, i) => button('mode', i ? runName([a, b][i - 1]) : 'Changes', '', `data-mode="${m}"`)).join('')}</div>
    ${button('swap', '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18l-4-4M21 17H3l4 4"/></svg>Swap', 'plain')}</div>
   <small>Map position · x and y</small><div class="plot pred"><div class="inset"><canvas id="versus"></canvas></div></div>
   <div class="filters">${Object.keys(marks)
     .map((k) =>
       button(
         'filter',
         `<i class="${k}" aria-hidden="true"></i>${c.counts[k]} ${marks[k]}`,
         'plain',
         `data-mark="${k}"`,
       ),
     )
     .join('')}</div></div>
   <div class="two cards">${card(a, 'A', b)}${card(b, 'B', a)}</div>
   <div class="sources">${diffPanel(a, b, c)}${c.changes.rows ? `<details><summary>Training row changes</summary><p>A · ${a.rowIds.join(', ')}</p><p>B · ${b.rowIds.join(', ')}</p></details>` : ''}</div>
   <div class="pairActions">${button('inspect', icon('scan') + 'Inspect errors') + button('project', 'Plot measurements')}${r.final ? button('home', 'Back to survey', 'primary') : button('selectrun', 'Select ' + runName(b) + icon('arrow'), 'primary', `data-n="${b.id}"`)}</div></div>` +
        question,
    )
    if (focus) $(focus)?.focus({ preventScroll: true })
    const update = () => {
      $$('[data-mode]').forEach((el) => el.setAttribute('aria-pressed', mode === el.dataset.mode))
      $$('#page .filters [data-mark]').forEach((el) =>
        el.setAttribute('aria-pressed', filter === el.dataset.mark),
      )
      const points = c.locations
        .filter((z) => !filter || z.change === filter)
        .sort((u, v) => Number(v.change === 'stillCorrect') - Number(u.change === 'stillCorrect'))
      plotPoints(
        $('#versus'),
        points.map((z) => ({
          ...z,
          mark: mode === 'changes' ? z.change : z[mode],
          wrong: mode !== 'changes' && z.truth !== z[mode],
        })),
        `${mode}, ${points.length} validation locations`,
      )
    }
    update()
    $('#sideA').onchange = (e) => {
      a = versionOf(e.target.value)
      filter = ''
      draw('#sideA')
    }
    $('#sideB').onchange = (e) => {
      b = versionOf(e.target.value)
      filter = ''
      draw('#sideB')
    }
    page.onclick = (e) => {
      const t = e.target.closest('button')
      if (!t) return
      const { do: op, n, mark, mode: choice } = t.dataset
      if (op === 'swap') {
        ;[a, b] = [b, a]
        filter = ''
        draw('[data-do=swap]')
      }
      if (op === 'mode') {
        mode = choice
        update()
      }
      if (op === 'filter') {
        filter = mark === filter ? '' : mark
        update()
      }
      if (op === 'inspect') {
        show(
          'Validation locations',
          `<p class="compare-rows">${filter ? marks[filter] : 'All changes'} · ${runName(a)} versus ${runName(b)}</p>` +
            table(
              ['Location', 'True class', 'A', 'B', 'Change'],
              c.locations
                .filter((z) => !filter || z.change === filter)
                .map((z) => [z.id, d.labels[z.truth], d.labels[z.a], d.labels[z.b], marks[z.change]]),
            ),
          true,
        )
        const visible = c.locations.filter((z) => !filter || z.change === filter)
        $$('#modal tbody tr').forEach((el, i) => (el.dataset.mark = visible[i].change))
      }
      if (op === 'moreLines') {
        $('.source').outerHTML = diffPanel(a, b, c, true)
        $('.source').open = true
      }
      if (op === 'project') LREvidence.plot(b, a)
      if (op === 'answer') {
        const ok = +n === q.answer
        text('.answer', (ok ? 'Correct. ' : 'Check both class counts. ') + q.explanation)
      }
    }
  }
  draw()
}
function deploymentReceipt(v, p) {
  const extra = p.spent - v.cost
  const later = extra ? ` Later purchases added ${credit(extra)} to this attempt.` : ''
  return `<p>Data for ${runName(v)} cost ${credit(v.cost)}.${later} The run needs <b>${p.load} power unit${p.load === 1 ? '' : 's'}</b>. You have ${p.cap} onboard.${p.rent ? ' Each extra unit costs 1 credit.' : ''}</p>
   <div class="record">
    <div><small>All data</small>${p.spent} cr</div>
    <div><small>Power rental</small>${p.rent} cr</div>
    <div><small>Total</small>${p.total} / 12 cr</div>
   </div>`
}
function insufficientPower(v, p) {
  const branch = p.spent > v.cost && v.cost + p.rent <= 12
  const other = r.runs.some((run) => run !== v && runBudget(run).ok)
  show(
    `${credit(-p.left)} short for ${runName(v)}`,
    deploymentReceipt(v, p) +
      `<p>You have ${credit(r.cash)} left. Your test is still open and no rental was charged.</p>` +
      (branch
        ? `<p>Branch from ${runName(v)} to keep its data and skip the later purchases. That frees up ${credit(p.spent - v.cost)} for power.</p>`
        : `<p>Try a model that uses less power${other ? ', select a saved run that fits' : ''} or start again with fewer purchases.</p>`) +
      acts(
        button('models', 'Choose a model', branch ? '' : 'primary'),
        branch ? button('fork', 'Branch from ' + runName(v), 'primary', `data-n="${v.id}"`) : '',
        other ? button('history', 'Run history') : '',
      ) +
      acts(button('restart', 'New attempt'), closeBtn('Keep editing')),
  )
}
function confirmTest() {
  if (r.final) return restart()
  const v = active()
  if (!v || job) return
  const p = runBudget(v)
  if (!p.ok) return insufficientPower(v, p)
  show(
    `Test ${runName(v)} on 300 new locations?`,
    deploymentReceipt(v, p) +
      `<div class="panel receipt"><b>${runSource(v)} · ${rowCount(v)} rows · ${fmt(v.score)} validation</b><code>${v.features.join(', ')}</code>${recalls(v)}</div>
       <p>Testing closes the attempt with <b>${credit(p.left)} left</b>. Only these predictions will be tested. Your draft ${store.status(d.id) !== 'saved' ? 'will stay in this tab' : 'will stay saved'}.</p>` +
      acts(
        closeBtn('Keep editing'),
        button(
          'commit',
          p.rent ? `Rent for ${credit(p.rent)} and test` : 'Test ' + runName(v),
          'primary',
          `data-n="${v.id}"`,
        ),
      ),
  )
}
function commit(v) {
  if (!v || v !== active() || r.final || job) return
  const p = runBudget(v)
  if (!p.ok) return insufficientPower(v, p)
  const score = LRModel.evaluate(d.test, v.test).score
  const f = (r.final = Object.freeze({
    num: v.id,
    score,
    spent: p.total,
    rent: p.rent,
    used: rowCount(v) - 2,
  }))
  r.cash = p.left
  {
    const record = save.efficiency[d.id],
      old = save.best[d.id]
    if (
      score >= d.target &&
      (!record || f.spent < record.spent || (f.spent === record.spent && f.used < record.used))
    )
      save.efficiency[d.id] = { spent: f.spent, rent: f.rent, used: f.used }
    if (!old || old.score < score || (old.score === score && f.spent < old.spent)) save.best[d.id] = { ...f }
  }
  persist()
  render()
  results()
  tone(score >= d.target ? 690 : 300)
}
const passed = (i) => save.best[levels[i][0]]?.score >= levels[i][3] * 100
const passedCount = () => levels.filter((_, i) => passed(i)).length
const hasReserve = (p) => p.left >= 1 && p.cap - p.load >= 1
function missionReserve(id) {
  // A low-cost pass can earn the bonus even when a different attempt holds the high score.
  return [save.rounds[id], ...(save.archive[id] || [])].some((round) => {
    const f = round?.final
    if (!f || f.rent !== 0 || f.score < Challenges[id].target) return false
    const v = round.runs.find((run) => run.id === f.num)
    return v && hasReserve(Power.plan(id, v, v.code, f.spent))
  })
}
function reserveMessage(v, won) {
  if (r.final.rent === undefined)
    return `<p class="finishReserve">${credit(r.cash)} left. This attempt predates power rentals.</p>`
  const p = runBudget(v)
  const spare = Math.max(0, p.cap - p.load)
  const balance = `${credit(r.cash)} and ${spare} onboard power unit${spare === 1 ? '' : 's'} left`
  if (won && hasReserve(p)) {
    return `<p class="finishReserve good">${icon('trophy')}<span><b>Reserve bonus</b> · ${balance}</span></p>`
  }
  return `<p class="finishReserve"><span><b>${balance}</b> · ${p.rent ? credit(p.rent) + ' spent on rental. ' : ''}Pass with at least one of each to earn the reserve bonus.</span></p>`
}
function finishReport(v, won) {
  const { correct, totals } = LRModel.evaluate(d.test, v.test)
  const subject = {
    mars: 'ice deposits on the survey map',
    ocean: 'reef sites along the passage',
    forest: 'nesting sites near the trail',
    factory: 'defective parts in the shipment',
    lunar: 'unusual bursts in the relay data',
  }[d.id]
  const alarms = totals[0] - correct[0]
  const challenge = alarms
    ? `${safe(lesson.stakes[0])} Can you reduce false alarms while keeping every ${safe(d.labels[1].toLowerCase())} case?`
    : 'Every test case was correct. Can you match that result with fewer credits or less power?'
  // Only the committed run contributes aggregate test counts. For further
  // investigation the journal still opens validation cases exclusively.
  return `<section class="finishReport" aria-label="Field report">
    <h3>Your model found ${correct[1]} of ${totals[1]} ${subject}.</h3>
    ${won ? `<p class="ending">${safe(lesson.ending)}</p>` : ''}
    ${won && correct[1] === totals[1]
      ? `<div class="debrief"><b>0 missed · ${alarms} false alarm${alarms === 1 ? '' : 's'}</b><p>${challenge}</p></div>`
      : runLesson(v, true)}
  </section>`
}
function results() {
  const f = r.final
  if (!f) return
  const v = versionOf(f.num)
  if (!v) return
  const won = f.score >= d.target,
    count = passedCount(),
    all = count === levels.length,
    rec = save.efficiency[d.id]
  const progress = levels.map(([, title], i) =>
    `<i class="${passed(i) ? 'done' : ''}" title="${safe(title)} · ${passed(i) ? 'Passed' : 'Open'}"></i>`,
  ).join('')
  const controls = `<div class="resultActions">${button('restart', icon('reset') + 'New attempt', won ? '' : 'primary')}
   ${won ? button(all ? 'missions' : 'next', (all ? 'Campaign summary' : 'Next mission') + icon('arrow'), 'primary') : button('fork', 'Branch from run', '', `data-n="${v.id}"`)}</div>`
  const best = `Personal best ${fmt(save.best[d.id]?.score ?? f.score)}${rec ? ' · Lowest winning spend ' + credit(rec.spent) : ''}`
  show(
    won ? (all ? 'Campaign complete' : 'Mission passed') : 'Below target',
    `<div class="finalSurvey">
    <div class="finishRoute"><b>${pad(li + 1)} · ${safe(lesson.title)}</b>
      <span><span class="finishSteps" aria-hidden="true">${progress}</span>${count} of ${levels.length} missions passed</span>
    </div>
    <div class="${won ? 'finish' : 'finish retry'}">
      <div class="sv-land" data-terrain="${d.id}" aria-hidden="true"><div></div>${won ? LRAtlas.seal(d.id,true,'result') : ''}</div>
      <div class="finishScore">
        <p>Test balanced accuracy · <span>Goal ${d.target / 100}%</span></p>
        <strong class="big ${won ? 'good' : ''}">${fmt(f.score)}</strong>
        <p>${fmt(v.score)} validation · <span>${delta(f.score - v.score)} points on test</span></p>
      </div>
    </div>
    ${reserveMessage(v, won)}
    ${controls}
    ${finishReport(v, won)}
    ${LRJournal.transfer(v)}
    <details class="scoreDetail" ${won ? '' : 'open'}><summary>Class scores and spending</summary>
     <p class="testedLine">${runName(v)} · ${runSource(v)} · ${rowCount(v)} training rows<br>${runResources(v)}</p>
     <p>Each class counts equally. Validation used ${d.validation.length} cases. The final test used ${d.test.length} different cases.</p>
     ${recalls(v, true)}
     <div class="record"><div><small>Run data</small>${v.cost} cr</div><div><small>All data</small>${f.spent - (f.rent ?? 0)} cr</div><div><small>Power rental</small>${f.rent === undefined ? '—' : f.rent + ' cr'}</div></div>
     <p><b>${credit(f.spent)} spent</b> · ${best}</p>
    </details>` +
      acts(
        button('attempts', 'View attempts'),
        button('history', 'Experiments'),
        button('downloadrun', 'Export run', '', `data-n="${v.id}"`),
      ) +
      acts(
        won ? button('fork', 'Branch from run', '', `data-n="${v.id}"`) : button('missions', 'All missions'),
        closeBtn('Back to survey'),
      ) + '</div>',
    true,
  )
}
function missions() {
  const reserves = levels.map(([id]) => missionReserve(id))
  show(
    passedCount() === 5 ? 'Campaign summary' : 'Missions',
    `<p>${passedCount()} of 5 passed · ${reserves.filter(Boolean).length} of 5 reserve bonuses. Each mission keeps its own draft and budget.</p>` +
      levels
        .map(([id, n, , target], i) => {
          const best = save.best[id],
            cost = save.efficiency[id]
          return button(
            'select',
            `<i class="scene" aria-hidden="true">${passed(i) ? LRAtlas.seal(id,true,'record') : ''}</i><span><b>${pad(i + 1)} · ${n}</b><small>${Lessons[id].concept} · Goal ${target}%${best ? ' · Best ' + fmt(best.score) : ''}</small>
  ${passed(i) ? `<small class="good">Passed${reserves[i] ? ' · Reserve bonus' : ''}${cost ? ' · Lowest winning spend ' + credit(cost.spent) : ''}</small>` : ''}</span>`,
            'missionrow',
            `data-n="${i}" aria-current="${i === li}"`,
          )
        })
        .join(''),
  )
}
