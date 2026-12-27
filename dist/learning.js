// An experiment lives alongside its immutable receipts in one saved attempt.
// The pending ticket lasts for one worker request. It is never persisted.
;(function () {
  'use strict'
  const { Catalog, LRCompare, LRModel, LRStorage, Lessons, FieldQuestions } = window
  const predictions = {
    fewer: 'You expected fewer false alarms.',
    same: 'You expected the same number of false alarms.',
    more: 'You expected more false alarms.',
    unsure: 'You were unsure about false alarms.',
  }
  const owner = (v) => v && attemptPaths().find((round) => round.runs.includes(v))
  const receipt = (round, id) => round?.runs.find((v) => v.id === id) || null
  const cleanPin = (n) => (Number.isInteger(n) && n >= 0 && n < 3 ? n : null)
  const blank = (pin = null) => ({
    base: null,
    forecast: null,
    pin,
    site: null,
    note: '',
    first: null,
    latest: null,
  })
  function branch(round, v) {
    const entry = round.journal?.[v.id]
    const pin = cleanPin(entry ? entry.pin : round.pin)
    return { pin, journal: { 1: blank(pin) } }
  }

  function capture(base, forecast, pin, snapshot, code) {
    if (base && (!r.runs.includes(base) || base.id !== r.active)) return null
    return Object.freeze({
      round: r,
      mission: d.id,
      version: LRStorage.dataVersion,
      attempt: attemptNumber(),
      run: r.total + 1,
      baseline: base || null,
      pin: cleanPin(pin),
      forecast: base && Object.hasOwn(predictions, forecast) ? forecast : null,
      purchase: Catalog.key(snapshot),
      code: code ?? null,
    })
  }
  function finish(ticket, v) {
    if (
      !ticket ||
      ticket.round !== r ||
      ticket.mission !== d.id ||
      v.mission !== d.id ||
      ticket.version !== v.dataVersion ||
      ticket.attempt !== attemptNumber() ||
      ticket.run !== v.id ||
      v.id !== r.active ||
      !r.runs.includes(v) ||
      r.journal?.[v.id] ||
      ticket.purchase !== Catalog.key(v) ||
      ticket.code !== v.code ||
      (ticket.baseline && !r.runs.includes(ticket.baseline))
    )
      return false
    const base = ticket.baseline
    // Select a counterexample only after the new predictions arrive. Keep
    // this validation index independent of purchase-specific CSV row IDs.
    const changed = base ? LRCompare.compareRuns(base, v, d.validation).locations : []
    const site =
      changed.find((z) => z.change === 'new')?.index ??
      changed.find((z) => z.change === 'fixed')?.index ??
      Math.max(
        0,
        v.val.findIndex((call, i) => call !== d.validation[i][2]),
      )
    r.journal ||= {}
    r.journal[v.id] = { ...blank(ticket.pin), base: base?.id ?? null, forecast: ticket.forecast, site }
    return true
  }
  function baseFor(v) {
    const round = owner(v)
    return receipt(round, round?.journal?.[v.id]?.base)
  }
  function errors(v) {
    const { totals, correct } = LRModel.evaluate(d.validation, v.val)
    return totals.map((n, k) => n - correct[k])
  }
  function summary(v) {
    const entry = owner(v)?.journal?.[v.id]
    if (!entry?.forecast) return ''
    const prediction = predictions[entry.forecast]
    const base = baseFor(v)
    if (!base) return `${prediction} The baseline is no longer available.`
    const a = errors(base)[0],
      b = errors(v)[0]
    return a === b
      ? `${prediction} The count stayed at ${b}.`
      : `${prediction} The count ${a > b ? 'fell' : 'rose'} from ${a} to ${b}.`
  }
  function control(v, question) {
    const round = owner(v)
    if (!round) return ''
    const answered = round.journal?.[v.id]?.first != null
    const label = question ? (answered ? 'Review your answer' : 'Try a new scenario') : 'Field notes'
    return `<button type="button" class="journal-launch ${question ? 'journal-challenge' : 'plain'}" data-journal="${question ? 'scenario' : 'notes'}" data-attempt="${attemptNumber(round)}" data-run="${v.id}">${icon(question ? 'bulb' : 'book')}${label}</button>`
  }
  const buttonFor = (v) => control(v, false)
  const transfer = (v) => `<div class="journal-links">${buttonFor(v)}${control(v, true)}</div>`
  const siteName = (index) => 'V' + String(index + 1).padStart(3, '0')
  const outcome = { new: 'New error', fixed: 'Fixed', stillWrong: 'Still wrong', stillCorrect: 'Still right' }
  const status = (v, index, c) =>
    c ? outcome[c.locations[index].change] : v.val[index] === d.validation[index][2] ? 'Correct' : 'Error'

  function siteReport(v, base, index, c) {
    const actual = d.validation[index][2]
    const labels = d.labels.map(safe)
    const name = siteName(index)
    // Field notes need only the validation split, including when printed.
    const { id, labels: classes, free, probes, validation, target } = d
    const row = Catalog.create({ id, labels: classes, free, probes, validation, target, test: [] }, v, id, null)
      .validation[index]
    const fields = Catalog.sensors(d.id, v).map(
      (s) =>
        `<span>${safe(s.name)} <b>${row[s.key].toFixed(5)}</b>${base && !base.features.includes(s.key) ? ' (new)' : ''}</span>`,
    )
    return `<div class="journal-case">
      <b>${name} · ${status(v, index, c)}</b>
      <span>Known class <b>${labels[actual]}</b></span>
      <span>Model call <b>${base ? labels[base.val[index]] + ' → ' : ''}${labels[v.val[index]]}</b></span>
    </div><div class="journal-values">${fields.length ? fields.join('') : `<span>x ${row.x.toFixed(5)}</span><span>y ${row.y.toFixed(5)}</span>`}</div>`
  }

  function record(v, base, c, entry, printing = false) {
    const runs = base ? [base, v] : [v]
    const measure = (label, fn) =>
      `<tr><th scope="row">${label}</th>${runs.map((x) => `<td>${fn(x)}</td>`).join('')}</tr>`
    const heading = runs.map((x) => `<th scope="col">${runName(x)}</th>`).join('')
    const change = base ? v.cost - base.cost : 0
    const price = change ? `${credit(Math.abs(change))} ${change > 0 ? 'more' : 'less'}` : 'Same data cost'
    const newColumns = base && v.features.filter((key) => !base.features.includes(key)).length
    const multiple = c && (newColumns > 1 || Object.values(c.changes).filter(Boolean).length > 1)
    const details = c && !printing
      ? `<p>${safe(c.note)} ${c.changes.code ? 'A code change alone cannot show which line mattered.' : ''}${newColumns > 1 ? ' Try one new reading at a time to separate their effects.' : ''}</p>
      <div class="journal-stats"><span>${price}</span><span>${c.counts.fixed} fixed</span><span>${c.counts.new} new error${c.counts.new === 1 ? '' : 's'}</span></div>
      ${!c.changedPredictions ? '<p>All 100 calls stayed the same. What else could you change to test the idea?</p>' : ''}
      ${
        multiple
          ? `<button type="button" class="plain" data-journal-branch>Try one change from ${runName(base)}</button>`
          : ''
      }`
      : ''
    return `<table aria-label="Validation results across 100 cases">
      <thead><tr><th scope="col">Validation</th>${heading}</tr></thead><tbody>
      ${measure('Method', runSource)}
      ${measure('Training rows', (x) => x.rowIds.length)}
      ${measure(
        'Readings',
        (x) =>
          Catalog.sensors(d.id, x)
            .map((s) => safe(s.name))
            .join(', ') || 'None',
      )}
      ${measure('Data cost', (x) => credit(x.cost))}
      ${measure('Power used', (x) => Power.plan(d.id, x).load + ' / ' + Power.cap)}
      ${measure('Power rental', (x) => credit(Power.plan(d.id, x).rent))}
      ${printing ? measure('Data + rental', (x) => credit(x.cost + Power.plan(d.id, x).rent)) : ''}
      ${measure('False alarms', (x) => errors(x)[0])}
      ${measure('Misses', (x) => errors(x)[1])}
      ${measure('Balanced accuracy', (x) => fmt(x.score))}
      </tbody></table>
      ${entry.base && !base ? `<p>Run ${pad(entry.base)} was the baseline. Run no longer available.</p>` : ''}
      ${entry.forecast ? `<p class="journal-forecast">${summary(v)}</p>` : base ? '<p>Forecast skipped.</p>' : ''}
      ${details}`
  }

  // Standalone, declarative HTML. Only use fields already exposed by Field notes.
  // Never serialize the receipt, the journal, the code, or any held-out rows.
  function labReport(v, base, c, entry, attempt, site, note) {
    const lesson = Lessons[d.id]
    const run = runName(v)
    let heading = 'First observation'
    let comparison = 'Keep this run as your baseline. Change one thing and compare the same 100 cases.'
    if (entry.base && !base) {
      heading = 'Single run'
      comparison = 'The earlier run has expired, so the change cannot be evaluated.'
    }
    if (c) {
      const featureCount = v.features.filter((key) => !base.features.includes(key)).length +
        base.features.filter((key) => !v.features.includes(key)).length
      heading = c.changes.code === null ? 'External predictions · control unknown'
        : c.isolated === 'features' && featureCount === 1 ? 'One change · sensor'
        : c.isolated === 'rows' ? 'One change · training sample'
        : c.isolated === 'code' ? 'One change · Python code'
        : !Object.values(c.changes).some(Boolean) ? 'Repeat run · same inputs'
        : 'Multiple changes · effects not isolated'
      comparison = c.note
      if (c.isolated === 'code') comparison += ' More than one line may have changed.'
      if (featureCount > 1) comparison += ' Try changing just one sensor.'
    }
    const marks = c ? `<ul aria-label="Changes on the same 100 validation cases">
      <li><b>${c.counts.fixed}</b> fixed</li><li><b>${c.counts.new}</b> new error${c.counts.new === 1 ? '' : 's'}</li>
      <li><b>${c.counts.stillWrong}</b> still wrong</li><li><b>${c.counts.stillCorrect}</b> still right</li>
    </ul>` : ''
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LabelRush · ${safe(lesson.title)} · ${run} lab report</title>
<style>
@page{size:A4;margin:13mm 15mm}
*{box-sizing:border-box}
body{margin:0;background:#e8ebe4;color:#193c31;font:10.5pt/1.4 "Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
main{width:min(100%,210mm);margin:24px auto;padding:12mm 15mm;background:#fffefa;box-shadow:0 6px 24px #18372e16}
header,footer,.journal-case,.journal-values{display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center}
header,footer{justify-content:space-between}
header{border-bottom:2px solid;padding-bottom:9px}
header b{font-size:15pt;letter-spacing:-.7px;display:inline-flex;align-items:center;gap:8px}
small,footer,header span{font-size:9pt;color:#405c51}
header span,h2{font-weight:700;text-transform:uppercase;letter-spacing:1.2px;font-size:9pt}
h1{font-size:24pt;letter-spacing:-.8px;line-height:1.1;margin:16px 0 4px}
h2{border-left:4px solid #d56e37;padding-left:9px;margin:17px 0 7px;break-after:avoid}
p{margin:4px 0 7px}
table{width:100%;border-collapse:collapse;table-layout:fixed;margin:10px 0 6px;font-size:10pt}
td,th{border-bottom:1px solid #c9d4ca;padding:4px 8px;text-align:right;vertical-align:top}
th:first-child{text-align:left;font-weight:500;color:#405c51}
thead th{border-block:1.5px solid #193c31}
tr>:last-child{background:#e8f0e9}
tbody tr:last-child>*{font-weight:700;border-bottom:1.5px solid #193c31}
.journal-forecast{background:#fff1c8;padding:6px 9px;border-left:3px solid #c17a21}
ul{display:grid;grid-template-columns:repeat(4,1fr);margin:9px 0;padding:0;list-style:none;border-block:1px solid #c9d4ca}
li{padding:7px 5px;text-align:center}
li b{font-size:13pt;margin-right:3px}
.journal-case,.journal-values{margin:4px 0}
.journal-values{color:#405c51;font-size:9.5pt}
article{white-space:pre-wrap;min-height:77px;line-height:1.45;border:1px solid #abbeb1;padding:9px 12px;border-radius:4px}
footer{border-top:1px solid #abbeb1;margin-top:16px;padding-top:6px}
section,table,ul,footer{break-inside:avoid}
@media screen and (max-width:740px){main{margin:0;padding:17px}td,th{padding:4px}ul{grid-template-columns:1fr 1fr}}
@media print{body,main{background:white}main{margin:0;padding:0;width:100%;box-shadow:none}body{font-size:10pt;print-color-adjust:exact}td,th{padding:3px 7px}}
</style></head>
<body><main>
<header><b><svg aria-hidden="true" width="31" height="31" viewBox="0 0 46 46"><rect width="46" height="46" rx="6" fill="#193c31"/><path transform="translate(5 8) scale(.83)" fill="#ffda64" d="M1 22 15 0h10L11 22zM15 22 29 0h12L27 22zM1 26h41v8H1z"/></svg>LabelRush</b>
<span>Lab report · Attempt ${attempt} · ${run}</span></header>
<h1>${safe(lesson.title)}</h1>
<p>${safe(lesson.objective)} Aim for ${fmt(d.target)} balanced accuracy.</p>
<h2>01 &nbsp; Validation on 100 simulated sites</h2>
${record(v, base, c, entry, true)}
<small>Each plan has a 12-credit budget. Every power unit above 8 costs one credit. Later purchases also count at deployment.</small>
<section><h2>02 &nbsp; ${safe(heading)}</h2><p>${safe(comparison)}</p>${marks}</section>
<section><h2>03 &nbsp; Selected validation case</h2>${siteReport(v, base, site, c)}</section>
<h2>04 &nbsp; My explanation</h2>
<article dir="auto">${note.trim() ? safe(note) : '<small>What happened at this site? Which change would you try next, and why?</small>'}</article>
<footer><span>LabelRush · Field notes</span><span>Validation only · Balanced accuracy averages both class recall rates.</span></footer>
</main></body></html>`
  }

  function notes(v, base, c, entry) {
    const clue = entry.pin == null ? null : Lessons[d.id].notes[entry.pin]
    const options =
      v && v.val.map((_, i) => `<option value="${i}">${siteName(i)} · ${status(v, i, c)}</option>`).join('')
    const prompt = base
      ? 'What changed? Use one case to explain what you would try next.'
      : 'What did you notice here? Which idea would you test next?'
    return `<section class="journal-notes">
      ${clue ? `<blockquote><b>${safe(clue[0])}</b> ${safe(clue[1])}</blockquote>` : ''}
      ${
        v
          ? `${record(v, base, c, entry)}
        <label class="journal-line">Validation case<select data-journal-site>${options}</select></label>
        <div class="journal-inspection" aria-live="polite"></div>`
          : `<p><b>Run no longer available.</b> This attempt keeps up to 30 runs, including its best validation result.</p>
         ${entry.forecast ? `<p>${predictions[entry.forecast]}</p>` : ''}
         ${entry.site != null ? `<p>Selected case · ${siteName(entry.site)}</p>` : ''}`
      }
      <label class="journal-note"><strong>Your explanation <small>Optional</small></strong>
        <span>${v ? prompt : 'Your original notes are still here.'}</span>
        <textarea maxlength="600" rows="3" placeholder="I noticed…" data-journal-note></textarea>
      </label>
      <small>Check the save status before leaving. The data ZIP excludes notes.</small>
      ${v ? `<div class="journal-export">
        <button type="button" aria-describedby="report-notice" data-journal-report>Download lab report</button>
        <small id="report-notice">This printable HTML file includes your explanation and the selected case. Review your note before sharing. Open the file and choose Print for an A4 copy.</small>
        <small role="status" data-report-status></small>
      </div>` : ''}
    </section>`
  }

  function scenario() {
    const q = FieldQuestions[d.id]
    return `<section class="journal-question">
      <small>Optional · No effect on your score</small>
      <h3 id="journal-question">${safe(q.prompt)}</h3>
      <div role="group" aria-labelledby="journal-question">
      ${q.choices.map((choice, i) => `<button type="button" data-journal-choice="${i}" aria-pressed="false"><span>${String.fromCharCode(65 + i)}</span>${safe(choice)}</button>`).join('')}
      </div>
      <div class="journal-response" role="status"></div>
    </section>`
  }

  function response(entry) {
    if (entry.first == null) return ''
    const q = FieldQuestions[d.id]
    const match = entry.latest === q.answer
    return `<p><b>${match ? 'That fits the pattern.' : 'Consider the evidence again.'}</b> ${safe(q.explain)}</p>
      <dl><dt>First answer</dt><dd>${safe(q.choices[entry.first])}</dd>
      <dt>Latest answer</dt><dd>${safe(q.choices[entry.latest])}</dd></dl>
      <small>Choose again to revise your answer.</small>`
  }

  function open(v, question = false) {
    const round = owner(v)
    if (round && !job) display(round, v.id, question)
  }
  function display(round, id, question) {
    const v = receipt(round, id)
    if (!v && !round.journal?.[id]) return
    const base = v && baseFor(v)
    const c = base && LRCompare.compareRuns(base, v, d.validation)
    const entry = round.journal?.[id] || blank()
    const ids = new Set([...Object.keys(round.journal || {}).map(Number), ...round.runs.map((x) => x.id)])
    const options = [...ids]
      .sort((a, b) => b - a)
      .map((n) => {
        const item = round.journal?.[n]
        const info = !receipt(round, n)
          ? ' · Archived note'
          : item?.note.trim()
            ? ' · Note'
            : item?.first != null
              ? ' · Answer'
              : ''
        return `<option value="${n}" ${n === id ? 'selected' : ''}>Run ${pad(n)}${info}</option>`
      })
      .join('')
    const origin = round.origin
    show(
      'Field notes',
      `<div class="journal">
      <div class="journal-line"><span><strong>${safe(Lessons[d.id].title)}</strong><small>Attempt ${pad(attemptNumber(round))}</small></span>
      <select aria-label="Field notes for run" data-journal-run>${options}</select></div>
      ${origin ? `<small>Branched from attempt ${pad(origin.attempt)} · Run ${pad(origin.run)}</small>` : ''}
      <div class="journal-pages">
        <button type="button" data-journal-page="notes" aria-pressed="${!question}">Experiment</button>
        <button type="button" data-journal-page="scenario" aria-pressed="${question}">New scenario</button>
      </div>
      ${question ? scenario() : notes(v, base, c, entry)}
      <small class="journal-save" role="status"></small>
      ${acts(button('attempts', 'Attempts', 'plain'), closeBtn('Done'))}
    </div>`,
    )
    const root = modal.querySelector('.journal')
    const find = (selector) => root.querySelector(selector)
    const run = find('[data-journal-run]')
    run.onchange = () => {
      display(round, Number(run.value), question)
      modal.querySelector('[data-journal-run]').focus({ preventScroll: true })
    }
    for (const tab of root.querySelectorAll('[data-journal-page]')) {
      tab.onclick = () => {
        if (tab.getAttribute('aria-pressed') === 'true') return
        display(round, id, tab.dataset.journalPage === 'scenario')
        modal.querySelector('[data-journal-page][aria-pressed="true"]').focus({ preventScroll: true })
      }
    }
    const saveState = () => {
      if (!root.isConnected) return
      const status = store.status(d.id)
      find('.journal-save').textContent =
        status === 'saving'
          ? 'Saving…'
          : status !== 'saved'
            ? 'Notes may be temporary. Check the save status below the survey.'
            : !question && entry.note.trim()
              ? 'Explanation saved'
              : question && entry.first != null
                ? 'Answer saved'
                : ''
    }
    let timer
    function update(delay = false) {
      round.journal ||= {}
      round.journal[id] = entry
      persist(delay)
      saveState()
      clearTimeout(timer)
      if (delay) timer = setTimeout(saveState, 400)
    }
    saveState()
    if (question) {
      const choices = root.querySelectorAll('[data-journal-choice]')
      const render = () => {
        choices.forEach((b, i) => b.setAttribute('aria-pressed', String(i === entry.latest)))
        find('.journal-response').innerHTML = response(entry)
      }
      choices.forEach((b, i) => {
        b.onclick = () => {
          entry.first ??= i
          entry.latest = i
          update()
          render()
        }
      })
      return render()
    }
    const note = find('[data-journal-note]')
    note.value = entry.note
    note.oninput = () => {
      entry.note = note.value.slice(0, 600)
      update(true)
    }
    note.onchange = () => update()
    if (!v) return
    const pick = find('[data-journal-site]')
    pick.value = String(entry.site ?? 0)
    const draw = () => (find('.journal-inspection').innerHTML = siteReport(v, base, Number(pick.value), c))
    pick.onchange = () => {
      entry.site = Number(pick.value)
      draw()
      update()
    }
    draw()
    find('[data-journal-report]').onclick = () => {
      const notice = find('[data-report-status]')
      try {
        const attempt = pad(attemptNumber(round))
        const name = `LabelRush-${d.id}-A${attempt}-R${pad(v.id)}.html`
        const html = labReport(v, base, c, entry, attempt, Number(pick.value), note.value.slice(0, 600))
        sendFile(new Blob([html], { type: 'text/html;charset=utf-8' }), name)
        notice.textContent = 'Download requested. Open the file to print or save as PDF.'
      } catch {
        notice.textContent = 'Could not create the file. Try the download again or copy your explanation.'
      }
    }
    const branch = find('[data-journal-branch]')
    if (branch) branch.onclick = () => forkRun(base, round)
  }

  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-journal]')
    if (!el || el.disabled || job) return
    const round = attemptPaths().find((x) => attemptNumber(x) === Number(el.dataset.attempt))
    open(receipt(round, Number(el.dataset.run)), el.dataset.journal === 'scenario')
  })
  window.LRJournal = Object.freeze({ capture, finish, baseFor, summary, open, transfer, buttonFor, branch })
})()
