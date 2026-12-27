'use strict'

// Each mission has one open attempt. Archived attempts keep their own budgets,
// draft editor, selected predictions and test state.
function attemptNumber(round = r) {
  return LRStorage.numberOf(round)
}

function restart() {
  if (job) return
  if (store.issue(d.id)) return reviewSave()
  const canKeep = r.code.trim() && r.code !== lesson.starter
  const detail = r.final
    ? 'Your test and your draft stay together.'
    : 'Come back to this draft, its purchases and its runs at any time.'
  show(
    'New attempt',
    `<div class="path-reset">
      <div>${icon('reset')}<b>12 credits</b><span>2 free rows</span><span>Choose a model</span></div>
      <p>Try a different route through ${safe(levels[li][1])}. <b>Attempt ${pad(attemptNumber())}</b> stays in Attempts. ${detail}</p>
      ${canKeep ? '<p>Keep the code in your editor to try it on a different dataset, or start with an empty lab.</p>' : ''}
      ${pathStorageNotice()}
      ${acts(closeBtn(), canKeep ? button('pathKeep', 'Keep editor code') : '', button('pathFresh', 'Start fresh', 'primary'))}
    </div>`,
  )
}

function pathStorageNotice() {
  return store.status(d.id) === 'unavailable'
    ? '<p class="path-warning">Storage is unavailable. These attempts might only last until you close this tab.</p>'
    : ''
}

function pathLabel(v) {
  return v.imported ? 'CSV predictions' : safe(modelLabel(v.code))
}

function pathFeatures(snapshot) {
  const paid = Catalog.sensors(d.id, snapshot)
  return paid.length ? paid.map((s) => safe(s.name)).join(' · ') : 'Coordinates only'
}

function pathRun(round) {
  return round.runs.find((v) => v.id === round.active)
}

function attemptPaths() {
  return [r, ...(save.archive[d.id] || [])]
}

function switchPath(next) {
  if (job) return
  if (!store.activate(d.id, next)) return reviewSave()
  switchTo(li, true)
  say(`Attempt ${attemptNumber()} opened. ${credit(r.cash)} left. ${rowCount(r)} training rows.`)
}

function forkRun(v, round = r) {
  if (job || !v || !round.runs.includes(v)) return
  if (store.issue(d.id)) return reviewSave()
  const id = attemptNumber(round)
  show(
    'Branch from this run?',
    `<div class="path-reset">
      <div>${icon('flask')}<b>Attempt ${pad(id)}</b><span>${runName(v)}</span><span>${fmt(v.score)} validation</span></div>
      <p>Start a new attempt with <b>${credit(12 - v.cost)} left</b>. Only the purchases used by ${runName(v)} carry over. The original attempt stays intact.</p>
      <p><b>${pathLabel(v)}</b> · ${rowCount(v)} rows<br>${pathFeatures(v)}</p>
      <p>${v.imported ? 'The CSV predictions become Run 01. Choose a model to train here.' : 'The code and predictions become Run 01. Change one thing and compare the results.'}</p>
      ${pathStorageNotice()}
      ${acts(closeBtn(), button('pathFork', 'Create branch', 'primary', `data-path="${id}" data-run="${v.id}"`))}
    </div>`,
  )
}

