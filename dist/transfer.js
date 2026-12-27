// The attempt lives only in this page. Only the two readings for each unseen
// case travel to the worker. All text entered by the learner stays local.
;(function () {
  'use strict'
  const dialog = document.querySelector('#lrTransfer')
  const find = selector => dialog.querySelector(selector)
  const forms = {
    A: { name: 'Parcel depot', axes: ['Mass', 'Volume'], labels: ['East', 'West'],
      task: 'Route each parcel to the East or West belt.' },
    B: { name: 'Fabric mill', axes: ['Stretch', 'Thickness'], labels: ['Cut', 'Roll'],
      task: 'Send each fabric batch to the Cut or Roll station.' },
  }
  let attempt, ticket, previousSeed
  const pair = run => attempt.samples[run.sample].name + ' · ' + FieldModels[run.model].name
  const mark = y => '<i aria-hidden="true" class="tr-m' + y + '"></i>'

  // Repeatable, independent streams keep names and order unrelated to which
  // sample contains which points. A form and seed reproduce the whole split.
  function stream(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0
      let n = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      n ^= n + Math.imul(n ^ (n >>> 7), 61 | n)
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296
    }
  }
  function shuffle(items, random) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      const tmp = items[i]
      items[i] = items[j]
      items[j] = tmp
    }
    return items
  }
  function generate(form, seed) {
    const key = Number(seed) + (form === 'B' ? 1000000 : 0)
    const random = stream(key)
    const lo = .26 + random() * .07, hi = .61 + random() * .10, edge = .4 + random() * .2
    const seen = new Set()
    // Same seed on the other form matches the pattern family, but rotates
    // the axes and draws fresh thresholds, training samples and evaluation cases.
    const sloping = stream(Number(seed) ^ 0x8113)() < .5
    function point(col = 0, row = 0, size = 1) {
      let u, v
      do {
        u = Math.floor(10000 * (col + random()) / size)
        v = Math.floor(10000 * (row + random()) / size)
      } while (seen.has(10000 * u + v))
      seen.add(10000 * u + v)
      const label = Number(sloping ? u + v < (lo + hi + .04) * 10000 :
        u < lo * 10000 || (u >= hi * 10000 && v >= edge * 10000))
      return form === 'A' ? [u / 10000, v / 10000, label] : [(9999 - v) / 10000, u / 10000, label]
    }
    function grid(size, columns, repeats) {
      const rows = []
      for (let i = 0; i < repeats * columns * size; i++)
        rows.push(point(i % columns, Math.floor(i / columns) % size, size))
      return shuffle(rows, random)
    }
    const validation = grid(10, 10, 1)
    // Sometimes two surveys cover every cell. One still puts five times
    // as many readings in one half. Coverage alone cannot tell them apart.
    const full = grid(4, 4, 3)
    const partial = stream(Number(seed) ^ 1035)() < .5
      ? shuffle([...grid(4, 4, 1),...grid(4, 2, 4)], random)
      : grid(4, 2, 6)
    const uneven = []
    for (const target of [0, 1]) {
      const limit = target ? 48 : 44
      while (uneven.length < limit) {
        const row = point()
        if (row[2] === target) uneven.push(row)
      }
    }
    const sets = shuffle([full, partial, shuffle(uneven, random)], stream(key ^ 0x1af836d))
    const names = shuffle(['Birch', 'Cove', 'Reed'], stream(key ^ 0x500d11))
    const samples = sets.map((rows, i) => ({
      name: names[i], rows,
      counts: [0, 1].map(y => rows.filter(row => row[2] === y).length),
      cells: new Set(rows.map(([x, y]) => Math.floor(x * 4) + 4 * Math.floor(y * 4))).size,
    }))
    // Draw the second grid last to preserve every existing seed. point() shares
    // its duplicate guard with all three training samples and the first grid.
    const fresh = grid(10, 10, 1)
    return { ...forms[form], form, seed, samples, validation, fresh, runs: [] }
  }

  function focusOn(element) {
    element.focus({ preventScroll: true })
    element.scrollIntoView({ block: 'nearest' })
  }
  function welcome() {
    attempt = null
    dialog.removeAttribute('data-active')
    dialog.innerHTML = `
      <div class="tr-head"><h2 id="transferTitle" tabindex="-1">Transfer check</h2>
        <button data-tr-close>Close</button></div>
      <form id="trStart" autocomplete="off">
        <p>Compare three samples. Predict an error, train twice on the same task and change one thing. Defend either choice for a teacher to review.</p>
        <p>Both runs use the same 100 cases. After deciding, you can check your choice once on 100 separate cases.</p>
        <div class="tr-seed"><div><label for="trSeed">Replay seed <span>· optional</span></label>
          <input id="trSeed" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="6 digits" aria-describedby="trSeedHelp">
          <small id="trSeedHelp">Leave blank for new data. The same form and seed repeat all cases.</small></div>
          <div><label for="trCode">Class code <span>· optional</span></label>
          <input id="trCode" maxlength="12" pattern="(?:[A-Za-z0-9_]|-){1,12}" aria-describedby="trCodeHelp" spellcheck="false">
          <small id="trCodeHelp">Use an assigned code, no names. Letters, digits, _ or - only.</small></div></div>
        ${Object.entries(forms).map(([id, form]) => `<div class="tr-choice">
          <div><h3>${form.name}</h3>${form.axes.join(' × ')}</div>
          <button class="tr-action" name="variant" value="${id}">Start ${id} ${icon('arrow')}</button>
        </div>`).join('')}
        <small>Simulated data · No campaign costs or scores. Reloading clears your work.</small>
      </form>`
    dialog.scrollTop = 0
    if (dialog.open) focusOn(find('#transferTitle'))
  }
  function start(form, replay) {
    let seed = replay
    if (!seed) {
      do seed = String(Math.floor(Math.random() * 900000) + 100000)
      while (seed === previousSeed)
    }
    previousSeed = seed
    attempt = generate(form, seed)
    attempt.code = find('#trCode').value
    dialog.setAttribute('data-active', '')
    dialog.innerHTML = `
      <div class="tr-head">
        <div><small>Transfer check · Form ${form} · Seed ${seed}</small>
          <h2 id="transferTitle" tabindex="-1">${attempt.name}</h2></div>
        <button data-tr-close>Close</button>
      </div>
      <p class="tr-intro">${attempt.task} Both readings range from 0 to 1. Each class counts equally.</p>
      <div class="tr-work">
        <div class="tr-explore">
          <div class="tr-tools"><h3>Training samples</h3>
            <div role="group" aria-label="Sample view"><button data-tr-view="plot" aria-pressed="true">Plot</button>
            <button data-tr-view="rows" aria-pressed="false">Rows</button></div></div>
          <div class="tr-samples" role="group" aria-label="Inspect a sample">
            ${attempt.samples.map((s, i) => `<button data-tr-sample="${i}">${s.name}</button>`).join('')}
          </div>
          <div id="trCounts" aria-live="polite"></div><div id="trChart"></div>
          <small>48 labeled examples per sample. All three use the same axes and grid.</small>
        </div>
        <div id="trRecord"></div>
      </div>
      <div class="tr-foot"><small>Simulated data · Close to pause. Reloading clears your work.</small>
        <button id="trNew">New attempt</button></div>
      <div id="trReset" hidden><p>Starting over clears this attempt, including your writing and results.</p>
        <button id="trKeep">Keep working</button> <button id="trDiscard">Discard attempt</button></div>`
    inspect(0, 'plot')
    renderRecord()
    dialog.scrollTop = 0
    focusOn(find('#transferTitle'))
  }

  function inspect(index, view) {
    const { axes, labels, samples } = attempt
    const sample = samples[index]
    dialog.querySelectorAll('[data-tr-sample]').forEach(b =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.trSample) === index)))
    dialog.querySelectorAll('[data-tr-view]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.trView === view)))
    find('#trCounts').innerHTML = labels.map((name, i) =>
      `<span>${mark(i)} ${sample.counts[i]} ${name}</span>`).join('') + `<span>${sample.cells}/16 cells covered</span>`
    const chart = find('#trChart')
    if (view === 'rows') {
      chart.innerHTML = `<div class="tr-rows" tabindex="0" role="region" aria-label="${sample.name} readings">
        <table><thead><tr><th>#</th><th>${axes[0]}</th><th>${axes[1]}</th><th>Label</th></tr></thead>
        <tbody>${sample.rows.map(([x,y,c],i) =>
          `<tr><td>${i+1}</td><td>${x.toFixed(4)}</td><td>${y.toFixed(4)}</td><td>${mark(c)} ${labels[c]}</td></tr>`).join('')}</tbody></table>
        </div>`
      return
    }
    chart.innerHTML = `<svg viewBox="0 0 400 320" role="img"
      aria-label="${sample.name}. ${axes[1]} against ${axes[0]}, both from zero to one. Switch to Rows for all readings.">
      <g transform="translate(60 14)">
        ${[0,.25,.5,.75,1].map(k => `
          <path stroke="#b6c6b9" d="M${k*320} 0v256M0 ${256-k*256}h320"/>
          <text x="${k*320}" y="277">${k}</text>
          <text x="-8" y="${261-k*256}" text-anchor="end">${k}</text>`).join('')}
        <text x="160" y="300" class="tr-axis">${axes[0]}</text>
        <text transform="translate(-45 128) rotate(-90)" class="tr-axis">${axes[1]}</text>
        ${sample.rows.map(([x,y,c],i) => `<g transform="translate(${320*x} ${256*(1-y)})" stroke="#fffefa" stroke-width="1.5">
          <title>${i+1} · ${axes[0]} ${x.toFixed(4)} · ${axes[1]} ${y.toFixed(4)} · ${labels[c]}</title>
          ${c ? '<path d="M0 -7L7 0 0 7 -7 0Z" fill="#00736f"/>' : '<circle r="5.6" fill="#b54720"/>'}</g>`).join('')}
      </g></svg>`
  }

  const prompt = (id, label, rows = 2) => `
    <label for="${id}">${label}</label>
    <textarea id="${id}" rows="${rows}" required maxlength="1600"></textarea>`
  function options(id, label, items) {
    return `<label for="${id}">${label}</label><select required id="${id}">
      <option value="">Choose…</option>${items.map((s, i) => `<option value="${i}">${s}</option>`).join('')}</select>`
  }
  function alternatives(first) {
    const pairs = []
    attempt.samples.forEach((s, sample) => {
      if (sample !== first.sample) pairs.push({sample, model: first.model})
    })
    FieldModels.forEach((m, model) => {
      if (model !== first.model) pairs.push({sample: first.sample, model})
    })
    return pairs
  }
  function caseTable() {
    const { runs, validation, axes, labels } = attempt
    if (runs.length !== 2) return ''
    return `<details id="trCases"><summary>Inspect all 100 validation cases</summary>
      <small>X = ${axes[0]} · Y = ${axes[1]}. Underlined predictions are mistakes.</small>
      <div id="trCaseRows" role="region" aria-label="Validation cases for both runs" tabindex="0">
        <table aria-label="Actual classes and predictions">
          <thead><tr><th scope="col">Case</th>
            <th scope="col" aria-label="${axes[0]}">X</th><th scope="col" aria-label="${axes[1]}">Y</th>
            <th scope="col">Actual</th><th scope="col">Run 1</th><th scope="col">Run 2</th>
          </tr></thead>
          <tbody>${validation.map(([x,y,actual],i) =>
            `<tr><th scope="row">V${String(i+1).padStart(3,'0')}</th>
              <td>${x.toFixed(4)}</td><td>${y.toFixed(4)}</td><td>${labels[actual]}</td>
              ${runs.map(({val}) => val[i] === actual ? `<td>${labels[actual]}</td>` :
                `<td class="tr-error" aria-label="${labels[val[i]]}, incorrect">${labels[val[i]]}</td>`).join('')}
            </tr>`).join('')}</tbody>
        </table>
      </div>
    </details>`
  }
  function results() {
    const { runs, labels } = attempt
    if (!runs.length) return ''
    return `<div id="trResults" tabindex="-1" role="region" aria-label="Validation results">
      <h3>Validation · 100 cases</h3>
      ${runs.map((run, i) => `<div class="tr-run"><b>Run ${i+1} · ${pair(run)}</b>
        <div class="tr-scores"><span><strong data-tr-score>${fmt(run.score)}</strong>Balanced accuracy</span>
          ${labels.map((label,j) => `<span><strong data-tr-class="${j}">${run.correct[j]} / ${run.totals[j]}</strong>${label} correct</span>`).join('')}
        </div></div>`).join('')}
      ${runs.length === 2 ? `<p>Same cases · ${runs[1].fixed} errors fixed · ${runs[1].added} new errors</p>` : ''}
    </div>
    ${caseTable()}
    <details class="tr-notes"><summary>Review your predictions</summary>
      <p><b>Sample risk</b> · ${safe(runs[0].risk)}</p>
      <p><b>Pattern and model</b> · ${safe(runs[0].pattern)}</p>
      ${runs.map((r,i) => `<p><b>Before run ${i+1}</b> · ${safe(r.prediction)}</p>`).join('')}
    </details>`
  }
  function renderRecord() {
    const { runs, samples } = attempt
    let fields, action
    if (!runs.length) {
      fields = `<h3>1 · Make a prediction</h3><div class="tr-pair">
        <div>${options('trSample', 'Training sample', samples.map(s => s.name))}</div>
        <div>${options('trModel', 'Model', FieldModels.map(m => m.name))}</div></div>
        ${prompt('trRisk', 'Compare two samples. What risk do you see in the data?')}
        ${prompt('trPattern', 'What pattern do you see? Why might your model fit it?')}
        ${prompt('trPrediction', 'Predict the result for each class. Why?')}
        <small>This locks your choices and reasoning for run 1.</small>`
      action = 'Commit &amp; train'
    } else if (runs.length === 1) {
      fields = `<h3>2 · Change one thing</h3>
        ${options('trChange', 'Choose a new pair for the same cases', alternatives(runs[0]).map(pair))}
        ${prompt('trPrediction', 'What changed and what stayed fixed? Predict the effect on each class and explain why.', 3)}
        <small>Both runs use the same 100 validation cases.</small>`
      action = 'Train once more'
    } else {
      fields = `<h3>3 · Defend your choice</h3>
        ${options('trFinal', 'Which pair would you use?', runs.map((r,i) => 'Run ' + (i+1) + ' · ' + pair(r)))}
        ${prompt('trDefense', 'Compare class counts. Did your prediction hold? Defend your choice and name a remaining risk. Cite a mistake by case ID, or a risky case if your run was perfect.', 4)}
        <small id="trCheckHelp">Download your reasoning now, or lock it first to include a check on separate cases. One check per attempt.</small>`
      action = 'Download report'
    }
    find('#trRecord').innerHTML = results() + `
      <form id="trWork" autocomplete="off">
        <fieldset>${fields}</fieldset>
        ${runs.length === 2 ? `<button id="trCheck" type="submit">Lock &amp; check 100 fresh cases</button>
          <section id="trFresh" aria-label="Fresh check" tabindex="-1" hidden></section>` : ''}
        <button id="trSubmit" class="tr-action">${action} ${icon(runs.length === 2 ? 'download' : 'arrow')}</button>
        <button type="button" id="trCancel" hidden>Cancel training</button>
        <p id="trStatus" role="status"></p>
      </form>`
    if (runs.length) {
      find('#trResults').focus({ preventScroll: true })
      find('#trResults').scrollIntoView({ block: 'start' })
    }
  }

  function busy(value, message) {
    find('#trSubmit').hidden = value
    if (find('#trCheck')) find('#trCheck').hidden = value || !!attempt.checked
    find('#trCancel').hidden = !value
    find('#trWork fieldset').disabled = value || !!attempt.checked
    find('#trNew').disabled = value
    find('#trReset').hidden = true
    find('#trStatus').textContent = message
    if (dialog.open) focusOn(find(value ? '#trCancel' : '#trSubmit'))
  }
  function cancel() {
    if (!ticket) return
    const old = ticket
    ticket = null
    cancelPractice(old)
    busy(false, 'Cancelled. Your draft is still here.')
  }
  function showCheck() {
    const { labels, runs, checked } = attempt
    const run = runs[checked.choice]
    inspect(run.sample, find('[data-tr-view][aria-pressed=true]').dataset.trView)
    const panel = find('#trFresh')
    find('#trCheckHelp').hidden = true
    panel.innerHTML = `<h3>Fresh check · 100 separate cases</h3>
      <p>Run ${checked.choice+1} · ${pair(run)}</p>
      <table><thead><tr><th>Measure</th><th>Validation</th><th>Fresh</th></tr></thead>
      <tbody>${labels.map((label,j) => `<tr><th scope="row">${label} correct</th>
        <td>${run.correct[j]} / ${run.totals[j]}</td>
        <td data-fresh-class="${j}">${checked.correct[j]} / ${checked.totals[j]}</td></tr>`).join('')}
        <tr><th scope="row">Balanced accuracy</th><td>${fmt(run.score)}</td>
        <td data-fresh-score>${fmt(checked.score)}</td></tr></tbody></table>
      <small>Same training sample and model, new cases. Compare fractions because the class sizes can change. Does your reasoning still hold?</small>`
    panel.hidden = false
    focusOn(panel)
  }
  async function fit(run, decision) {
    if (ticket) return
    if (job) {
      find('#trStatus').textContent = 'Finish or cancel the other training job first.'
      return
    }
    const { axes, samples, runs } = attempt
    const validation = decision ? attempt.fresh : attempt.validation
    const inputs = ticket = {
      features: axes.map(x => x.toLowerCase()), train: samples[run.sample].rows,
      validation: validation.map(([x,y]) => [x,y]),
    }
    busy(true, state === 'ready' ? 'Training on 48 examples…' : 'Starting Python on this device…')
    try {
      const { val } = await new Promise((resolve, reject) => {
        startJob(FieldModels[run.model].code, {pack:0, mask:0, channels:0},
          { demoInputs:inputs, resolve, reject })
      })
      if (ticket !== inputs) return
      if (!Array.isArray(val) || val.length !== 100 || val.some(x => x !== 0 && x !== 1))
        throw Error('Incomplete predictions. Please retry.')
      const score = LRModel.evaluate(validation, val)
      if (decision) {
        attempt.checked = { ...decision, ...score }
        ticket = null
        busy(false, 'Choice and reasoning locked. Your report includes both sets of results.')
        return showCheck()
      }
      if (runs[0]) {
        run.fixed = run.added = 0
        val.forEach((prediction, i) => {
          if (prediction !== runs[0].val[i]) run[prediction === validation[i][2] ? 'fixed' : 'added']++
        })
      }
      runs.push({ ...run, ...score, val })
      ticket = null
      find('#trNew').disabled = false
      renderRecord()
    } catch (error) {
      if (ticket === inputs) {
        ticket = null
        busy(false, error.message || 'Training failed. Please retry.')
      }
    }
  }

  function report(choice, defense) {
    const { form, name, seed, labels, axes, runs, samples } = attempt
    const lines = [
      'LabelRush · Transfer check · Form ' + form + ' · ' + name,
      'Seed ' + seed + ' · Simulated data · ' + axes.join(' × ') + ' · Scales 0 to 1',
      'Each sample has 48 rows. Both runs use the same 100 validation cases.',
      'Balanced accuracy is the average of the two class recalls.',
      '', 'TRAINING SAMPLES',
      ...samples.map(s => [s.name, ...labels.map((l,i) => s.counts[i] + ' ' + l), s.cells + '/16 cells covered'].join(' · ')),
      '', 'BEFORE RUN 1 · ' + pair(runs[0]),
      'Sample comparison and risk', runs[0].risk, 'Pattern and model', runs[0].pattern,
    ]
    runs.forEach((r, i) => {
      if (i) lines.push('', 'BEFORE RUN 2 · ' + pair(r),
        r.sample === runs[0].sample ? 'Changed model only' : 'Changed training sample only')
      lines.push('Prediction', r.prediction, '', 'RUN ' + (i+1) + ' · ' + pair(r),
        fmt(r.score) + ' balanced accuracy',
        ...labels.map((l,j) => l + ' · ' + r.correct[j] + ' / ' + r.totals[j] + ' correct'))
    })
    lines.push('Same cases · ' + runs[1].fixed + ' errors fixed · ' + runs[1].added + ' new errors',
      '', 'FINAL CHOICE · Run ' + (choice + 1) + ' · ' + pair(runs[choice]), defense,
      '', 'For human review. Explanations have not been graded.')
    const { code, checked } = attempt
    if (code || checked) lines.push('')
    if (code) lines.push('Class code · ' + code)
    if (checked) lines.push('FRESH CHECK · Run ' + (choice + 1) + ' · ' + pair(runs[choice]),
      '100 separate cases · Choice and defense locked before this check.',
      fmt(checked.score) + ' balanced accuracy',
      ...labels.map((l,j) => l + ' · ' + checked.correct[j] + ' / ' + checked.totals[j] + ' correct'))
    sendFile(new Blob([lines.join('\n') + '\n'], {type:'text/plain;charset=utf-8'}),
      'LabelRush-transfer-' + form + '-' + seed + (code ? '-' + code : '') + '.txt')
    find('#trStatus').textContent = 'Report prepared. Check your downloads.'
  }
  dialog.addEventListener('submit', event => {
    event.preventDefault()
    if (ticket) return
    if (event.target.id === 'trStart') return start(event.submitter.value, find('#trSeed').value)
    if (attempt.checked) {
      if (event.submitter?.id === 'trSubmit') report(attempt.checked.choice, attempt.checked.defense)
      return
    }
    for (const field of dialog.querySelectorAll('textarea')) {
      if (!field.value.trim()) {
        field.setCustomValidity('Write your response before continuing.')
        field.reportValidity()
        return
      }
    }
    const { runs } = attempt
    if (runs.length === 2) {
      const choice = +find('#trFinal').value, defense = find('#trDefense').value.trim()
      if (event.submitter?.id === 'trCheck') return fit(runs[choice], { choice, defense })
      return report(choice, defense)
    }
    const selection = runs.length ? alternatives(runs[0])[+find('#trChange').value] : {
      sample: +find('#trSample').value, model: +find('#trModel').value,
      risk: find('#trRisk').value.trim(), pattern: find('#trPattern').value.trim(),
    }
    fit({ ...selection, prediction: find('#trPrediction').value.trim() })
  })
  dialog.addEventListener('input', e => e.target.setCustomValidity(''))
  dialog.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) return
    if (button.hasAttribute('data-tr-close')) {
      cancel()
      return dialog.close()
    }
    if (button.id === 'trCancel') return cancel()
    if (button.id === 'trNew') {
      find('#trReset').hidden = false
      return focusOn(find('#trKeep'))
    }
    if (button.id === 'trKeep') {
      find('#trReset').hidden = true
      return focusOn(find('#trNew'))
    }
    if (button.id === 'trDiscard' && !ticket) return welcome()
    const { trSample, trView } = button.dataset
    if (trSample != null || trView) {
      inspect(+(trSample ?? find('[data-tr-sample][aria-pressed=true]').dataset.trSample),
        trView || find('[data-tr-view][aria-pressed=true]').dataset.trView)
    }
  })
  dialog.addEventListener('keydown', e => { if (e.key === 'Escape') e.stopPropagation() })
  dialog.addEventListener('cancel', cancel)
  dialog.addEventListener('close', () => { if (!dialog.open) cancel() })
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-transfer]') || dialog.open) return
    e.preventDefault()
    if (!dialog.firstElementChild) welcome()
    dialog.showModal()
    find('#transferTitle').focus({ preventScroll: true })
  })
})()
