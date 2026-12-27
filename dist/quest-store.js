// Level progress. Trials keep the budget format, so the workbench, the teacher
// page and exports all read the same record. The surveys changed in v2, and a
// v1 prediction cannot be scored against new sites. Old trials are left alone
// and their notes can still be downloaded.
//
// Prices, scores and totals are never trusted from storage. They are worked
// out again from the stored predictions each time a level opens.
window.LRQuestStore = (() => {
  'use strict'
  const trialsKey = 'labelrush.optimise.v2.', questKey = 'labelrush.quest.v1.', oldKey = 'labelrush.optimise.v1.'
  const rowPrice = Object.freeze({ 12: 2, 48: 4, 144: 6 }), purse = 12
  const stages = ['brief', 'map', 'shop', 'compare', 'model', 'send', 'refit']
  const cache = new Map()
  let blocked = false

  // Four seasons per world. Each is a new survey of the same place, with the same
  // rules, prices and goal, and its own saved progress. In some, one sensor or one
  // pack of notes can't be had, so the old plan isn't always an answer.
  const seasonKey = 'labelrush.season.v1', seasonCount = 4, merged = new Map()
  let seasons = null
  const season = id => {
    if (!seasons) { const q = parse(seasonKey); seasons = q && typeof q === 'object' ? q : {} }
    const n = seasons[id]
    return Number.isInteger(n) && n >= 1 && n <= seasonCount ? n : 1
  }
  const slot = id => season(id) === 1 ? id : id + '.s' + season(id)
  const first = id => id === 'hive' ? QuestData.hive : BudgetData[id]
  function data(id) {
    const n = season(id)
    if (n === 1) return first(id)
    const key = slot(id)
    if (!merged.has(key)) merged.set(key, { ...first(id), ...QuestSeasons[id][n - 2] })
    return merged.get(key)
  }
  const places = id => season(id) === 1 ? QuestData.places[id] : data(id).places
  // The next season opens with whatever can still be had of the last plan. What
  // the player found out about the place comes along too.
  function nextSeason(id) {
    const from = load(id), carry = plan(best(id, from.runs) || from.runs.find(r => sig(r) === from.last) || from), was = season(id), n = was % seasonCount + 1
    seasons[id] = n
    try { localStorage.setItem(seasonKey, JSON.stringify(seasons)) } catch { blocked = true }
    const s = load(id)
    if (!offered(id, carry)) { const { gone, short } = data(id); if (gone >= 0) carry.mask &= ~(1 << gone); if (carry.rows === short) carry.rows = 12 }
    for (const [k, t] of Object.entries(from.finds)) s.finds[k] ||= (/^Season \d/.test(t) ? '' : `Season ${was}. `) + t
    if (!s.runs.length && !s.briefed) Object.assign(s, carry, { known: carry.mask, axes: picked(carry.mask).slice(0, 2), tried: 0, lazy: true })
    store(id)
    return n
  }
  const picked = mask => [0, 1, 2, 3].filter(k => mask >> k & 1)
  const cost = (id, plan) => picked(plan.mask).reduce((sum, k) => sum + data(id).features[k].price, rowPrice[plan.rows])
  const sig = p => [p.mask, p.rows, p.model].join('/')
  const legal = p => !!p && Number.isInteger(p.mask) && p.mask >= 0 && p.mask < 16 && p.rows in rowPrice &&
    Number.isInteger(p.model) && p.model >= 0 && p.model < 5
  const plan = p => ({ mask: p.mask, rows: p.rows, model: p.model })
  const offered = (id, p) => { const { gone, short } = data(id); return !(gone >= 0 && p.mask >> gone & 1) && p.rows !== short }
  const bits = (a, n) => Array.isArray(a) && a.length === n && a.every(x => x === 0 || x === 1)
  const passes = (id, run) => !!run && run.score >= data(id).goal * 100

  function score(rows, val) {
    return { ...LRModel.evaluate(rows.map(r => [0, 0, r[4]]), val), val }
  }
  function best(id, runs = load(id).runs) {
    // A plan that slipped on the 200 further sites is not a best plan.
    return runs.filter(r => passes(id, r) && (!r.test || r.test.score >= data(id).goal * 100)).sort((a, b) => a.cost - b.cost || b.score - a.score)[0]
  }
  const blank = () => ({
    stage: 'brief', briefed: false, mask: 0, rows: 12, model: 0, known: 0, fresh: 0, freshRows: false,
    axes: [], cuts: {}, tapped: 0, tried: null, last: null, prev: null, shown: null, finds: {}, weigh: 5, lazy: false, line: null,
    exam: null, trip: 0, landed: 0, sharp: 0, runs: [], notes: {}, chosen: {},
  })

  function parse(key) {
    try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
  }
  function load(id) {
    const at = slot(id)
    if (cache.has(at)) return cache.get(at)
    const s = blank(), d = data(id), old = parse(trialsKey + at), q = parse(questKey + at)
    if (Array.isArray(old?.runs)) for (const r of old.runs.slice(0, 225)) {
      if (!legal(r) || !r.mask || !bits(r.val, d.validation.length) || cost(id, r) > purse || !offered(id, r)) continue
      const run = { ...plan(r), ...score(d.validation, r.val), cost: cost(id, r) }
      if (bits(r.test?.val, d.test.length)) run.test = score(d.test, r.test.val)
      const ks = picked(r.mask), row = v => ks.map(k => v[k])
      if (r.how && LRWhy.valid(r.how, r.model, d.train.slice(0, r.rows).map(v => [...row(v), v[4]]), d.validation.map(row), r.val)) run.how = r.how
      s.runs.push(run)
    }
    if (old?.notes) for (const [k, v] of Object.entries(old.notes))
      if (/^\d{1,2}\/(12|48|144)\/[0-4]$/.test(k) && typeof v === 'string') s.notes[k] = v.slice(0, 1200)
    // A save from the earlier interface has trials but no expedition. Start
    // at the briefing and keep every reading those trials already paid for.
    s.known = s.runs.reduce((m, r) => m | r.mask, 0)
    if (q && legal(q) && cost(id, q) <= purse && offered(id, q)) {
      Object.assign(s, plan(q))
      s.briefed = q.briefed === true
      s.stage = stages.includes(q.stage) ? q.stage : 'map'
      s.known |= q.mask | (Number.isInteger(q.known) ? q.known & 15 : 0)
      s.fresh = Number.isInteger(q.fresh) ? q.fresh & q.mask : 0
      s.freshRows = q.freshRows === true
      if (Array.isArray(q.axes)) s.axes = q.axes.filter(k => Number.isInteger(k) && s.known >> k & 1).slice(0, 2)
      if (q.cuts) for (const k of [0, 1, 2, 3]) if (Number.isInteger(q.cuts[k]) && q.cuts[k] >= 0) s.cuts[k] = q.cuts[k]
      s.tapped = Number(q.tapped) || 0
      s.tried = Number.isInteger(q.tried) ? q.tried : null
      s.last = typeof q.last === 'string' && s.runs.some(r => sig(r) === q.last) ? q.last : null
      s.prev = typeof q.prev === 'string' && s.runs.some(r => sig(r) === q.prev) ? q.prev : null
      s.shown = typeof q.shown === 'string' && Object.hasOwn(LRWorlds.finds, q.shown) ? q.shown : null
      if (q.finds) for (const k of Object.keys(LRWorlds.finds)) if (typeof q.finds[k] === 'string') s.finds[k] = q.finds[k].slice(0, 240)
      if (q.chosen) for (const [k, v] of Object.entries(q.chosen)) if (/^\d{1,2}\/(12|48|144)\/[0-4]$/.test(k) && typeof v === 'string') s.chosen[k] = v.slice(0, 1200)
      s.weigh = Math.min(20, Math.max(1, Number(q.weigh) || 5))
      s.lazy = q.lazy === true
      for (const k of ['trip', 'landed', 'sharp']) if (Number.isInteger(q[k]) && q[k] >= 0 && q[k] < 1e4) s[k] = q[k]
      if (q.exam && typeof q.exam === 'object') s.exam = q.exam
      if (s.stage === 'refit' && !s.last) s.stage = 'model'
      if (['send'].includes(s.stage) && !s.last) s.stage = 'model'
      if (['compare', 'model'].includes(s.stage) && !s.known) s.stage = 'shop'
    }
    cache.set(at, s)
    return s
  }
  function store(id) {
    const s = load(id)
    try {
      const { runs, notes, ...rest } = s
      const trials = JSON.stringify({ runs: runs.map(({ cost: _c, totals: _t, correct: _r, ...r }) => ({ ...plan(r), val: r.val, ...(r.how ? { how: r.how } : {}), ...(r.test ? { test: { val: r.test.val } } : {}) })), plan: plan(s), notes })
      localStorage.setItem(questKey + slot(id), JSON.stringify(rest))
      localStorage.setItem(trialsKey + slot(id), trials)
      blocked = false
    } catch { blocked = true }
    return !blocked
  }
  function clear(id) {
    try { localStorage.removeItem(questKey + slot(id)); localStorage.removeItem(trialsKey + slot(id)) } catch { blocked = true }
    cache.delete(slot(id))
  }
  function legacy(id) {
    const o = parse(oldKey + id)
    if (!o?.notes || !Object.values(o.notes).some(v => typeof v === 'string' && v.trim())) return ''
    return ['LabelRush · notes from an earlier version · ' + id, 'These plans used an older survey, so their scores are not comparable.', ''].concat(Object.entries(o.notes).filter(([, v]) => typeof v === 'string' && v.trim()).map(([k, v]) => {
      const [mask, rows, model] = k.split('/').map(Number)
      return picked(mask).map(i => data(id).features[i]?.name).join(' + ') + ` · ${rows} rows · ${FieldModels[model]?.name || ''}\n${v}\n`
    })).join('\n')
  }
  // For a shared computer. Removes every LabelRush record in this browser.
  function clearAll() {
    try { for (const k of Object.keys(localStorage)) if (/^(label-?rush|fieldwork|lr[.-])/i.test(k)) localStorage.removeItem(k); sessionStorage.clear() } catch { blocked = true }
    cache.clear(); seasons = {}
  }
  // Another tab or the workbench may have written since. Read again on entry.
  const forget = id => { if (!blocked) { seasons = null; cache.delete(slot(id)) } }
  function progress(id) {
    const s = load(id), win = best(id, s.runs)
    const started = s.briefed || s.runs.length > 0
    return { win, started, runs: s.runs.length, finds: Object.keys(s.finds).length, ace: !!win && win.cost <= data(id).stretch }
  }
  return Object.freeze({ data, places, season, seasonCount, slot, nextSeason, load, store, clear, clearAll, legacy, forget, progress, cost, offered, sig, plan, picked, passes, best, score, rowPrice, purse, trialsKey, questKey, get blocked() { return blocked } })
})()