function pathCard(round, all) {
  const current = round === r
  const ref = attemptNumber(round)
  const v = pathRun(round)
  const final = round.final
  const attrs = `data-path="${ref}"`
  const activeText = current ? '<span class="path-current">Current</span>' : ''
  const origin = round.origin
  const canCompare = v && all.some((other) => other !== round && pathRun(other))
  const changed = v && (changedData(round, v) || (!v.imported && round.code !== v.code))
  return `<article class="path-card${current ? ' is-current' : ''}">
    <div class="path-heading">
      <h3>Attempt ${pad(ref)} ${activeText}</h3>
      ${final ? `<strong class="${final.score >= d.target ? 'good' : ''}">${fmt(final.score)} test</strong>` : `<span>${credit(round.cash)} left</span>`}
    </div>
    ${origin ? `<small>From attempt ${pad(origin.attempt)} · Run ${pad(origin.run)}</small>` : ''}
    ${
      v
        ? `<div class="path-summary"><b>${pathLabel(v)}</b> · ${runName(v)} · <b>${fmt(v.score)}</b> validation</div>`
        : `<div class="path-summary"><b>${round.code === lesson.starter ? 'No model selected' : safe(modelLabel(round.code))}</b> · No runs yet</div>`
    }
    <small>${rowCount(v || round)} rows · ${pathFeatures(v || round)} · ${credit(v ? v.cost : 12 - round.cash)} for data${!final || final.rent != null ? ' · ' + Power.plan(d.id, v || round).load + ' power' : ''}</small>
    ${final?.rent ? `<small>Paid ${credit(final.rent)} for extra power · ${credit(final.spent)} total</small>` : ''}
    ${changed ? `<small>Separate draft · ${rowCount(round)} rows · ${credit(12 - round.cash)} spent in total</small>` : ''}
    <div class="path-actions">
      ${current ? button('restart', icon('plus') + 'New attempt', 'primary') : button('pathOpen', final ? 'Review' : 'Open', '', attrs)}
      ${v ? button('pathBranch', 'Branch', 'plain', attrs) : ''}
      ${canCompare ? button('pathCompare', icon('compare') + 'Compare', 'plain', attrs) : ''}
      ${v ? window.LRJournal?.buttonFor(v) || '' : ''}
    </div>
  </article>`
}

function attempts() {
  if (job) return
  const all = attemptPaths()
  const intro =
    all.length === 1
      ? 'Start a new attempt for a fresh budget. Your previous work stays here.'
      : 'Open a previous attempt or branch from its selected run. Each attempt keeps its own credits.'
  show(
    'Attempts',
    `<div class="path-list">
      <p><b>${safe(levels[li][1])}</b> · ${intro}</p>
      ${save.explained?.[d.id] ? '<p>Legacy badge · You answered a comparison question in an earlier version.</p>' : ''}
      ${pathStorageNotice()}
      ${all.map((round) => pathCard(round, all)).join('')}
    </div>`,
  )
}

function pathSelect(id, options, chosen, opposite) {
  const prefix = matchMedia('(max-width: 520px)').matches ? '' : 'Attempt '
  const choices = options
    .map(
      ({ round, run, key }) =>
        `<option value="${key}" ${key === chosen.key ? 'selected' : ''} ${key === opposite.key ? 'disabled' : ''} aria-label="Attempt ${attemptNumber(round)}, run ${run.id}">${prefix}${pad(attemptNumber(round))} · ${runName(run)}</option>`,
    )
    .join('')
  const v = chosen.run
  return `<div class="path-side">
    <select aria-label="${id === 'a' ? 'First' : 'Second'} validation run" data-path-select="${id}">${choices}</select>
    <b>${pathLabel(v)}</b>
    <small>${rowCount(v)} rows · ${v.cost} cr data · ${Power.plan(d.id, v).load} power</small><small>${pathFeatures(v)}</small>
    <strong>${fmt(v.score)}</strong>
  </div>`
}

