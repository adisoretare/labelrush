'use strict'
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
const shapes = {
  signal:
    '<path d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M8 8a6 6 0 0 0 0 8m8-8a6 6 0 0 1 0 8M12 14a2 2 0 1 0 0-4 2 2 0 1 0 0 4Z"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3.3"/>',
  cart: '<path d="M2 3h3l3 13h11l3-10H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14.5h18M9 9v11M15 9v11"/>',
  terminal: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m6 9 3 3-3 3m6 0h5"/>',
  orbit:
    '<circle cx="12" cy="12" r="7.8"/><path d="M5 10c-3 3-4 5-3 6 1.4 2.5 9.1.1 13-2.2 4.8-2.6 8.3-6 7-7.5-.6-.9-2.6-.9-4.8-.2"/><circle cx="5" cy="5" r="1" fill="currentColor"/>',
  duel: '<path d="M3 3l4 1 11 11-3 3L4 7 3 3Zm18 0-4 1-3 3m7-4-1 4-3 3m-7 7-1 1-3-3 1-1m6 6 7-7m-2 5 3 3M4 13l7 7m-5-2-3 3"/>',
  scan: '<path d="M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4"/><circle cx="12" cy="12" r="4.3"/><path d="M12 5.5v3M5.5 12h3m7 0h3m-6.5 3.5v3"/>',
  market:
    '<path d="M4 10v10h16V10M2 8l2-5h16l2 5a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0Zm6-5L7 8m5-5v5m4-5 1 5m-8 12v-6h6v6"/>',
  file: '<path d="M5 3h10l4 4v14H5zM14 3v5h5m-9 4-2 2 2 2m4-4 2 2-2 2"/>',
  chart: '<path d="M4 3v17h17M8 15l4-5 3 2 6-7"/>',
  arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
  compare: '<path d="M9 4H4v16h5m6-16h5v16h-5M12 2v20"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="1" fill="currentColor"/>',
  flask:
    '<path d="M8 3h8m-7 0v7l-6 9a1.6 1.6 0 0 0 1.5 2.5h15A1.6 1.6 0 0 0 21 19l-6-9V3M7 14c3 2 7-2 10 0"/>',
  compass: '<circle cx="12" cy="12" r="9.4"/><path d="m16 8-2.6 5.4L8 16l2.5-5.5Z"/>',
  saved:
    '<path d="M7 18H6a4.6 4.6 0 0 1-.7-9A7 7 0 0 1 19 10a4 4 0 0 1-1 8h-1"/><path d="m9 15 2.4 2.4L16 12"/>',
  python:
    '<g stroke="none"><path fill="#fbf3e7" d="M11.9 1Q6 1 6 4.5V7h6v1H4.4C-.1 8-.1 17 4.4 17H6v-2q0-3.5 3.7-3.5h4.7Q17.8 11.5 18 8V4.5Q18 1 11.9 1M9 5.6A1.2 1.2 0 1 1 9 3.2a1.2 1.2 0 0 1 0 2.4" fill-rule="evenodd"/><path transform="rotate(180 12 12)" fill="#ff7949" d="M11.9 1Q6 1 6 4.5V7h6v1H4.4C-.1 8-.1 17 4.4 17H6v-2q0-3.5 3.7-3.5h4.7Q17.8 11.5 18 8V4.5Q18 1 11.9 1M9 5.6A1.2 1.2 0 1 1 9 3.2a1.2 1.2 0 0 1 0 2.4" fill-rule="evenodd"/></g>',
  play: '<path d="M7 4.5v15l12-7.5Z" fill="currentColor"/>',
  levels:
    '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  book: '<path d="M12 6C9 3 5 4 2 4v15c3 0 7-1 10 2 3-3 7-2 10-2V4c-3 0-7-1-10 2Zm0 0v15"/>',
  reset: '<path d="M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2.2c-1.6 1-2 1.3-2 2.8m0 3h.01"/>',
  muted: '<path d="M11 4 5 9H2v6h3l6 5ZM16 9l6 6m0-6-6 6"/>',
  sound: '<path d="M11 4 5 9H2v6h3l6 5ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  coins: '<circle cx="9" cy="9" r="6.8"/><path d="M16 9a6.6 6.6 0 1 1-7 7M9 7v4"/>',
  coin: '<circle cx="12" cy="12" r="9.4"/><path d="m12 7-3 5 3 5 3-5Z" fill="currentColor" stroke="none"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  layers: '<path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  shrink: '<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
  data: '<ellipse cx="12" cy="5.6" rx="8.5" ry="3.3"/><path d="M3.5 5.6v12.8c0 4.3 17 4.3 17 0V5.6M3.5 12c0 4.3 17 4.3 17 0"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  upload: '<path d="M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',
  chip: '<rect x="5" y="5" width="14" height="14" rx="3"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3M9 9h6v6H9z"/>',
  code: '<path d="m6 6-5 6 5 6M18 6l5 6-5 6M14 3l-4 18"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  flag: '<path d="M5 22V4m0 0c6-5 8 4 15-1v12c-7 5-9-4-15 1"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  trophy: '<path d="M6 3h12v5c0 10-12 10-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 16v4m-5 1h10"/>',
  bulb: '<path d="M9 17c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9ZM9 21h6m-3-4v-6m-2-2 2 2 2-2"/>',
}
function icon(k) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    shapes[k] +
    '</svg>'
  )
}
$$('[data-i]').forEach((n) => (n.outerHTML = icon(n.dataset.i)))
const levels = Object.entries(Lessons).map(([id, l]) => [
  id,
  l.title,
  l.objective,
  Challenges[id].target / 100,
  l.question,
  l.challenge,
])
function tone(freq = 500, dur = 0.1, delay = 0) {
  if (!prefs.sound) return
  try {
    context ||= new AudioContext()
    if (context.state === 'suspended') context.resume()
    const t = context.currentTime + delay,
      s = context.createOscillator(),
      v = context.createGain()
    s.type = 'sine'
    s.frequency.setValueAtTime(freq, t)
    s.frequency.exponentialRampToValueAtTime(freq * 1.08, t + dur)
    v.gain.setValueAtTime(0.0001, t)
    v.gain.exponentialRampToValueAtTime(0.06, t + 0.009)
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(v)
    v.connect(context.destination)
    s.start(t)
    s.stop(t + dur + 0.02)
  } catch {}
}

