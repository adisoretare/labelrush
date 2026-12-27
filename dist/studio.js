'use strict'
let li,
  d,
  r,
  lesson,
  context,
  restoring = false
let engine,
  state = 'idle',
  job = null,
  serial = 0,
  deadline,
  bootTimer,
  ticker,
  escapeTab = false,
  dirtyLine,
  problemLine,
  readFile = 0
const store = LRStorage.open((id) => {
  if (id === d?.id) saveStatus()
})
const save = store.save,
  prefs = save
const has = (i) => !!(r.mask & (1 << i)),
  versionOf = (n) => r.runs.find((a) => a.id === Number(n))
const active = () => versionOf(r.active),
  best = () => r.runs.reduce((a, b) => (a && a.score >= b.score ? a : b), null)
const previous = (v) => v && r.runs.filter((o) => o.id < v.id).at(-1)
const fresh = (code) => ({
  cash: 12,
  mask: 0,
  pack: 0,
  channels: 0,
  code,
  runs: [],
  active: null,
  total: 0,
  hint: 0,
  final: null,
})
function persist(delay = false) {
  if (delay) store.queue(d.id)
  else store.flush(d.id)
  if (!delay) saveStatus()
}
function saveStatus() {
  const status = store.status(d.id)
  const message = {
    saved: 'Saved locally',
    saving: 'Saving…',
    unavailable: 'Storage unavailable',
    conflict: 'Choose a draft',
    recovery: 'Recover mission',
    incompatible: 'Older save',
  }[status]
  $('#saving').setAttribute('aria-label', message)
  $('#saving').title = message
  html('#saving', (status === 'saved' ? icon('saved') : '') + safe(message))
  $('#saving').dataset.status = status
  const issue = store.issue(d.id)
  $('#alert').hidden = !issue && status !== 'unavailable'
  html(
    '#alert',
    issue
      ? safe(issue.message) + button('save', 'Review save')
      : message + '. Changes may exist only in this tab. ' + button('download', 'Export draft')
        + (r && active() ? button('rescueReport', 'Download lab report') : ''),
  )
}
function reviewSave() {
  const issue = store.issue(d.id)
  if (!issue)
    return show(
      'Local progress',
      '<p>Each mission keeps its attempts here, with up to 30 saved runs per attempt. Download your work before clearing site data.</p>' +
        acts(closeBtn('Back'), button('download', 'Export draft')),
    )
  const other = issue.other
  show(
    'Review saved progress',
    `<p>${safe(issue.message)}</p><h3>This tab · ${rowCount(r)} rows</h3><pre>${safe(r.code)}</pre>` +
      (other
        ? `<h3>Stored version · ${Array.isArray(other.runs) ? other.runs.length : 0} runs</h3><pre>${safe(other.code || '')}</pre>`
        : '') +
      acts(button('raw', 'Export stored record'), button('download', 'Export this draft')) +
      (issue.kind === 'conflict'
        ? acts(button('theirs', 'Resume stored version'), button('mine', 'Keep this tab'))
        : acts(closeBtn(), button('resetSave', 'Reset this mission'))),
  )
}
function resolveSave(action) {
  if (action === 'resetSave')
    return show(
      'Reset this mission?',
      '<p>This replaces the unreadable save for this mission with a fresh round. Export the original first if you need it.</p>' +
        acts(closeBtn(), button('reset', 'Reset mission')),
    )
  if (store.resolve(d.id, action)) switchTo(li, true)
  else reviewSave()
}
function indent(ed, back) {
  if (escapeTab) {
    escapeTab = false
    $(back ? '[data-do=zoom]' : '#inputsize').focus()
    return
  }
  if (back || ed.somethingSelected()) ed.indentSelection(back ? 'subtract' : 'add')
  else ed.replaceSelection('    ')
}
const cm = CodeMirror.fromTextArea($('#editor'), {
  mode: 'python',
  lineNumbers: true,
  theme: 'rush',
  indentUnit: 4,
  tabSize: 4,
  lineWrapping: true,
  matchBrackets: true,
  autoCloseBrackets: true,
  inputStyle: 'textarea',
  screenReaderLabel: 'Python source',
  extraKeys: {
    'Ctrl-Enter': run,
    'Cmd-Enter': run,
    Tab: (ed) => indent(ed, false),
    'Shift-Tab': (ed) => indent(ed, true),
    Esc: () => {
      escapeTab = true
    },
  },
})
const input = cm.getInputField()
for (const [k, v] of Object.entries({
  'aria-label': 'Python source',
  role: 'textbox',
  'aria-multiline': 'true',
  'aria-describedby': 'editor-help',
}))
  input.setAttribute(k, v)