function pathReport(a, b) {
  // Run IDs start at 01 for each attempt. Qualify them for LRCompare without
  // modifying either immutable receipt.
  const c = LRCompare.compareRuns({ ...a.run, id: a.key }, { ...b.run, id: b.key }, d.validation)
  const change = b.run.cost - a.run.cost
  const cost = change
    ? `${credit(Math.abs(change))} ${change > 0 ? 'more' : 'less'} for data`
    : 'Same data cost'
  const counts = c.counts
  const moved = c.locations.filter((z) => z.change === 'fixed' || z.change === 'new')
  const labels = d.labels.map(safe)
  const differences = moved
    .map(
      (z) =>
        `<li><code>${z.id}</code> ${labels[z.a]} → ${labels[z.b]} <b class="${z.change === 'fixed' ? 'good' : 'path-warning'}">${z.change === 'fixed' ? 'Fixed' : 'New error'}</b></li>`,
    )
    .join('')
  const classes = labels
    .map(
      (name, k) =>
        `<div><span>${name}</span><code>${c.correctA[k]} → ${c.correctB[k]} / ${c.totals[k]}</code></div>`,
    )
    .join('')
  const code = c.changes.code
    ? `<details><summary>Compare Python</summary>${[a, b]
        .map(
          ({ round, run }) =>
            `<small>Attempt ${pad(attemptNumber(round))} · ${runName(run)}</small><pre>${safe(run.code)}</pre>`,
        )
        .join('')}</details>`
    : ''
  const tradeoff =
    c.net[0] * c.net[1] < 0
      ? 'One class gained while the other lost ground. Which mistake would cost the crew more?'
      : ''
  return `<div class="path-report">
    <div class="path-delta"><strong>${delta(c.delta)} percentage points</strong><span>${cost}</span></div>
    <div class="path-grid" aria-hidden="true">${c.locations.map((z) => `<i data-mark="${z.change}"></i>`).join('')}</div>
    <div class="path-key"><span data-mark="fixed">${counts.fixed} fixed</span><span data-mark="new">${counts.new} new errors</span><span data-mark="stillWrong">${counts.stillWrong} still wrong</span><span data-mark="stillCorrect">${counts.stillCorrect} still right</span></div>
    <div class="path-classes">${classes}</div>
    ${moved.length ? `<details><summary>Inspect ${moved.length} changed prediction${moved.length === 1 ? '' : 's'}</summary><ul>${differences}</ul></details>` : ''}
    ${code}
    <p>${safe(c.note)} ${tradeoff}</p>
  </div>`
}

function comparePaths(first) {
  const all = attemptPaths().filter(pathRun)
  const second = all.find((o) => o !== first)
  if (!second || !pathRun(first)) return
  const options = all.flatMap((round) =>
    [...round.runs].reverse().map((run) => ({
      round,
      run,
      key: attemptNumber(round) + '-' + run.id,
    })),
  )
  const selected = (round) => options.find((o) => o.round === round && o.run === pathRun(round))
  let a = selected(first)
  let b = selected(second)
  if (first === r) [a, b] = [b, a]
  show(
    'Compare attempts',
    `<div class="path-compare">
       <div class="path-topline">${button('attempts', '‹ Attempts', 'plain')}<span>100 validation cases</span></div>
       <div class="path-pair"></div>
       <div class="path-result" aria-live="polite"></div>
     </div>`,
    true,
  )
  const pair = modal.querySelector('.path-pair')
  function draw() {
    pair.innerHTML = pathSelect('a', options, a, b) + pathSelect('b', options, b, a)
    modal.querySelector('.path-result').innerHTML = pathReport(a, b)
  }
  pair.addEventListener('change', (event) => {
    const side = event.target.dataset.pathSelect
    const item = options.find((o) => o.key === event.target.value)
    if (!item || !side) return
    if (side === 'a') a = item
    else b = item
    draw()
    pair.querySelector(`[data-path-select="${side}"]`).focus({ preventScroll: true })
  })
  draw()
}

document.addEventListener('click', (event) => {
  const el = event.target.closest('#modal [data-do^="path"]')
  if (!el || el.disabled || job) return
  const op = el.dataset.do
  if (op === 'pathFresh' || op === 'pathKeep') {
    return switchPath(fresh(op === 'pathKeep' ? r.code : lesson.starter))
  }
  const round = attemptPaths().find((v) => attemptNumber(v) === Number(el.dataset.path))
  if (!round) return
  if (op === 'pathOpen') return switchPath(round)
  if (op === 'pathBranch') return forkRun(pathRun(round), round)
  if (op === 'pathCompare') return comparePaths(round)
  if (op === 'pathFork') {
    const v = round.runs.find((item) => item.id === Number(el.dataset.run))
    if (!v) return
    switchPath({
      ...fresh(v.imported ? lesson.starter : v.code),
      ...purchase(v),
      cash: 12 - v.cost,
      active: 1,
      total: 1,
      runs: [Object.freeze({ ...v, id: 1, num: 1 })],
      ...window.LRJournal?.branch(round, v),
      origin: { attempt: attemptNumber(round), run: v.id },
    })
  }
})
