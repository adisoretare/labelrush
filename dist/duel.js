/* Budget duel. A practice job only receives the 100 validation inputs.
 * No practice result, prediction or purchase is written to a mission. */
const duel = (() => {
  const { plans, variants } = BudgetPractice
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n)
  let rounds, running, failure
  const winner = (row) => {
    const [, a, b] = row.results
    return a.score === b.score ? 'tie' : a.score > b.score ? 'A' : 'B'
  }
  const decision = (row) => {
    const [, a, b] = row.results
    const n = a.correct[1] - b.correct[1]
    const prediction = row.guess ? 'You picked ' + row.guess + '. ' : ''
    if (!n) return prediction + 'Both plans found the same number of anomalies.'
    return prediction + (n > 0 ? 'A' : 'B') + ' found ' + Math.abs(n) +
      (Math.abs(n) === 1 ? ' more anomaly.' : ' more anomalies.')
  }
  const buttonFor = (action, label, cls = '') =>
    `<button type="button" class="${cls}" data-duel="${action}">${label}</button>`

  function setup(row, index) {
    const strategy = index === 0
      ? 'This model checks the two closest examples. Adding a measurement can change which examples count as neighbors.'
      : 'This model splits the sites into groups by asking a series of yes-or-no questions. A new measurement gives it another possible question.'
    return `<section class="panel duel-setup" aria-labelledby="duel-model">
      <div>
        <div class="duel-meta">Model ${index + 1} of 2</div>
        <h2 id="duel-model" tabindex="-1">${icon('chip')}${row.name}</h2>
        <p>${strategy}</p>
        <p><b>Control run</b> · 50 paid rows, two free rows and only coordinates. We’ll test all three plans on the same 100 validation sites.</p>
        <details class="duel-python" ${matchMedia('(min-width: 851px)').matches ? 'open' : ''}>
          <summary>Python for all three runs</summary>
          <pre tabindex="0" aria-label="Fixed Python for all three runs"><code>${safe(row.code)}</code></pre>
        </details>
      </div>
      <div>
        <fieldset ${row.started ? 'disabled' : ''}>
          <legend>Which plan will find more anomalies?</legend>
          ${plans
            .slice(1)
            .map(
              ({ key, title, features, fee }) => `
            <label>
              <input type="radio" name="duel-guess" value="${key}" ${row.guess === key ? 'checked' : ''}>
              <span><b>${key} · ${title}</b><small>${features} · ${fee} credits total</small></span>
              ${icon(key === 'A' ? 'layers' : 'scan')}
            </label>`,
            )
            .join('')}
          <label class="duel-skip"><input type="radio" name="duel-guess" value="" ${!row.guess ? 'checked' : ''}> Skip prediction</label>
        </fieldset>
        <div id="duel-progress" role="status">${failure ? safe(failure) : ''}</div>
        <div id="duel-action">${buttonFor('run', icon('play') + (row.started ? 'Retry ' + plans[row.results.length].key : 'Run all three · Free'), 'primary')}</div>
      </div>
    </section>`
  }

  function resultCell(row, result, i) {
    const plan = plans[i]
    const best = winner(row)
    const wins = i > 0 && (best === 'tie' || best === plan.key)
    const change = result.correct[1] - row.results[0].correct[1]
    return `<td role="cell">
      <div class="duel-mobile">${plan.key} · ${plan.title} · ${plan.fee} cr<code>${plan.features}</code></div>
      <div class="duel-cell${wins ? ' duel-best' : ''}">
        <strong>${fmt(result.score)}${wins ? `<span class="sr">${best === 'tie' ? 'Tied' : 'Best plan'}</span>${icon('check')}` : ''}</strong>
        <div class="accuracyMeter" aria-hidden="true" style="--score:${result.score / 100}%"></div>
        <span>${result.correct[1]} of ${result.totals[1]} anomalies found${i ? ` <b aria-label="${signed(change)} compared with control">(${signed(change)})</b>` : ''}</span>
      </div>
    </td>`
  }

  function results(done) {
    if (!done.length) return ''
    return `<div class="panel duel-board"><table role="table" aria-label="Balanced accuracy and anomalies found against each control">
      <caption>Checks mark the better plan by balanced accuracy. Counts in parentheses show the change from the control.</caption>
      <thead role="rowgroup"><tr role="row">
        <th role="columnheader" scope="col"><div class="duel-meta">Model</div><h2>Prediction</h2><small>Same model across each row</small></th>
        ${plans
          .map(
            ({ key, title, fee, features }) => `<th role="columnheader" scope="col">
          <div class="duel-meta">${key} &nbsp; / &nbsp; ${fee} cr</div><h2>${title}</h2><code>${features}</code></th>`,
          )
          .join('')}
      </tr></thead>
      <tbody role="rowgroup">${done
        .map(
          (row) => `<tr role="row">
        <th role="rowheader" scope="row"><h3>${row.name}</h3><small class="duel-forecast">${decision(row)}</small></th>
        ${row.results.map((result, i) => resultCell(row, result, i)).join('')}
      </tr>`,
        )
        .join('')}</tbody>
    </table></div>`
  }

  function conclusion() {
    const [knn, tree] = rounds
    const verdict = (row, model) =>
      winner(row) === 'tie'
        ? 'Both plans tied for ' + model
        : (winner(row) === 'A' ? 'More rows' : 'Gravity') + ' helped ' + model
    const [control, , gravity] = tree.results
    const anomalies = gravity.correct[1] - control.correct[1]
    const quiet = gravity.correct[0] - control.correct[0]
    const q =
      quiet === 0
        ? 'kept ' + gravity.correct[0] + ' of ' + gravity.totals[0] + ' quiet sites correct'
        : 'classified ' + Math.abs(quiet) + (quiet > 0 ? ' more' : ' fewer') + ' quiet sites correctly'
    const a =
      anomalies === 0
        ? 'the same number of anomalies'
        : Math.abs(anomalies) + (anomalies > 0 ? ' more' : ' fewer') + ' anomalies'
    const y = (score) => 106 - score / 100
    const slope = (i) => {
      const start = y(knn.results[i].score)
      const end = y(tree.results[i].score)
      const key = plans[i].key
      return `<g stroke="currentColor" class="plan-${key}">
        <path d="M37 ${start} L165 ${end}" stroke-width="2.5"/>
        <circle cx="37" cy="${start}" r="4" fill="currentColor"/>
        <circle cx="165" cy="${end}" r="4" fill="currentColor"/>
        <text x="18" y="${start + 4}" fill="currentColor" stroke="none">${key}</text>
        <text x="178" y="${end + 4}" fill="currentColor" stroke="none">${key}</text>
      </g>`
    }
    return `<section class="panel duel-lesson">
      <svg class="duel-slopes" aria-hidden="true" viewBox="0 -6 204 136">
        <path d="M37 6V106H165V6ZM37 31H165M37 56H165M37 81H165" fill="none" stroke="var(--line)" stroke-dasharray="3 3"/>
        ${slope(1)}${slope(2)}
        <g fill="currentColor" text-anchor="middle">
          <text x="37" y="124">KNN</text>
          <text x="165" y="124">Tree</text>
        </g>
      </svg>
      <div>
        <div class="duel-meta">${winner(knn) !== winner(tree) ? 'Why the winner switched' : 'How the models compared'}</div>
        <h3 tabindex="-1" id="duel-verdict">${verdict(knn, 'the neighbors')}. ${verdict(tree, 'the tree')}.</h3>
        <p>The tree found ${a} with gravity and ${q}. That comparison holds the training locations fixed.</p>
      </div>
      <div>${buttonFor('replay', icon('reset') + 'Replay duel', 'primary')}<small>Your mission budget is safe.</small></div>
    </section>`
  }

  function detail(row) {
    const [control, a, b] = row.results
    const outcome = winner(row)
    return `<details class="duel-detail">
      <summary>${row.name} · ${outcome === 'tie' ? 'A and B tied' : outcome + ' wins'} · Compare with control</summary>
      <p>${row.name} (${row.settings}). Balanced accuracy gives the same weight to finding anomalies and identifying quiet sites.</p>
      <p>A changes only the number of rows. B changes only the measurements. Each difference below is relative to this model’s control.</p>
      <ul>${[a, b]
        .map(
          (r, i) => `<li>${plans[i + 1].key} · ${delta(r.score - control.score)} percentage points ·
        Anomalies found ${signed(r.correct[1] - control.correct[1])} · Quiet sites correct ${signed(r.correct[0] - control.correct[0])}</li>`,
        )
        .join('')}</ul>
      <pre tabindex="0"><code>${safe(row.code)}</code></pre>
    </details>`
  }

  function render() {
    const done = rounds.filter((row) => row.results.length === plans.length)
    const upcoming = rounds[done.length]
    const sub = 'Practice &nbsp; / &nbsp; Lunar Signals archive &nbsp; / &nbsp; Validation only'
    const lead = upcoming
      ? 'You’ve spent 6 of 9 credits on 50 labeled sites. Would you buy 150 more examples or a gravity scan? This Moon survey uses a separate practice budget.'
      : 'Both models used the same archived Moon survey. Your mission credits and attempts are unchanged.'
    openPage(
      'duel',
      'What would you buy with the last 3 credits?',
      sub,
      `<p class="duel-lead">${lead}</p>` +
        results(done) +
        (upcoming ? setup(upcoming, done.length) : conclusion()) +
        done.map(detail).join(''),
      'Leave practice',
    )
    if (failure) $('#duel-action button').focus()
    else if (done.length) {
      const row = done.at(-1)
      say(
        row.name +
          '. ' +
          decision(row) +
          ' ' +
          (winner(row) === 'tie'
            ? 'Both plans tied.'
            : 'Plan ' + winner(row) + ' wins on balanced accuracy.'),
      )
    }
  }

  async function run() {
    const row = rounds.find((row) => row.results.length < plans.length)
    if (!row || running) return
    if (!row.started) row.guess = page.querySelector('input[name=duel-guess]:checked').value
    row.started = true
    failure = ''
    running = true
    page.querySelector('fieldset').disabled = true
    const leave = page.querySelector('[data-do=home]')
    leave.disabled = true
    html('#duel-action', buttonFor('stop', 'Stop', 'primary'))
    const stop = $('#duel-action button')
    stop.focus()
    const progress = $('#duel-progress')
    progress.innerHTML =
      '<span></span> <time aria-hidden="true"></time><div class="duel-progress-steps" aria-hidden="true"><i></i><i></i><i></i></div>'
    let last = ''
    function tick() {
      const plan = plans[row.results.length]
      if (!plan) return
      const status =
        (job?.started ? 'Running solution.py' : 'Run queued. Loading scikit-learn') + ' · ' + plan.key
      if (last !== status) {
        progress.querySelectorAll('i').forEach((el, index) => {
          el.className =
            index < row.results.length ? 'complete' : index === row.results.length ? 'running' : ''
        })
        progress.firstElementChild.textContent = last = status
        stop.textContent = job?.started ? 'Stop' : 'Cancel'
      }
      progress.querySelector('time').textContent = job?.started
        ? Math.floor((performance.now() - job.started) / 1000) + ' s'
        : ''
    }
    const timer = setInterval(tick, 250)
    try {
      while (row.results.length < plans.length) {
        const plan = plans[row.results.length]
        const pending = practiceRun(row.code, plan.snapshot)
        tick()
        const reply = await pending
        if (
          !Array.isArray(reply.val) ||
          reply.val.length !== 100 ||
          reply.val.some((v) => v !== 0 && v !== 1)
        ) {
          throw Error('Expected 100 validation labels.')
        }
        row.results.push(BudgetPractice.evaluate(reply.val))
      }
    } catch (error) {
      failure = plans[row.results.length].key + ' · ' + error.message
    } finally {
      clearInterval(timer)
      running = false
      if (route === 'duel') render()
    }
  }

  function start() {
    if (running) return
    rounds = variants.map((model) => ({ ...model, results: [], guess: '', started: false }))
    failure = ''
    render()
  }
  page.addEventListener('click', (event) => {
    if (route !== 'duel') return
    const action = event.target.closest('[data-duel]')?.dataset.duel
    if (action === 'run') run()
    if (action === 'stop' && running) cancelJob()
    if (action === 'replay') start()
  })
  return start
})()
