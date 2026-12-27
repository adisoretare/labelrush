// Why the model made one call. Each answer follows the rule it really learned,
// step by step, and gives up if those steps don't lead to the call it made.
;(() => {
  'use strict'
  const sum = (a, f) => a.reduce((t, x, i) => t + f(x, i), 0)
  const gap = (a, b) => sum(a, (v, k) => (v - b[k]) ** 2)
  const finite = a => Array.isArray(a) && a.every(Number.isFinite)

  // Notes are rows of [reading, …, label], holding only the readings on board.
  function rule(how, model, notes) {
    const n = notes.length, width = notes[0].length - 1, group = g => notes.filter(r => r[width] === g)
    if (model === 0 && how?.line) {
      const w = how.line.slice(0, -1), b = how.line.at(-1), size = Math.hypot(...w), mean = w.map((_, k) => sum(notes, r => r[k]) / n)
      const f = x => sum(w, (v, k) => v * x[k]) + b
      return { call: x => +(f(x) > 0), far: x => Math.abs(f(x)) / size, push: x => w.map((v, k) => v * (x[k] - mean[k])) }
    }
    if (model === 1) {
      const all = notes.map(r => r.slice(0, width)), spread = a => { const m = sum(a, v => v) / a.length; return [m, sum(a, v => (v - m) ** 2) / a.length] }
      const small = 1e-9 * Math.max(...all[0].map((_, k) => spread(all.map(r => r[k]))[1]))
      const usual = [0, 1].map(g => all[0].map((_, k) => { const [m, v] = spread(group(g).map(r => r[k])); return [m, v + small] }))
      const fit = (g, k, v) => { const [m, s] = usual[g][k]; return -.5 * Math.log(s) - (v - m) ** 2 / (2 * s) }
      const push = x => all[0].map((_, k) => fit(1, k, x[k]) - fit(0, k, x[k])), base = Math.log(group(1).length / group(0).length)
      return { call: x => +(sum(push(x), v => v) + base > 0), push }
    }
    if (model === 2) {
      const three = x => notes.map((r, i) => [gap(x, r), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, Math.min(3, n)).map(a => a[1])
      return { near: three, call: x => { const near = three(x); return +(sum(near, i => notes[i][width]) * 2 > near.length) } }
    }
    if (model === 3 && how?.cuts) {
      const [k, at, left, right, says] = how.cuts
      const walk = x => { const path = []; let i = 0; while (left[i] >= 0 && path.length < 60) { const low = Math.fround(x[k[i]]) <= at[i]; path.push([k[i], low, at[i]]); i = low ? left[i] : right[i] } return { end: i, path } }
      return { call: x => says[walk(x).end], path: x => walk(x).path, alike: x => { const end = walk(x).end; return notes.filter(r => walk(r).end === end) } }
    }
    if (model === 4 && how?.bend) {
      const [points, pull, b, tight] = how.bend, call = x => +(sum(points, (p, i) => pull[i] * Math.exp(-tight * gap(x, p))) + b > 0)
      // Step outward in many directions until the call flips.
      const ways = width === 1 ? [[1], [-1]] : width === 2 ? Array.from({ length: 72 }, (_, i) => [Math.cos(i * Math.PI / 36), Math.sin(i * Math.PI / 36)]) :
        Array.from({ length: 3 ** width }, (_, i) => Array.from({ length: width }, (_, k) => Math.floor(i / 3 ** k) % 3 - 1)).filter(v => v.some(Boolean)).map(v => v.map(c => c / Math.hypot(...v)))
      return { call, far: x => { const side = call(x); for (let d = .01; d <= 1; d += .01) if (ways.some(v => call(x.map((c, k) => c + d * v[k])) !== side)) return d; return 1 } }
    }
    return null
  }
  // Keep a saved rule only when it reproduces every call it is meant to explain.
  function valid(how, model, notes, rows, calls) {
    try {
      const flat = Object.values(how).flat(3)
      if (!finite(flat) || flat.length > 4000) return false
      const r = rule(how, model, notes)
      return !!r && rows.every((x, i) => r.call(x) === calls[i])
    } catch { return false }
  }
  // Plain sentences. `t` supplies the words of this world.
  function explain(how, model, notes, x, called, t) {
    const r = rule(how, model, notes)
    if (!r || r.call(x) !== called) return ''
    const { site, sites, names, features, show, words } = t, group = names[called], other = names[1 - called], say = k => `${features[k]} ${show(x[k])}`
    const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), cap = s => s[0].toUpperCase() + s.slice(1)
    const far = d => { const n = Math.round(d * 100); return n < 1 ? 'right at the border' : `${n} ${n === 1 ? 'point' : 'points'} past the border` }
    const pushes = () => { const s = called ? 1 : -1, p = r.push(x).map((v, k) => [v * s, k]).sort((a, b) => b[0] - a[0]); return [p.filter(v => v[0] > 0), p.filter(v => v[0] < 0).reverse()] }
    if (model === 0 || model === 4) {
      const first = `The ${model ? 'bendy border' : 'line'} puts this ${site} on the <b>${group}</b> side, ${far(r.far(x))}.`
      if (model || x.length < 2) return first
      const [up, down] = pushes()
      return up.length ? `${first} ${cap(say(up[0][1]))} pushed it there most.${down.length && -down[0][0] > .25 * up[0][0] ? ` ${cap(say(down[0][1]))} pulled the other way, but not enough.` : ''}` : first
    }
    if (model === 1) {
      const [up, down] = pushes(), be = a => a.length > 1 ? 'are' : 'is'
      if (!up.length) return `These readings are a little more usual for ${other}. But the notes hold more ${group}, and that tipped it.`
      const a = `${cap(list(up.map(v => say(v[1]))))} ${be(up)} more usual for <b>${group}</b>.`
      return down.length ? `${a} ${cap(list(down.map(v => say(v[1]))))} ${be(down)} more usual for ${other}, but that counted for less.` : a
    }
    if (model === 2) {
      const near = r.near(x), votes = near.filter(i => notes[i].at(-1) === called).length
      return `Its ${words(near.length)} closest known ${sites} are ${list(near.map(i => String(i + 1)))}. ${votes === near.length ? 'All' : cap(words(votes))} ${votes === near.length ? `${words(votes)} were` : votes > 1 ? 'were' : 'was'} ${group}, so it voted <b>${group}</b>.`
    }
    const span = {}
    for (const [k, low, at] of r.path(x)) { span[k] ||= [-Infinity, Infinity]; low ? span[k][1] = Math.min(span[k][1], at) : span[k][0] = Math.max(span[k][0], at) }
    const cut = v => Math.round(v * 100), steps = Object.entries(span).map(([k, [a, b]]) => `${features[k]} ${a > -Infinity && b < Infinity ? `between ${cut(a)} and ${cut(b)}` : b < Infinity ? 'below ' + cut(b) : 'above ' + cut(a)}`)
    const alike = r.alike(x), same = alike.filter(v => v.at(-1) === called).length
    return `Its cutoffs lead to ${list(steps)}. ${alike.length === 1 ? `Only one known ${site} is in there, and it was <b>${group}</b>.` : `${cap(words(alike.length))} known ${sites} are in there, and ${same === alike.length ? 'all' : 'most'} were <b>${group}</b>.`}`
  }
  window.LRWhy = Object.freeze({ rule, valid, explain })
})()
