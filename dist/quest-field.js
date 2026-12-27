// The field. One set of marks is a map, then a line-up, then a scatter plot.
// A mark keeps its number, shape and colour through every view, so a point in
// a plot is always the place the player tapped on the map.
window.LRField = (() => {
  'use strict'
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
  // Fewest sites on the wrong side of one cutoff, whichever side is which.
  function cutMix(sites, k, at) {
    let wrong = 0
    for (const s of sites) wrong += (s.v[k] > at) !== !!s.label
    return Math.min(wrong, sites.length - wrong)
  }
  function zoneMix(sites, k, a, b) {
    let wrong = 0
    for (const s of sites) wrong += (s.v[k] > a && s.v[k] < b) !== !!s.label
    return Math.min(wrong, sites.length - wrong)
  }
  function bestCut(sites, k) {
    const cuts = [-.01, ...sites.map(s => s.v[k])]
    return Math.min(...cuts.map(c => cutMix(sites, k, c)))
  }
  const side = (l, x, y) => (l[2] - l[0]) * (y - l[1]) - (l[3] - l[1]) * (x - l[0]) > 0
  function lineMix(sites, ks, l) {
    let wrong = 0
    for (const s of sites) wrong += side(l, s.v[ks[0]], s.v[ks[1]]) !== !!s.label
    return Math.min(wrong, sites.length - wrong)
  }

  function create(el, hooks = {}) {
    el.innerHTML = `<div class="qf-land"></div><canvas class="qf-region" width="100" height="100" aria-hidden="true"></canvas>
      <svg class="qf-axes" aria-hidden="true"></svg><div class="qf-marks" aria-hidden="true"></div><div class="qf-words" aria-hidden="true"></div><div class="qf-tools"></div><div class="qf-ride" aria-hidden="true"></div>`
    const $ = s => el.querySelector(s)
    const marks = $('.qf-marks'), axes = $('.qf-axes'), words = $('.qf-words'), tools = $('.qf-tools'), region = $('.qf-region'), ride = $('.qf-ride')
    let sites = [], view = { kind: 'map' }, spots = [], W = 0, H = 0, R = 9, pad, picked = -1, nodes = []

    function setSites(list, key) {
      // Reuse nodes so a bigger notebook adds marks beside the ones already known.
      const keep = marks.dataset.key === key ? nodes.length : 0
      if (marks.dataset.key !== key) { marks.replaceChildren(); nodes = [] }
      marks.dataset.key = key
      while (nodes.length > list.length) nodes.pop().remove()
      sites = list
      list.forEach((s, i) => {
        if (!nodes[i]) {
          const n = document.createElement('i')
          n.innerHTML = '<b></b>'
          marks.append(n)
          nodes[i] = n
          if (i >= keep && keep) n.dataset.new = ''
        }
        nodes[i].className = 'qm k' + s.label
        nodes[i].style.setProperty('--i', i)
        nodes[i].dataset.state = s.state || 'known'
      })
      if (picked >= list.length) picked = -1
    }
    function swarm(list, laneTop, laneBottom, k) {
      // Mirrored stacks. One group climbs above the scale, the other hangs below.
      const mid = (laneTop + laneBottom) / 2, step = R * 2 + 1, placed = [[], []]
      const room = (laneBottom - laneTop) / 2 - 4
      // A site we're still asking about sits on the line, so its place gives nothing away.
      list.filter(i => sites[i].state === 'ask').forEach(i => { spots[i] = [pad.l + sites[i].v[k] * (W - pad.l - pad.r), mid] })
      list.filter(i => sites[i].state !== 'ask').map(i => [sites[i].v[k], i]).sort((a, b) => a[0] - b[0]).forEach(([v, i]) => {
        const x = pad.l + v * (W - pad.l - pad.r), up = sites[i].label
        let level = 0
        while (placed[up].some(p => p.level === level && Math.abs(p.x - x) < step)) level++
        placed[up].push({ x, level })
        const squeeze = Math.min(step, Math.max(4, (room - R - 6) / 9))
        const off = R + 7 + level * (level > 7 ? squeeze : Math.min(step, squeeze * 1.6))
        spots[i] = [x, up ? mid - off : mid + off]
      })
    }
    function place() {
      W = el.clientWidth; H = el.clientHeight
      if (!W || !H) return
      const small = W < 560, n = sites.length
      const plot = view.kind !== 'map'
      R = n > 100 ? (small ? 4.5 : 6.5) : n > 20 ? (small ? 6 : 8.5) : (small ? 9.5 : 13)
      if (view.kind === 'map' && n > 50 && n <= 100) R = small ? 6 : 9
      pad = plot ? { l: small ? 47 : 66, r: small ? 16 : 34, t: small ? 18 : 30, b: small ? 46 : 62 } : { l: small ? 20 : 40, r: small ? 20 : 40, t: small ? 20 : 34, b: small ? 20 : 34 }
      if (plot && tools.childElementCount && view.tool !== 'line') pad.t += small ? 14 : 12
      el.style.setProperty('--r', R + 'px')
      el.dataset.view = view.kind
      const w = W - pad.l - pad.r, h = H - pad.t - pad.b
      spots = []
      if (view.kind === 'map') {
        if (view.tray) {
          const cols = Math.ceil(Math.sqrt(n * w / h)), rows = Math.ceil(n / cols)
          sites.forEach((s, i) => { spots[i] = [pad.l + (i % cols + .5) * w / cols, pad.t + (Math.floor(i / cols) + .5) * h / rows] })
        } else sites.forEach((s, i) => { spots[i] = [pad.l + s.at[0] * w, pad.t + (1 - s.at[1]) * h] })
      }
      if (view.kind === 'line') {
        const all = sites.map((_, i) => i)
        if (view.split != null) {
          const gap = small ? 26 : 34, half = (h - gap) / 2
          swarm(all.filter(i => sites[i].v[view.split] >= .5), pad.t + 14, pad.t + half, view.ks[0])
          swarm(all.filter(i => sites[i].v[view.split] < .5), pad.t + half + gap + 8, H - pad.b, view.ks[0])
        } else swarm(all, pad.t, H - pad.b, view.ks[0])
      }
      if (view.kind === 'spread') sites.forEach((s, i) => { spots[i] = [pad.l + s.v[view.ks[0]] * w, pad.t + (1 - s.v[view.ks[1]]) * h] })
      // A new mark appears where it belongs. Only marks already on screen travel.
      const fresh = nodes.filter(n => !n.style.transform)
      fresh.forEach(n => { n.style.transition = 'none' })
      nodes.forEach((node, i) => {
        node.style.transform = `translate(${spots[i][0].toFixed(1)}px,${spots[i][1].toFixed(1)}px)`
        node.toggleAttribute('data-picked', i === picked)
      })
      if (fresh.length) { void el.offsetWidth; fresh.forEach(n => { n.style.transition = '' }) }
      drawAxes(w, h, small)
      drawRegion(w, h)
      drawTools(w, h)
    }
    function word(x, y, text, cls = '') {
      return `<span class="${cls}" style="left:${x}px;top:${y}px">${text}</span>`
    }
    function drawAxes(w, h, small) {
      let s = '', t = ''
      const x0 = pad.l, x1 = pad.l + w, y0 = pad.t, y1 = pad.t + h
      const ink = 'stroke="currentColor"'
      const lab = view.labels || []
      const ticks = small ? [.5] : [.25, .5, .75]
      if (view.kind === 'line') {
        const lanes = view.split != null ? [[pad.t + 14, pad.t + (h - (small ? 26 : 34)) / 2], [pad.t + (h - (small ? 26 : 34)) / 2 + (small ? 26 : 34) + 8, H - pad.b]] : [[y0, y1]]
        lanes.forEach(([a, b], i) => {
          const mid = (a + b) / 2
          s += `<path d="M${x0} ${mid}H${x1}" ${ink} stroke-width="3" stroke-linecap="round"/>` + [0, .25, .5, .75, 1].map(q => `<path d="M${x0 + q * w} ${mid - 6}v12" ${ink} stroke-width="2"/>`).join('')
          if (!i) ticks.forEach(q => { t += word(x0 + q * w, y1 + 12, q * 100, 'tick mid') })
          if (view.split != null) t += word(x0, a - (small ? 14 : 16), view.lanes[i], 'lane')
          if (!i && !(small && view.split != null)) { t += word(x0 - 8, y0 - (small ? 12 : 8), view.groups[1], 'grp up'); t += word(x0 - 8, y1 - (small ? 14 : 20), view.groups[0], 'grp') }
        })
        t += word(x0, y1 + 12, '◂ ' + lab[0].ends[0], 'end') + word(x1, y1 + 12, lab[0].ends[1] + ' ▸', 'end right') + word((x0 + x1) / 2, y1 + (small ? 26 : 32), lab[0].name, 'title mid')
      }
      if (view.kind === 'spread') {
        s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" ${ink} opacity=".32" stroke-width="1.5"/><path d="M${x0} ${y0}V${y1}H${x1}" fill="none" ${ink} stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` + [.25, .5, .75].map(q => `<path d="M${x0 + q * w} ${y0}v${h}M${x0} ${y0 + q * h}h${w}" ${ink} opacity=".13" stroke-width="1.5"/>`).join('')
        t += word(x0, y1 + 9, '◂ ' + lab[0].ends[0], 'end') + word(x1, y1 + 9, lab[0].ends[1] + ' ▸', 'end right') + word((x0 + x1) / 2, y1 + (small ? 23 : 28), lab[0].name, 'title mid')
        const lowRoom = h < 190
        ticks.forEach(q => { t += word(x0 + q * w, y1 + 9, q * 100, 'tick mid'); if (!small && h > 330) t += word(x0 - 8, y1 - q * h - 10, q * 100, 'tick right') })
        if (!lowRoom) t += word(x0 - (small ? 8 : 10), y1, '◂ ' + lab[1].ends[0], 'end tall') + word(x0 - (small ? 8 : 10), y0, lab[1].ends[1] + ' ▸', 'end tall right')
        t += word(x0 - (lowRoom ? 12 : small ? 28 : 34), y0 + h / 2, lab[1].name + (lowRoom ? ' ▸' : ''), 'title tall mid')
      }
      if (view.kind === 'map' && view.tray && sites.length) {
        const cols = Math.ceil(Math.sqrt(sites.length * w / h)), rows = Math.ceil(sites.length / cols), cw = w / cols, ch = h / rows, q = Math.min(cw, ch) * .42
        s += `<rect x="${pad.l * .35}" y="${pad.t * .35}" width="${W - pad.l * .7}" height="${H - pad.t * .7}" rx="18" fill="#0d252ef0" stroke="#6f8f98" stroke-width="3"/>` + spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#071820" stroke="#3f5f69" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${q * .84}" fill="none" stroke="#56767f" stroke-width="${q * .2}" stroke-dasharray="${q * .33} ${q * .33}"/>`).join('')
      }
      axes.setAttribute('viewBox', `0 0 ${W} ${H}`)
      axes.innerHTML = s
      words.innerHTML = t
    }
    // The painted area is the worker's own answer for a grid of readings.
    function drawRegion(w, h) {
      const g = view.grid
      region.hidden = !g
      if (!g) return
      Object.assign(region.style, { left: pad.l + 'px', top: pad.t + 'px', width: w + 'px', height: h + 'px' })
      const c = region.getContext('2d'), im = c.createImageData(100, 100), [a, b] = view.tints
      const flat = g.length === 100
      for (let i = 0; i < 10000; i++) {
        const on = flat ? g[i % 100] : g[i]
        // Dither the second group so the two areas differ without colour.
        const line = on && (i % 100 + Math.floor(i / 100)) % 5 === 0
        const q = on ? b : a
        im.data.set([q[0], q[1], q[2], on ? (line ? 150 : 92) : 58], i * 4)
      }
      c.putImageData(im, 0, 0)
    }

    // Player tools. Each one works by dragging and by keyboard.
    let state = {}
    function drawTools(w, h) {
      const t = view.tool
      if (!t) { tools.replaceChildren(); return }
      if (tools.dataset.tool !== t) {
        tools.dataset.tool = t
        tools.innerHTML = t === 'line' ? [0, 1].map(i => `<button type="button" class="qf-knob" data-end="${i}"></button>`).join('') :
          (t === 'zone' ? [0, 1] : [0]).map(i => `<div class="qf-gate" data-gate="${i}"><span class="qf-grip"></span></div>`).join('') + (t === 'zone' ? '<div class="qf-band"></div>' : '')
        tools.insertAdjacentHTML('beforeend', '<span class="qf-side"></span>'.repeat(t === 'zone' ? 1 : 2))
      }
      if (t === 'line') {
        const l = state.line
        const X = q => pad.l + q * w, Y = q => pad.t + (1 - q) * h
        tools.querySelectorAll('.qf-knob').forEach((b, i) => {
          b.style.left = X(l[i * 2]) + 'px'; b.style.top = Y(l[i * 2 + 1]) + 'px'
          b.setAttribute('aria-label', `Border end ${i + 1}. ${view.labels[0].name} ${Math.round(100 * l[i * 2])}, ${view.labels[1].name} ${Math.round(100 * l[i * 2 + 1])}. Move with the arrow keys.`)
        })
        const dx = l[2] - l[0], dy = l[3] - l[1], far = 4 / Math.max(.02, Math.hypot(dx, dy))
        axes.insertAdjacentHTML('beforeend', `<clipPath id="qfClip"><rect x="${pad.l}" y="${pad.t}" width="${w}" height="${h}"/></clipPath><path clip-path="url(#qfClip)" d="M${X(l[0] - dx * far)} ${Y(l[1] - dy * far)}L${X(l[2] + dx * far)} ${Y(l[3] + dy * far)}" class="qf-border"/>`)
      } else {
        const at = t === 'zone' ? state.zone : [state.cut]
        tools.querySelectorAll('.qf-gate').forEach((g, i) => { g.style.left = pad.l + at[i] * w + 'px'; g.style.top = pad.t - 12 + 'px'; g.style.height = h + 12 + 'px' })
        const band = tools.querySelector('.qf-band')
        if (band) Object.assign(band.style, { left: pad.l + at[0] * w + 'px', width: (at[1] - at[0]) * w + 'px', top: pad.t + 'px', height: h + 'px' })
      }
      flag()
    }
    function mixed() {
      const t = view.tool
      if (t === 'cut') return cutMix(sites, view.ks[0], state.cut)
      if (t === 'zone') return zoneMix(sites, view.ks[0], ...state.zone)
      if (t === 'line') return lineMix(sites, view.ks, state.line)
      return null
    }
    function flag() {
      const t = view.tool
      if (!t) return nodes.forEach(n => n.removeAttribute('data-odd'))
      const test = s => t === 'cut' ? s.v[view.ks[0]] > state.cut : t === 'zone' ? s.v[view.ks[0]] > state.zone[0] && s.v[view.ks[0]] < state.zone[1] : side(state.line, s.v[view.ks[0]], s.v[view.ks[1]])
      const wrong = sites.map(s => test(s) !== !!s.label)
      const flip = wrong.filter(Boolean).length > sites.length / 2
      name(t, flip, test)
      nodes.forEach((n, i) => n.toggleAttribute('data-odd', wrong[i] !== flip))
    }
    // Say which side of the border would be called what.
    function name(t, flip, test) {
      const tags = tools.querySelectorAll('.qf-side'), w = W - pad.l - pad.r, h = H - pad.t - pad.b
      const put = (n, group, x, y, how) => { const g = tags[n]; g.textContent = view.groups[group].toLowerCase() + (t === 'zone' ? ' inside' : ' side'); g.dataset.k = group; g.style.left = clamp(x, 34, W - 34) + 'px'; g.style.top = clamp(y, 12, H - 12) + 'px'; g.dataset.how = how }
      if (t === 'line') {
        const [a, b, c, d] = state.line, x = (a + c) / 2, y = (b + d) / 2, nx = -(d - b) * h, ny = (c - a) * w, size = Math.hypot(nx, ny) || 1
        ;[1, -1].forEach((s, n) => { const dx = s * nx / size * 54, dy = s * ny / size * 25; put(n, +(test({ v: { [view.ks[0]]: x + dx / w, [view.ks[1]]: y + dy / h } }) !== flip), pad.l + x * w + dx, pad.t + (1 - y) * h - dy, 'mid') })
      } else if (t === 'cut') [0, 1].forEach(n => put(n, +(!!n !== flip), pad.l + state.cut * w + (n ? 12 : -12), pad.t + 26, n ? 'right' : 'left'))
      else put(0, +!flip, pad.l + (state.zone[0] + state.zone[1]) / 2 * w, pad.t + 26, 'mid')
    }
    function moved() { place(); hooks.tool?.(view.tool, state, mixed()) }
    function unit(e) {
      const b = el.getBoundingClientRect()
      return [clamp((e.clientX - b.left - pad.l) / (W - pad.l - pad.r), 0, 1), clamp(1 - (e.clientY - b.top - pad.t) / (H - pad.t - pad.b), 0, 1)]
    }
    let drag = null
    el.addEventListener('pointerdown', e => {
      if (e.button || !W) return
      const knob = e.target.closest('.qf-knob'), gate = e.target.closest('.qf-gate')
      if (knob || gate) {
        drag = knob ? { end: +knob.dataset.end } : { gate: +gate.dataset.gate }
        el.setPointerCapture(e.pointerId)
        el.dataset.drag = ''
        knob?.focus({ preventScroll: true })
        e.preventDefault()
        return
      }
      const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top
      let near = -1, d = Math.max(26, R * 2.2)
      spots.forEach((p, i) => { const q = Math.hypot(p[0] - x, p[1] - y); if (q < d) { d = q; near = i } })
      if (near >= 0) pick(near, true)
    })
    el.addEventListener('pointermove', e => {
      if (!drag) return
      const [x, y] = unit(e)
      if (drag.end != null) { state.line[drag.end * 2] = x; state.line[drag.end * 2 + 1] = y }
      else if (view.tool === 'zone') state.zone[drag.gate] = drag.gate ? Math.max(x, state.zone[0] + .02) : Math.min(x, state.zone[1] - .02)
      else state.cut = x
      moved()
    })
    const release = () => { if (drag) { drag = null; delete el.dataset.drag; hooks.settled?.(view.tool, state, mixed()) } }
    el.addEventListener('pointerup', release)
    el.addEventListener('pointercancel', release)
    el.addEventListener('keydown', e => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
      if (!step || e.altKey || e.ctrlKey || e.metaKey) return
      const knob = e.target.closest('.qf-knob')
      if (knob) {
        const i = +knob.dataset.end * 2, s = e.shiftKey ? .1 : .02
        state.line[i] = clamp(state.line[i] + step[0] * s, 0, 1); state.line[i + 1] = clamp(state.line[i + 1] + step[1] * s, 0, 1)
        moved(); hooks.settled?.(view.tool, state, mixed())
      } else if (e.target === el && sites.length) pick((picked + (step[0] || -step[1]) + sites.length) % sites.length, true)
      else return
      e.preventDefault()
    })
    function pick(i, tell) {
      picked = i
      nodes.forEach((n, k) => n.toggleAttribute('data-picked', k === i))
      if (tell) hooks.pick?.(i)
    }
    const watch = new ResizeObserver(() => { el.dataset.still = ''; place(); requestAnimationFrame(() => delete el.dataset.still) })
    watch.observe(el)
    return {
      show(next) {
        const { sites: list, key, tool = {}, ...rest } = next
        view = rest
        state = { cut: .5, zone: [.3, .7], line: [.1, .5, .9, .5], ...tool }
        view.tool = tool.kind || null
        if (tools.dataset.tool !== view.tool) { tools.dataset.tool = ''; tools.replaceChildren() }
        setSites(list, key)
        place()
      },
      grid(g) { view.grid = g; place() },
      set(kind, value) { if (kind === 'cut') state.cut = value; else if (kind === 'zone') state.zone = value; else state.line = value; moved() },
      pick, place, mixed,
      get picked() { return picked }, get spots() { return spots }, get nodes() { return nodes }, get size() { return [W, H] }, get view() { return view }, get tool() { return state }, ride,
      destroy() { watch.disconnect(); el.replaceChildren() },
    }
  }
  return Object.freeze({ create, cutMix, zoneMix, lineMix, bestCut })
})()