const modal = $('#modal'),
  full = $('#full'),
  page = $('#page')
const pad = (n) => String(n).padStart(2, '0'),
  fmt = (n) => (n / 100).toFixed(2) + '%'
const delta = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + (Math.abs(n) / 100).toFixed(2)
const safe = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k],
  )
const text = (q, s) => ($(q).textContent = s),
  html = (q, s) => ($(q).innerHTML = s)
const button = (op, label, cls = '', attrs = '') =>
  `<button data-do="${op}" class="${cls}" ${attrs}>${label}</button>`
const acts = (...items) => `<div class="modalactions">${items.join('')}</div>`
const closeBtn = (label) => button('close', label || 'Cancel')
const say = (s) => text('#announce', s)
const shape = (k) => `<i class="shape ${k ? '' : 'neg'}" aria-hidden="true"></i>`
const siteId = (i) => (i < 0 ? 'S' + (i + 3) : 'P' + pad(i + 1))
const purchase = ({ mask, pack, channels }) => ({ mask, pack, channels })
const rowCount = (v) => Catalog.rows(v),
  columns = (v) => Catalog.features(d.id, v)
const dataset = (v) => `${rowCount(v)} rows × ${columns(v).length} features`
const changedData = (a, b) => Catalog.key(a) !== Catalog.key(b)
const runName = (v) => 'Run ' + pad(v.id)
const runSource = (v) =>
  v.source === 'csv' ? 'CSV predictions' : safe(FieldModels.find((m) => m.code === v.code)?.name || v.model)
const isPhone = () => matchMedia('(max-width:980px)').matches
let route = 'home',
  returnTo,
  placeholder
function show(title, body, wide = false) {
  const badge = body.includes('class="finish"')
    ? 'trophy'
    : body.includes('class="order-summary"')
      ? 'scan'
      : {
          Missions: 'orbit',
          'Campaign summary': 'trophy',
          'Field guide': 'book',
          'Run history': 'flask',
          'Python environment': 'python',
          'How to play': 'help',
          'Files & CSV': 'download',
          'Individual rows': 'list',
          'Python inputs': 'code',
        }[title]
  modal.classList.toggle('wide', wide)
  modal.innerHTML =
    `<div class="dlghead"><h2 id="modal-heading" tabindex="-1">${badge ? icon(badge) : ''}${safe(title)}</h2>${button('close', icon('close'), 'square plain', 'aria-label="Close"')}</div>` +
    body
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  $('#modal-heading').focus({ preventScroll: true })
}
function openPage(kind, title, sub, body, back = 'Back to survey') {
  if (route === 'home') returnTo = document.activeElement
  if (kind !== 'comparison') page.onclick = null
  modal.close()
  if (full.open) collapse()
  route = kind
  $('#main').hidden = true
  page.hidden = false
  $('.skip').href = '#page'
  page.className = 'wrap ' + kind
  page.innerHTML =
    `<div class="pagehead"><div><div class="eyebrow">${sub}</div><h1 tabindex="-1">${title}</h1></div>${button('home', back)}</div>` +
    body
  $('#page h1').focus({ preventScroll: true })
  window.scrollTo(0, 0)
}
function home() {
  if (job?.practice) return
  modal.close()
  if (full.open) collapse()
  if (route === 'home') return
  page.onclick = null
  page.hidden = true
  page.replaceChildren()
  $('#main').hidden = false
  route = 'home'
  $('.skip').href = '#plan'
  cm.refresh()
  returnTo?.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}