cm.on('blur', () => (escapeTab = false))
cm.on('keydown', (_, e) => {
  if (!['Tab', 'Escape', 'Shift'].includes(e.key)) escapeTab = false
})
cm.on('cursorActivity', () => {
  if (!restoring && r && !r.final && cm.hasFocus()) {
    r.cursor = { line: cm.getCursor().line, ch: cm.getCursor().ch }
    persist(true)
    highlight()
  }
})
cm.on('change', () => {
  if (restoring || r.final) return
  r.code = cm.getValue()
  removeError()
  persist(true)
  sv.forecast = null
  readout()
})
function removeError() {
  if (problemLine) cm.removeLineClass(problemLine, 'background', 'problem')
  problemLine = null
}
function highlight() {
  const n = cm.getCursor().line
  if (dirtyLine === cm.getLineHandle(n)) return
  if (dirtyLine) cm.removeLineClass(dirtyLine, 'background', 'current')
  dirtyLine = cm.addLineClass(n, 'background', 'current')
}
function setCode(code, cursor) {
  restoring = true
  r.code = code
  cm.setValue(code)
  cm.clearHistory()
  cm.setCursor(cursor || { line: 0, ch: 0 })
  if (!cursor) r.cursor = { line: 0, ch: 0 }
  dirtyLine = problemLine = null
  cm.refresh()
  highlight()
  restoring = false
}
function switchTo(index, skip = false) {
  if (job || !levels[index]) return
  if (!skip && r) persist()
  home()
  readFile++
  li = index
  save.active = index
  d = Challenges[levels[li][0]]
  lesson = Lessons[d.id]
  r = save.rounds[d.id] ||= fresh(lesson.starter)
  document.title = 'LabelRush · Survey · ' + lesson.title
  text(
    '#mission',
    ['Mars ice survey', 'Coral reef watch', 'Forest habitat', 'Factory faults', 'Lunar signals'][li],
  )
  surveyReset()
  setCode(r.code, r.cursor)
  term()
  store.preferences()
  persist()
  render()
  window.scrollTo(0, 0)
}
function render() {
  saveStatus()
  surveyRedraw()
}
function readout() {
  if (!r) return
  cm.setOption('readOnly', !!job || !!r.final)
  text('#inputsize', dataset(r))
  text('#dirty', active() && (active().code !== r.code || changedData(r, active())) ? 'Edited draft' : '')
  document.body.classList.toggle('training', !!job)
  surveyPlan()
}
function term(message = '', bad = false, tools = '') {
  const el = $('#terminal')
  el.hidden = !message
  el.classList.toggle('bad', bad)
  if (message && !job)
    requestAnimationFrame(() => {
      if (!el.hidden) el.scrollIntoView({ block: 'nearest' })
    })
  el.innerHTML = message ? `<pre>${safe(message)}</pre>${tools}` : ''
}
function engineState(value, label) {
  state = value
  $$('.runtime').forEach((el) => {
    el.textContent = label
    el.dataset.state = value
  })
}
function release() {
  clearTimeout(deadline)
  clearInterval(ticker)
  const current = job
  job = null
  if (!current?.demoInputs) readout()
  return current
}
function cancelPractice(inputs) {
  if (!job?.practice || job.demoInputs !== inputs) return
  const pending = release()
  // A dispatched Python job can keep the worker busy after its UI closes.
  // Keep a booting worker only if it never received the cancelled job.
  if (pending.started) shutdown()
  pending.reject(new DOMException('Training cancelled', 'AbortError'))
}
function shutdown() {
  clearTimeout(bootTimer)
  engine?.terminate()
  engine = null
  engineState('idle', 'Start Python')
}
function failEngine(msg, stopped = false) {
  const current = release()
  shutdown()
  if (!stopped) engineState('failed', 'Retry Python')
  if (current?.practice) {
    current.reject(Error(msg))
    return
  }
  term(
    msg,
    !stopped,
    acts(
      button('boot', 'Restart Python'),
      button('download', 'Export draft'),
      button('upload', 'Import CSV'),
    ),
  )
  say(msg)
}
function cancelJob() {
  if (job) failEngine('Run cancelled. Your draft and earlier scores are safe.', true)
}
function boot() {
  if (state === 'boot' || state === 'ready') return
  if (location.protocol === 'file:') {
    failEngine('For live Python, extract the game and run python start.py. ZIP and CSV still work here.')
    return
  }
  engineState('boot', 'Preparing Python')
  if (!job) say('Preparing Python on this device. First load is about 42 MB.')
  try {
    const owner = (engine = new Worker('./python-worker.js'))
    bootTimer = setTimeout(() => failEngine('Python did not start within 120 seconds.'), 120000)
    owner.onerror = (e) => {
      if (engine === owner)
        failEngine('Python unavailable. ' + (e.message || 'Try loading the runtime again.'))
    }
    owner.onmessage = ({ data: m }) => {
      if (engine !== owner || !m) return
      if (m.type === 'ready' && state === 'boot') {
        clearTimeout(bootTimer)
        engineState('ready', 'Python 3.12')
        if (job) dispatch()
        return
      }
      if (m.type === 'error' && m.stage === 'init') return failEngine('Python unavailable. ' + m.message)
      if (!job || m.id !== job.id || !['error', 'result'].includes(m.type)) return
      const request = release()
      if (request.practice) {
        m.type === 'error' ? request.reject(Error(m.message)) : request.resolve(m)
        return
      }
      if (m.type === 'error') {
        if (m.line && request.code === r.code) {
          problemLine = cm.addLineClass(m.line - 1, 'background', 'problem')
          cm.scrollIntoView({ line: m.line - 1, ch: 0 }, 20)
        }
        term(
          [m.message, m.log].filter(Boolean).join('\n'),
          true,
          acts(button('run', 'Retry'), button('code', 'Edit Python'), button('download', 'Export draft')),
        )
        say(m.message)
        tone(180)
        return
      }
      finishRun(m, request)
    }
    owner.postMessage({ type: 'init', base: new URL('./runtime/', location.href).href })
  } catch (e) {
    failEngine(e.message)
  }
}
function startJob(code, snapshot, practiceCallbacks) {
  if (job) return
  const mission = practiceCallbacks?.demoInputs ? practiceCallbacks.labWorld || 'mars' : practiceCallbacks ? 'lunar-practice' : d.id
  const frozen = Object.freeze({
    journal: practiceCallbacks
      ? null
      : LRJournal.capture(active(), sv.forecast, r.pin ?? null, snapshot, code),
    ...purchase(snapshot),
    code,
    mission,
    dataVersion: practiceCallbacks && !practiceCallbacks.demoInputs ? 'practice-v1' : LRStorage.dataVersion,
    dataRevision: Catalog.key(snapshot),
    id: ++serial,
  })
  job = { ...frozen, request: frozen, practice: !!practiceCallbacks, ...practiceCallbacks }
  if (!job.practice) {
    removeError()
    readout()
    if (state !== 'ready') term('Preparing Python on this device. Your run is queued.')
    if ($('#desk').getBoundingClientRect().top > innerHeight * 0.67)
      $('#desk').scrollIntoView({ block: 'start' })
  }
  if (state === 'ready') dispatch()
  else boot()
}
function run(currentOnly = false) {
  if (job || modal.open || route !== 'home') return
  if (r.final) return results()
  if (full.open) collapse()
  if (!r.code.split('\n').some((line) => line.trim() && !line.trim().startsWith('#'))) return chooseModel()
  if (currentOnly !== true && priceOf(basket) > 0) {
    if (sv.step === 'confirm') return svFocus()
    return offerRun()
  }
  if (!r.code.trim() || r.code.length > 24000)
    return term('Write a model using up to 24,000 characters.', true)
  startJob(r.code, r)
}
function practiceRun(code, snapshot) {
  return new Promise((resolve, reject) => {
    if (job) return reject(Error('Finish the current run first.'))
    startJob(code, snapshot, { resolve, reject })
  })
}
function dispatch() {
  if (!job || job.started) return
  const item = job.request
  const inputs = job.practice
    ? (job.demoInputs ?? BudgetPractice.inputs(item))
    : Catalog.arrays(Catalog.create(Challenges[item.mission], item, item.mission, item.code))
  job.started = performance.now()
  if (job.practice) {
    delete inputs.test
    inputs.mode = 'validation'
  } else {
    const tick = () => term(`Running solution.py… ${Math.floor((performance.now() - job.started) / 1000)} s`)
    tick()
    ticker = setInterval(tick, 1000)
    readout()
  }
  deadline = setTimeout(() => {
    if (job?.id === item.id) failEngine('Stopped after 25 seconds. Your code and previous scores are safe.')
  }, 25000)
  engine.postMessage({ type: 'run', id: item.id, code: item.code, ...inputs })
}
function finishRun(m, request) {
  if (r.final || request.mission !== d.id || request.dataVersion !== LRStorage.dataVersion) return
  const valid = (p, n) => Array.isArray(p) && p.length === n && Array.from(p).every((x) => x === 1 || x === 0)
  if (!valid(m.val, 100) || !valid(m.test, 300))
    return term('Expected 100 validation labels and 300 test labels, each 0 or 1.', true)
  const score = LRModel.evaluate(d.validation, m.val).score
  const id = r.total + 1,
    source = m.imported ? 'csv' : 'python'
  const v = Object.freeze({
    ...purchase(request),
    id,
    num: id,
    source,
    mission: d.id,
    dataVersion: request.dataVersion,
    split: 'validation',
    code: m.imported ? null : request.code,
    model: String(m.model || 'Python').slice(0, 64),
    imported: !!m.imported,
    val: Object.freeze([...m.val]),
    test: Object.freeze([...m.test]),
    log: String(m.log || '').slice(0, 8000),
    score,
    rowIds: Object.freeze(LRStorage.rowIds(d.id, request)),
    features: Object.freeze(columns(request)),
    cost: Catalog.cost(d.id, request),
  })
  const ticket = request.journal || LRJournal.capture(active(), null, r.pin ?? null, request, null)
  r.total = id
  r.runs.push(v)
  r.active = id
  LRJournal.finish(ticket, v)
  LRStorage.retain(r)
  persist()
  surveyReset(sv.keepEditor && !m.imported)
  term()
  render()
  surveyScroll()
  say(
    `${runName(v)} · ${fmt(score)} validation. ${svErrors(v).alarms} false alarms. ${svErrors(v).misses} misses.`,
  )
  tone(590, 0.15)
}
function sendFile(blob, name) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
function payload(v = r) {
  return Catalog.create(d, v, levels[li][1], v.code)
}
function download(run, roundSpend = 12 - r.cash) {
  const data = payload(run || r),
    opts = {
      run,
      attempt: run && !r.runs.includes(run) ? null : attemptNumber(),
      dataVersion: LRStorage.dataVersion,
      roundSpend,
      purchaseKey: Catalog.key(run || r),
    }
  try {
    sendFile(StudioZip.make(data, opts), StudioZip.filename(data, opts))
  } catch (e) {
    show('Check export', `<p>${safe(e.message)}</p>`)
  }
}
async function upload(file) {
  if (!file || job || r.final) return
  const round = r,
    signature = Catalog.key(r),
    id = ++readFile
  try {
    if (!file.name.toLowerCase().endsWith('.csv') || file.size > StudioZip.MAX_BYTES)
      throw Error('Choose a prediction CSV no larger than 4,000,000 bytes.')
    const raw = await file.text()
    if (id !== readFile || r !== round || signature !== Catalog.key(r))
      throw Error('The dataset changed while reading this file. Export the current draft and match its IDs.')
    if (job || r.final) throw Error('This round is closed or a run is in progress.')
    const p = payload(),
      preds = StudioZip.parse(raw, p.validation, p.test)
    modal.close()
    finishRun(
      {
        ...preds,
        imported: true,
        model: 'CSV',
        log: '400 predictions matched by ID. Test score withheld.',
      },
      { ...purchase(r), code: null, mission: d.id, dataVersion: LRStorage.dataVersion },
    )
  } catch (e) {
    show(
      'Check your CSV',
      `<p>${safe(e.message)}</p>` +
        acts(button('files', 'File guide'), button('upload', 'Choose CSV', 'primary')),
    )
  }
}
function files() {
  const v = active(),
    last = save.last[d.id]
  show(
    'Files & CSV',
    `<p>Your draft has ${dataset(r)}. ${columns(r).join(', ')}.</p>` +
      acts(button('data', 'Training rows'), button('download', 'Download draft ZIP', 'primary')) +
      (v
        ? `<p>${runName(v)} · ${runSource(v)} · ${rowCount(v)} rows · ${v.cost} credits</p>` +
          button(
            'downloadrun',
            r.final ? 'Export tested run' : 'Export ' + runName(v),
            '',
            `data-n="${v.id}"`,
          )
        : '') +
      (last ? button('last', `Export last result · ${fmt(last.final.score)}`) : '') +
      `<details open><summary>Jupyter, Colab or local Python</summary><p>Extract the draft ZIP. Keep the CSV files beside starter.ipynb. For Colab, upload manifest.json with the CSVs and add your model before running all cells. Or install the pinned packages and run <code>python train.py</code> locally.</p>
 <p>Import submission.csv with header <code>id,label</code> and 400 binary predictions. Order is flexible. Use the exported IDs for this mission and your exact purchases. Each successful import adds one validation run. Imported predictions and custom Python each use 4 model power.</p></details>` +
      acts(r.final ? '' : button('upload', 'Import predictions'), closeBtn('Back')),
  )
}
function dataDialog() {
  const a = payload(),
    keys = ['id', ...a.features, 'label']
  show(
    'Training rows',
    `<p>${dataset(r)} · 2 free · ${a.purchased.length} paid. Labels are 0 for ${d.labels[0]} and 1 for ${d.labels[1]}.</p>` +
      table(
        keys,
        [...a.seeds, ...a.purchased].map((z) => keys.map((k) => z[k])),
      ) +
      acts(button('files', 'Files & CSV'), closeBtn('Back')),
    true,
  )
}
function docs() {
  const n = columns(r).length
  show(
    'Python inputs',
    `<p>Fit a classifier called <code>model</code>. The runner calls its predict method for both evaluation sets. For your own rule, define both <code>val_pred</code> and <code>test_pred</code> with one binary label per location.</p>` +
      table(
        ['Array', 'Shape', 'Contains'],
        [
          ['X_train', `${rowCount(r)}, ${n}`, 'Features'],
          ['y_train', `${rowCount(r)},`, '0 or 1'],
          ['X_val', `100, ${n}`, 'Validation'],
          ['X_test', `300, ${n}`, 'Final test'],
        ],
      ) +
      `<p>Use <code>print(feature_names)</code> to check column order. NumPy is available as <code>np</code>. Each run gets fresh variables. Imported modules persist.</p><p>Run only code you trust. Use Ctrl or ⌘ + Enter to run. To leave the editor, press Escape, then Tab or Shift + Tab.</p>` +
      acts(
        button('runtime', 'Runtime'),
        r.final ? '' : button('revert', icon('reset') + 'Choose a model'),
        closeBtn('Back'),
      ),
  )
}
function requestCode(code, planning = false) {
  if (r.final || typeof code !== 'string') return
  const apply = () => {
    modal.close()
    if (full.open) collapse()
    if (route !== 'home') home()
    sv.editor = code === blankSource
    sv.step = planning ? 'shop' : 'ready'
    sv.forecast = null
    if (code !== r.code) {
      cm.replaceRange(code, { line: 0, ch: 0 }, cm.posFromIndex(cm.getValue().length), 'model')
      cm.setCursor({ line: code === blankSource ? 2 : 0, ch: 0 })
    }
    persist()
    term()
    surveyRedraw()
    if (planning) $('#shopModel')?.focus({ preventScroll: true })
    else if (sv.editor) showEditor()
    else svFocus()
  }
  if (
    code !== r.code &&
    r.code.trim() &&
    r.code !== lesson.starter &&
    !(planning && FieldModels.some((m) => m.code === r.code))
  ) {
    show(
      'Replace this draft?',
      '<p>This replaces the Python in your draft. You can undo it in the editor or export a copy first. Purchases and completed runs stay in place.</p>' +
        acts(closeBtn(), button('download', 'Export draft'), button('replace', 'Replace code', 'primary')),
    )
    $('#modal [data-do=replace]').onclick = apply
  } else apply()
}
function guide() {
  show(
    'Field guide',
    `<p>${lesson.objective} Aim for ${d.target / 100}% balanced accuracy on the final test.</p>` +
      acts(
        button('report', 'Field report'),
        button('hint', 'Ask for a clue'),
        button('help', 'How to play'),
      ) +
      `
 <details open><summary>Credits and power</summary><p>You have 12 credits and 8 units of onboard power. Your two starter sites and coordinates are free. The 10, 50 and 200 site packs draw 1, 3 and 6 power. A sensor or individual site draws 1 each. Models draw 1 to 4, with 4 for custom Python and imported predictions. These are game rules, independent of your device.</p><p>Validation is free. The final test uses the selected run’s power and all data bought this attempt. Each unit above 8 costs one extra credit at that test. If the total exceeds 12, choose a lighter model or branch from a cheaper run. For a reserve bonus, pass with at least one credit and one power unit left.</p></details>
 <details><summary>Design a fair comparison</summary><p>Run a baseline. Change one thing in the code, training rows or features. Compare both runs on the same validation locations. Look for errors fixed and new mistakes, even when the score ties.</p></details>
 <details><summary>Balanced accuracy</summary><p>Average the two class success rates. Finding 90% of ice and 60% of rock scores 75%. Predicting only rock scores 50%. The same 100 validation locations are free to reuse. Testing uses 300 other locations and closes your round.</p></details>
 <details><summary>Rows, features and errors</summary><p>Rows add labeled examples. Feature switches add measurements to every training, validation and test row. Packs can be upgraded for the price difference. View as plot shows all 100 validation cases. Choose two of the features your run owned. Each point shows a prediction on those axes. Rings mark mistakes. Compare uses checks for repairs and crossed diamonds for new errors.</p></details>
 <details><summary>Choosing a model</summary><p>Think about two readings on a graph. Could a straight line divide the classes? Do you see a cut at a particular value, or separate clusters? Change model keeps your purchases. Where applicable, models use the library’s default regularization. Use View Python to inspect the exact code and change it yourself.</p></details>
 <details><summary>Replaying a decision</summary><p>New attempt restores 12 credits. Keep your current code to test a different purchase or start fresh to try another idea. The attempt menu reopens earlier work. In Run history, select a run and branch to keep only the data that run used.</p></details>
 <details><summary>Privacy and practice</summary><p>These five datasets are synthetic. Code runs on this device. The static game includes its own scoring labels, so use it for practice. Your ZIP omits the evaluation labels. This browser keeps up to 30 runs per attempt and pins the best validation result. Field notes and answers stay local and are excluded from data ZIPs. The test set stays fixed across attempts, so treat repeated tests as practice.</p></details>` +
      acts(button('docs', 'Python inputs'), closeBtn('Back')),
  )
}
function help() {
  show(
    'How to play',
    `<ol><li>Read the field report, then start with two free rows. Pin an observation if you like. Pick a set of labeled sites and any extra measurements. Check the preview and buy when ready. Packs cost only the difference to upgrade. Each feature adds a whole column to all rows.</li>
   <li>Keep your data and model within 8 power or save 1 credit per extra unit. Pick a model or write your own Python. Change models for free and keep your data. Run it for free when you’re ready. Use only code you trust.</li><li>Change one thing. Forecast the effect, train again and inspect both the repairs and the new errors.</li><li>Choose a saved run to test. Pay for extra power only at this final step. Testing closes the round.</li></ol>` +
      acts(button('missions', 'Missions'), button('duel', 'Budget duel'), button('guide', 'Field guide')) +
      `<p>Use Files & CSV for offline work. New attempt restores all 12 credits. Open the attempt menu to compare or resume earlier work. To keep just the purchases used in a particular run, branch from it in Run history.</p>` +
      acts(
        button('sound', icon(save.sound ? 'sound' : 'muted') + (save.sound ? 'Mute sound' : 'Enable sound')),
        button('restart', icon('reset') + 'New attempt'),
        button('attempts', 'My attempts'),
        '<a class="btn" href="./classic.html">Classic</a>',
      ) +
      acts(closeBtn('Back to survey')),
  )
}
function runtimeDialog() {
  show(
    'Python environment',
    `<p>Python 3.12, NumPy 2.0.2 and scikit-learn 1.6.1 run locally through Pyodide. The initial download is about 42 MB. Run only code you trust.</p><p>Each run gets fresh variables and up to 25 seconds. Restart Python to clear imported modules. Your mission stays intact.</p>` +
      acts(button('files', 'Files & CSV'), !job ? button('boot', 'Restart Python') : '', closeBtn('Back')),
  )
}
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('[data-do]')
  if (!a || a.disabled) return
  const op = a.dataset.do,
    n = Number(a.dataset.n),
    v = versionOf(n)
  if (op === 'close') {
    modal.close()
    return
  }
  if (
    job &&
    ![
      'stop',
      'tab',
      'motion',
      'zoom',
      'docs',
      'files',
      'data',
      'download',
      'downloadrun',
      'runtime',
      'sites',
      'hint',
      'report',
      'errors',
      'last',
      'save',
    ].includes(op)
  ) {
    say('Finish or cancel the current run first.')
    return
  }
  switch (op) {
    case 'home':
      home()
      break
    case 'missions':
      missions()
      break
    case 'duel':
      if (route !== 'duel') duel()
      else modal.close()
      break
    case 'guide':
      guide()
      break
    case 'help':
      help()
      break
    case 'sound':
      save.sound = !save.sound
      store.preferences()
      tone(620)
      help()
      break
    case 'rescueReport':
      if (active() && !job) {
        LRJournal.open(active())
        modal.querySelector('[data-journal-report]')?.click()
      }
      break
    case 'save':
      reviewSave()
      break
    case 'raw':
      sendFile(new Blob([store.issue(d.id)?.raw || ''], { type: 'application/json' }), d.id + '-backup.json')
      break
    case 'theirs':
    case 'mine':
    case 'resetSave':
    case 'reset':
      resolveSave(op)
      break
    case 'restart':
      restart()
      break
    case 'attempts':
      attempts()
      break
    case 'fork':
      if (v) forkRun(v)
      break
    case 'report':
      report()
      break
    case 'nextHint':
      r.hint = Math.min(lesson.hints.length, r.hint + 1)
      hints()
      break
    case 'models':
      chooseModel()
      break
    case 'method':
      requestCode(n === 5 ? blankSource : FieldModels[n]?.code)
      break
    case 'next':
      for (let i = 1; i <= 5; i++) {
        const j = (li + i) % 5
        if (!passed(j)) {
          switchTo(j)
          break
        }
      }
      break
    case 'select':
      switchTo(n)
      break
    case 'motion':
      motionMode(!quiet)
      break
    case 'errors':
      if (active()) LREvidence.plot(active(), LRJournal.baseFor(active()))
      break
    case 'zoom':
      expand(op)
      break
    case 'sites':
      listSites()
      break
    case 'probe':
      preview(1 << +a.dataset.p)
      break
    case 'code':
      showEditor()
      break
    case 'pack':
    case 'sensor':
      toggleProduct(op, +a.dataset.k)
      break
    case 'purchase':
      buy(a)
      break
    case 'cancelOrder':
      if (modal.open) {
        order = null
        modal.close()
      } else clearChoices()
      break
    case 'buyRun':
      buy(a, true)
      break
    case 'currentRun':
      clearChoices()
      order = null
      modal.close()
      run(true)
      break
    case 'files':
      files()
      break
    case 'data':
      dataDialog()
      break
    case 'docs':
      docs()
      break
    case 'runtime':
      runtimeDialog()
      break
    case 'boot':
      modal.close()
      shutdown()
      boot()
      break
    case 'run':
      run()
      break
    case 'stop':
      if (ev.detail < 2 && !job?.practice) cancelJob()
      break
    case 'results':
      results()
      break
    case 'test':
      confirmTest()
      break
    case 'commit':
      commit(v)
      break
    case 'hint':
      hints()
      break
    case 'revert':
      chooseModel()
      break
    case 'download':
      download()
      break
    case 'upload':
      $('#uploader').click()
      break
    case 'downloadrun':
      if (v) download(v)
      break
    case 'last': {
      const last = save.last[d.id]
      if (last) download(last.run, last.final.spent)
      break
    }
    case 'history':
      historyDialog()
      break
    case 'version':
      version(v)
      break
    case 'selectrun':
      selectRun(v)
      break
    case 'load':
      requestCode(v?.code)
      break
    case 'compare':
      compare(v || active())
      break
  }
})
$('#uploader').onchange = (e) => {
  const f = e.target.files[0]
  e.target.value = ''
  upload(f)
}
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || modal.open) return
  if (e.key === 'Escape' && !full.open && route !== 'home' && !job) {
    e.preventDefault()
    home()
  }
})
function resize() {
  const h = window.visualViewport?.height || innerHeight
  document.documentElement.style.setProperty('--vh', h + 'px')
  document.body.classList.toggle('keyboard', isPhone() && cm.hasFocus() && (h < 510 || h < innerHeight - 100))
  cm.refresh()
  if (cm.hasFocus()) cm.scrollIntoView(null, 12)
}
matchMedia('(max-width:980px)').addEventListener('change', ({ matches }) => {
  const panel = $('#page .source')
  if (panel) panel.open = !matches
})
window.addEventListener('resize', resize)
window.visualViewport?.addEventListener('resize', resize)
cm.on('focus', resize)
cm.on('blur', resize)
switchTo(save.active)
LRLanding.init()
boot()
resize()
