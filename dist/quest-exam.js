// The final challenge. Seven questions about the player's own plan. Reasoning
// is marked apart from the model's score, so a cheaper or lower-scoring plan
// can still earn all seven points. Each check uses the player's runs, never a
// single "best" answer.
window.LRExam = (() => {
  'use strict'
  const S = LRQuestStore, A = LRArt
  let g, run, at, picks, rival, busy

  const near = (r, k = 5) => {
    const ks = S.picked(run.mask)
    return g.data.train.slice(0, run.rows).map(t => [Math.sqrt(ks.reduce((n, c) => n + (t[c] - r[c]) ** 2, 0)), t[4]]).sort((a, b) => a[0] - b[0]).slice(0, k)
  }
  const mistakes = () => g.data.validation.map((r, i) => i).filter(i => run.val[i] !== g.data.validation[i][4])
  const name = k => g.data.features[k].name
  const wrong = r => 100 - r.correct[0] - r.correct[1]
  const other = () => {
    // The alternative swaps the rough tag for the precise probe, or back.
    const [rich, cheap] = [2, 3], has = [run.mask >> rich & 1, run.mask >> cheap & 1]
    const mask = has[0] && has[1] ? run.mask ^ (1 << cheap) : has[0] ? run.mask ^ 12 : has[1] ? run.mask ^ 12 : run.mask | 1 << rich
    return { mask, rows: run.rows, model: run.model }
  }
  const change = () => {
    const o = other(), out = S.picked(run.mask & ~o.mask).map(name), into = S.picked(o.mask & ~run.mask).map(name)
    return out.length && into.length ? `swap ${out[0].toLowerCase()} for ${into[0].toLowerCase()}` : out.length ? `return ${out[0].toLowerCase()}` : `add ${into[0].toLowerCase()}`
  }
  const choose = (key, list, chosen) => `<div class="q-options" role="radiogroup">${list.map(([v, t]) => `<label><input type="radio" name="${key}" value="${v}" ${chosen === String(v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`

  function chart(marked = -1) {
    const ks = g.save.axes.length > 1 ? g.save.axes : S.picked(run.mask).slice(0, 2)
    if (ks.length < 2) return ''
    const X = v => 12 + v * 186, Y = v => 132 - v * 122
    const mark = (r, big) => r[4] ? `<path d="M${X(r[ks[0]])} ${Y(r[ks[1]]) - (big ? 8 : 5)}l${big ? 8 : 5} ${big ? 8 : 5}l-${big ? 8 : 5} ${big ? 8 : 5}l-${big ? 8 : 5} -${big ? 8 : 5}Z" fill="#2f7fb5"/>` : `<circle cx="${X(r[ks[0]])}" cy="${Y(r[ks[1]])}" r="${big ? 6.5 : 4}" fill="#d08a12"/>`
    const m = marked >= 0 ? g.data.validation[marked] : null
    return `<figure class="q-mini"><svg viewBox="0 0 210 146" role="img" aria-label="${name(ks[1])} against ${name(ks[0])} for your known hives"><rect x="12" y="10" width="186" height="122" fill="#fff" stroke="#0c2a27" stroke-width="1.5"/>${g.data.train.slice(0, run.rows).map(r => mark(r)).join('')}${m ? `<circle cx="${X(m[ks[0]])}" cy="${Y(m[ks[1]])}" r="13" fill="none" stroke="#b13d12" stroke-width="3"/>${mark(m, true)}` : ''}</svg><figcaption><span><svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M7 1l6 6-6 6-6-6Z" fill="#2f7fb5"/></svg> Struggling</span><span><svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="#d08a12"/></svg> Steady</span>Across: ${name(ks[0]).toLowerCase()}. Up: ${name(ks[1]).toLowerCase()}.</figcaption></figure>`
  }

  const parts = [
    { skill: 'Spot the pattern', ask: () => `Where do the struggling hives sit?`, body: () => chart() + choose('a', [['end', 'At one end of a single reading'], ['corner', 'In one corner, where both readings are high'], ['edge', 'Around the edges, away from a comfortable middle'], ['none', 'Spread evenly, with no pattern']], picks.a),
      check: () => picks.a === 'edge', tell: 'Bees need the middle. Too hot, too cold, too damp and too dry are all trouble, so struggling hives surround the steady ones.' },
    { skill: 'Choose what matters', ask: () => 'Which two readings show that pattern together?', body: () => `<div class="q-options two">${g.data.features.map((f, k) => `<label><input type="checkbox" name="b" value="${k}" ${picks.b?.includes(String(k)) ? 'checked' : ''}>${A.instrument(f.key)}<span>${f.name}</span></label>`).join('')}</div>`,
      check: () => picks.b?.length === 2 && picks.b.includes('1') && (picks.b.includes('2') || picks.b.includes('3')), tell: 'Dampness with either temperature reading draws the ring. The probe draws it cleanly. The tag draws it roughly.' },
    { skill: 'Leave something out', ask: () => 'Name a sensor you would leave out, and say why.', body: () => `<label class="q-write">Leave out<select name="c">${['<option value="">Choose a sensor</option>', ...g.data.features.map((f, k) => `<option value="${k}" ${picks.c === String(k) ? 'selected' : ''}>${f.name}</option>`)].join('')}</select></label>` + choose('c2', [['noise', 'The two groups look mixed all along it'], ['copy', 'It measures the same thing as another sensor'], ['price', 'It is the most expensive one'], ['small', 'Its numbers are too small']], picks.c2),
      check: () => (picks.c === '0' && picks.c2 === 'noise') || (['2', '3'].includes(picks.c) && picks.c2 === 'copy'), tell: 'Traffic noise is mixed at every level, so it tells you nothing. The tag and the probe both measure warmth, so paying for both is paying twice.' },
    { skill: 'Work out the cost', ask: () => `You ${change()} and keep everything else. What would the plan cost?`, body: () => `<ul class="q-prices">${g.data.features.map(f => `<li>${f.name}${g.coins(f.price)}</li>`).join('')}<li>Notes on ${run.rows} hives${g.coins(S.rowPrice[run.rows])}</li></ul><p>Your plan now: ${S.picked(run.mask).map(name).join(', ')} and notes on ${run.rows} hives.</p><label class="q-write">New total<input name="d" type="number" inputmode="numeric" min="0" max="30" value="${picks.d ?? ''}"></label>`,
      check: () => Number(picks.d) === S.cost('hive', other()), tell: () => `It would cost ${S.cost('hive', other())} credits.` },
    { skill: 'Match a model', ask: () => `You used “${LRWorlds.rules[run.model].title.toLowerCase()}”. Does it suit this pattern?`, body: () => A.rule(run.model) + choose('e', [['closed', 'Yes. It can close a border around the middle'], ['local', 'Yes. It checks similar hives, so any shape can work'], ['box', 'Yes. Several cutoffs can box in the middle'], ['line', 'Yes. One border separates the two groups'], ['no', 'No. One straight border can’t surround a middle']], picks.e),
      check: () => ({ 0: ['no'], 1: ['closed'], 2: ['local'], 3: ['box'], 4: ['closed'] })[run.model].includes(picks.e), tell: () => run.model ? 'Ranges and bendy borders can close around the middle. Neighbors adapt to any shape. Cutoffs build a box.' : 'A straight border has two sides and no middle, so it cannot surround the steady hives.' },
    { skill: 'Explain a mistake', ask: () => { const i = mistakes()[0]; return i == null ? 'Your model made no mistakes on 100 hives. What could still go wrong next winter?' : `Your model got hive ${i + 1} wrong. It is circled. Why?` }, body: () => { const i = mistakes()[0]; return i == null ? choose('f', [['like', 'A hive could have readings that look like the other group'], ['never', 'Nothing. It is perfect now'], ['bees', 'The bees might learn the rule']], picks.f) : chart(i) + choose('f', [['like', 'Its readings look like the other group'], ['few', 'I have few known hives with readings like these'], ['shape', 'The rule put its border in the wrong place there'], ['luck', 'Models just make random mistakes']], picks.f) },
      check: () => {
        const i = mistakes()[0]
        if (i == null) return picks.f === 'like'
        const r = g.data.validation[i], n = near(r), alike = n.filter(x => x[1] !== r[4]).length
        const truth = []
        if (alike >= 2) truth.push('like')
        if (n[2][0] > .11) truth.push('few')
        if (alike <= 3) truth.push('shape')
        return truth.includes(picks.f)
      }, tell: () => { const i = mistakes()[0]; if (i == null) return 'Good readings can still mislead. Some struggling hives look steady.'; const r = g.data.validation[i], a = near(r).filter(x => x[1] !== r[4]).length; return `Of the five known hives with the closest readings, ${a} belonged to the other group.` } },
    { skill: 'Judge the price', ask: () => { const more = rival.cost - run.cost; return `If you ${change()}, you pay ${Math.abs(more)} ${more > 0 ? 'more' : 'less'}. Wrong calls go from ${wrong(run)} to ${wrong(rival)}. Would you do it?` }, body: () => `<div class="q-versus"><p><small>Now</small>${g.coins(run.cost)}<b>${wrong(run)} wrong</b><span>${run.totals[1] - run.correct[1]} hives missed</span></p><p><small>Changed</small>${g.coins(rival.cost)}<b>${wrong(rival)} wrong</b><span>${rival.totals[1] - rival.correct[1]} hives missed</span></p></div>` + choose('h', verdicts(), picks.h),
      check: () => ['yes-evidence', 'no-evidence'].includes(picks.h), tell: 'Either answer can be right. What counts is weighing the price against the hives it saves or loses.' },
  ]
  function verdicts() {
    const d = wrong(run) - wrong(rival), more = rival.cost - run.cost, c = Math.abs(more), pay = more > 0
    return [['yes-evidence', pay ? `Yes. ${d > 0 ? `${d} fewer wrong ${d === 1 ? 'call is' : 'calls are'}` : 'A more precise reading is'} worth ${c} credits when a missed hive dies` : `Yes. I save ${c} credits and accept ${d >= 0 ? 'the result' : `${-d} more wrong ${d === -1 ? 'call' : 'calls'}`}`],
      ['no-evidence', pay ? `No. ${d > 0 ? `${d} fewer wrong ${d === 1 ? 'call isn’t' : 'calls aren’t'}` : 'No improvement isn’t'} worth ${c} ${c === 1 ? 'credit' : 'credits'}${S.passes('hive', run) ? ', and I already pass the goal' : '. I’d spend them on something that helps more'}` : `No. ${d >= 0 ? 'I trust the precise reading more' : `${-d} more wrong ${d === -1 ? 'call' : 'calls'} could cost hives`}, so I’d keep paying`],
      ['price', 'Yes. The more expensive option is always better'], ['score', 'No. I should never change a plan that already works']]
  }

  async function open(api) {
    g = api; run = g.lastRun()
    if (!run || busy) return
    const old = g.save.exam
    picks = old && old.sig === S.sig(run) ? { ...old.picks } : {}
    at = old && old.sig === S.sig(run) && old.done ? parts.length : 0
    const o = other()
    rival = g.save.runs.find(r => S.sig(r) === S.sig(o))
    if (!rival) {
      busy = true
      g.sheet('Defend your plan', g.say('One moment. I’m working out what a different sensor would change…'))
      try {
        const ks = S.picked(o.mask), row = r => ks.map(k => r[k])
        const m = await fitPlan(o.model, { features: ks.map(k => g.data.features[k].key), train: g.data.train.slice(0, o.rows).map(r => [...row(r), r[4]]), validation: g.data.validation.map(row) }, 'hive')
        rival = { ...o, ...S.score(g.data.validation, m.val), cost: S.cost('hive', o) }
      } catch { busy = false; return g.sheet('Defend your plan', '<p>Training stopped. Close this and try again.</p>') }
      busy = false
      if (!document.getElementById('qSheet')?.open) return
    }
    draw()
  }
  function draw() {
    if (at >= parts.length) return g.save.exam?.first ? result() : tellFirst()
    const p = parts[at]
    g.sheet(p.skill, `<p class="q-steps" role="img" aria-label="Question ${at + 1} of 7">${parts.map((_, i) => `<i ${i === at ? 'data-on' : i < at ? 'data-past' : ''}></i>`).join('')}</p><form class="q-exam" id="qExam"><h3 id="qAsk" tabindex="-1">${p.ask()}</h3>${p.body()}
      <div class="q-row">${at ? `<button type="button" class="q-quiet" data-exam="back">Back</button>` : '<span></span>'}<button class="q-main" ${ready() ? '' : 'disabled'}><span>Next</span>${icon('arrow')}</button></div></form>`, 'exam')
    const form = document.getElementById('qExam')
    form.querySelectorAll('.q-options[role=radiogroup]').forEach(n => n.setAttribute('aria-labelledby', 'qAsk'))
    form.addEventListener('input', () => { read(form); form.querySelector('.q-main').disabled = !ready() })
    form.addEventListener('submit', e => { e.preventDefault(); if (!ready()) return; at++; keep(at >= 7); draw() })
    form.querySelector('[data-exam=back]')?.addEventListener('click', () => { at--; draw() })
    document.getElementById('qAsk').focus({ preventScroll: true })
  }
  const keyOf = ['a', 'b', 'c', 'd', 'e', 'f', 'h']
  const ready = () => { const v = picks[keyOf[at]]; return at === 1 ? v?.length === 2 : at === 2 ? !!v && !!picks.c2 : v != null && v !== '' }
  function read(form) {
    const f = new FormData(form)
    if (at === 1) picks.b = f.getAll('b')
    else for (const [k, v] of f) picks[k] = v
    if (at === 0 && picks.a === undefined) delete picks.a
    keep(false)
  }
  // The first set of answers is the record. Anything after the reveal is practice.
  function keep(done) {
    const e = g.save.exam, same = e?.sig === S.sig(run)
    g.save.exam = { sig: S.sig(run), picks: { ...picks }, done: done || (same && !!e.done), note: e?.note || '', first: same ? e.first || null : null, late: !!e?.late, seen: same ? !!e.seen : !!(e?.first || e?.seen) }
    g.store()
  }
  function tellFirst() {
    g.sheet('Tell Tomas', `<p class="q-lead">Before you see how you did, say it your way.</p>
      <label class="q-write">What did you pay for, what did you leave out, and what could still go wrong?<textarea id="qDefense" rows="5" maxlength="1200">${safe(g.save.exam?.note || '')}</textarea></label>
      <div class="q-row"><button type="button" class="q-quiet" data-exam="back">Back</button><button type="button" class="q-main" data-exam="reveal"><span>See how I did</span>${icon('arrow')}</button></div>`, 'exam')
    const n0 = document.getElementById('qSheet'), t = document.getElementById('qDefense')
    t.addEventListener('input', () => { g.save.exam.note = t.value; g.store() })
    n0.querySelector('[data-exam=back]').addEventListener('click', () => { at--; draw() })
    n0.querySelector('[data-exam=reveal]').addEventListener('click', () => { Object.assign(g.save.exam, { first: { ...picks }, late: !t.value.trim() }); g.store(); draw() })
    t.focus({ preventScroll: true })
  }
  // Mark a set of answers without disturbing the ones on screen.
  const using = (set, f) => { const now = picks; picks = set; try { return f() } finally { picks = now } }
  const points = () => parts.map(p => !!p.check())
  const reveal = p => typeof p.tell === 'function' ? p.tell() : p.tell
  function result() {
    const e = g.save.exam, ok = points(), n = ok.filter(Boolean).length, first = using(e.first, points).filter(Boolean).length, again = JSON.stringify(e.first) !== JSON.stringify(picks)
    g.sheet('Your defense', `<div class="q-marks"><p><b>${n}<small> of 7</small></b>Reasoning</p><p><b>${g.num(run.score)}</b>Model score</p></div>
      <p class="q-lead">${n === 7 ? 'You can defend every credit.' : n >= 5 ? 'A strong defense. Look at what’s left.' : n >= 3 ? 'Some of this holds up. The rest is worth another look.' : 'Your model may work, but you can’t explain it yet.'}</p>
      <p class="q-fine">${again ? `Your first answers earned ${first} of 7. Those are the ones in your file.` : 'These are marked separately. A cheaper plan with a lower score can still earn seven.'}</p>
      <ol class="q-answers">${parts.map((p, i) => `<li data-ok="${ok[i]}">${icon(ok[i] ? 'check' : 'close')}<div><b>${p.skill}</b><p>${reveal(p)}</p></div></li>`).join('')}</ol>
      ${e.late ? `<label class="q-write">What would you tell Tomas now?<textarea id="qDefense" rows="4" maxlength="1200">${safe(e.note)}</textarea></label>` : `<div class="q-chosen"><b>What you told Tomas</b><p>${safe(e.note)}</p></div>`}
      <label class="q-code">Class code, no names <input id="qExamCode" maxlength="12" autocomplete="off" value="${safe(g.code())}"></label>
      <div class="q-row wrap"><button type="button" class="q-quiet" data-exam="again">Try again for practice</button><button type="button" class="q-main" data-exam="save"><span>Download</span>${icon('download')}</button></div>`, 'exam')
    const n0 = document.getElementById('qSheet')
    n0.querySelector('[data-exam=again]').addEventListener('click', () => { at = 0; draw() })
    n0.querySelector('[data-exam=save]').addEventListener('click', file)
    document.getElementById('qDefense')?.addEventListener('input', e => { g.save.exam.note = e.target.value; g.store() })
    document.getElementById('qExamCode').addEventListener('input', e => { const v = e.target.value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12); e.target.value = v; g.setCode(v) })
  }
  const spoken = i => {
    const p = parts[i], label = (list, v) => list.find(x => x[0] === v)?.[1] || v
    const lists = { 0: { end: 'At one end of a single reading', corner: 'In one corner, where both readings are high', edge: 'Around the edges, away from a comfortable middle', none: 'Spread evenly, with no pattern' }, 5: { like: 'Its readings look like the other group', few: 'Few known hives with readings like these', shape: 'The rule put its border in the wrong place there', luck: 'Models make random mistakes', never: 'Nothing', bees: 'The bees might learn the rule' }, 4: { closed: 'It can close a border around the middle', local: 'It checks similar hives', box: 'Several cutoffs can box in the middle', line: 'One border separates the two groups', no: 'It does not. One straight border can’t surround a middle' } }
    if (i === 1) return (picks.b || []).map(k => name(+k)).join(' + ')
    if (i === 2) return `${name(+picks.c)} · ${{ noise: 'The groups look mixed all along it', copy: 'It measures the same thing as another sensor', price: 'It is the most expensive one', small: 'Its numbers are too small' }[picks.c2]}`
    if (i === 3) return `${picks.d} credits (correct total ${S.cost('hive', other())})`
    if (i === 6) return label(verdicts(), picks.h)
    return lists[i][picks[keyOf[i]]]
  }
  function file() {
    const e = g.save.exam, now = points().filter(Boolean).length, again = JSON.stringify(e.first) !== JSON.stringify(picks)
    picks = using(e.first, () => ({ ...picks }))
    const ok = points(), lines = ['LabelRush · Winter Hives defense', 'Simulated final challenge · Reasoning is marked apart from the model score' + (S.season('hive') > 1 ? ' · Season ' + S.season('hive') : ''), ...(g.code() ? ['Class code · ' + g.code()] : []),
      `Plan · ${g.planWords(run)} · ${run.cost} credits`, `Reasoning · ${ok.filter(Boolean).length} of 7`, `Model score · ${(run.score / 100).toFixed(2)}% on 100 hives · goal ${g.data.goal}%`, '']
    parts.forEach((p, i) => lines.push(`${i + 1}. ${p.skill} · ${ok[i] ? '1' : '0'}`, '   ' + p.ask(), '   Answer: ' + spoken(i)))
    lines.push('', 'In their own words', (g.save.exam?.note || '').trim() || 'No explanation recorded.', '', 'All runs')
    for (const r of g.save.runs) lines.push(`${g.planWords(r)} · ${r.cost} credits · ${(r.score / 100).toFixed(2)}%`)
    lines.push('', 'The seven answers above are the first ones given, before any were shown.')
    if (e.seen) lines.push('This learner had already seen the answers for another plan.')
    if (e.late) lines.push('The learner’s own words were written after the answers were shown.')
    if (again) lines.push(`A later practice try earned ${now} of 7.`)
    lines.push('Season 1 uses the same hives on every device. For a fair second try, start a new season from the menu.')
    sendFile(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }), 'LabelRush-hives-defense' + (g.code() ? '-' + g.code() : '') + '.txt')
    picks = { ...e.picks }
  }
  return Object.freeze({ open })
})()