function expand(which) {
  if (full.open) return collapse()
  const el = $('#panel0')
  placeholder = document.createComment('panel')
  el.replaceWith(placeholder)
  full.append(el)
  full.setAttribute('aria-label', el.getAttribute('aria-label'))
  const trigger = $(`#full [data-do=${which}]`)
  trigger.dataset.old = trigger.title
  trigger.title = 'Exit expanded view'
  trigger.setAttribute('aria-label', trigger.title)
  trigger.innerHTML = icon('shrink')
  full.showModal()
  cm.refresh()
  if (which === 'zoom') cm.focus()
  else trigger.focus()
}
function collapse() {
  const trigger = $('#full [data-old]')
  if (!trigger) return
  full.close()
  placeholder.replaceWith(full.firstElementChild)
  trigger.title = trigger.dataset.old
  trigger.setAttribute('aria-label', trigger.title)
  delete trigger.dataset.old
  trigger.innerHTML = icon('expand')
  cm.refresh()
  trigger.focus()
}
full.oncancel = (e) => {
  e.preventDefault()
  collapse()
}
modal.onclick = (e) => {
  if (e.target === modal) modal.close()
}
function table(headers, rows) {
  return `<div class="scroll" tabindex="0"><table><thead><tr>${headers.map((s) => `<th>${safe(s)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => '<tr>' + row.map((s) => `<td>${safe(s)}</td>`).join('') + '</tr>').join('')}</tbody></table></div>`
}
function plotPoints(canvas, points, desc) {
  const ctx = canvas.getContext('2d')
  const height = canvas.id === 'versus' ? 762 : 900
  canvas.width = 1440
  canvas.height = height
  canvas.setAttribute('aria-label', desc)
  canvas.setAttribute('role', 'img')
  ctx.lineWidth = 3
  points.forEach(({ x, y, mark, wrong, small }) => {
    ctx.save()
    ctx.translate(24 + x * 1392, 24 + y * (height - 48))
    function symbol(radius, fill, stroke, diamond = false) {
      ctx.save()
      ctx.beginPath()
      if (diamond) {
        ctx.rotate(Math.PI / 4)
        const s = radius * 0.75
        ctx.rect(-s, -s, 2 * s, 2 * s)
      } else ctx.arc(0, 0, radius, 0, Math.PI * 2)
      ctx.fillStyle = fill
      ctx.fill()
      ctx.strokeStyle = stroke
      ctx.stroke()
      ctx.restore()
    }
    if (mark === 'stillCorrect') symbol(4, '#b9b6aa', '#1b1b19')
    else if (mark === 'stillWrong') symbol(12, '#1b1b19', '#fff')
    else if (mark === 'fixed' || mark === 'new') {
      const fixed = mark === 'fixed'
      symbol(fixed ? 16 : 19, fixed ? '#8ce2b0' : '#ff925e', '#10100f', !fixed)
      ctx.strokeStyle = '#10100f'
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.beginPath()
      if (fixed) {
        ctx.moveTo(-7, 1)
        ctx.lineTo(-2, 6)
        ctx.lineTo(8, -6)
      } else {
        ctx.moveTo(-5, -5)
        ctx.lineTo(5, 5)
        ctx.moveTo(-5, 5)
        ctx.lineTo(5, -5)
      }
      ctx.stroke()
    } else {
      if (wrong) symbol(small ? 12 : 18, '#10100f', '#fff')
      symbol(small ? 6 : 10, mark ? '#8ce2b0' : '#ff925e', '#10100f', !mark)
    }
    ctx.restore()
  })
}
function listSites() {
  const paid = Catalog.sensors(d.id, r)
  const rows = d.probes.map(([x, y, t], i) => {
    const owned = has(i)
    return [
      siteId(i),
      x,
      y,
      ...paid.map((sensor) => sensor.values[d.free.length + i]),
      owned ? d.labels[t] : '—',
      owned ? 'Owned' : r.final ? 'Closed' : r.cash < 2 ? 'Need 2 cr' : '2 cr',
    ]
  })
  show(
    'Individual rows',
    `<p>${paid.length ? 'Use your measurements to pick a case you’re unsure about.' : 'Buying a feature reveals its readings here, too.'} Each label costs 2 credits. Packs use different rows.</p>` +
      table(['ID', 'x', 'y', ...paid.map((sensor) => sensor.key), 'Label', 'Price'], rows) +
      acts(closeBtn('Back')),
    true,
  )
  // Keep the generic table renderer text-only. Append controls separately.
  $$('#modal tbody tr').forEach((row, i) => {
    if (!has(i) && r.cash >= 2 && !r.final)
      row.cells[4 + paid.length].innerHTML = button(
        'probe',
        '+ 2 cr',
        '',
        `data-p="${i}" aria-label="Preview row ${siteId(i)} for 2 credits"`,
      )
  })
}
