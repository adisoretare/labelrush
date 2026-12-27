// Fieldwork survey book. The view always uses immutable validation runs.
// Keep the choice of examples independent of the player's next purchase.
;(function () {
  'use strict'
  const snapshots = new WeakMap()
  const idFor = (i) => 'V' + String(i + 1).padStart(3, '0')
  const words = {
    fixed: 'fixed',
    new: 'new error',
    stillWrong: 'still wrong',
    stillCorrect: 'still right',
    correct: 'correct',
    incorrect: 'incorrect',
  }
  const symbols = { fixed: '✓', new: '×', stillWrong: '•', stillCorrect: '' }
  const titles = {
    mars: 'Mars ice survey',
    ocean: 'Coral reef watch',
    forest: 'Forest habitat',
    factory: 'Factory faults',
    lunar: 'Lunar signals',
  }
  const field = (world, k) =>
    ({ x: 'Position x', y: 'Position y' })[k] ||
    Catalog.market(world).sensors.find((s) => s.key === k)?.name ||
    'Next reading'
  const extra = (v) => v.features.filter((k) => k !== 'x' && k !== 'y')
  function snapshot(v) {
    if (!snapshots.has(v)) {
      const { id, labels, target, free, probes, validation } = Challenges[v.mission]
      const data = Catalog.create({ id, labels, target, free, probes, validation, test: [] }, v, id, null)
      const rows = data.validation.map((row, i) => ({
        index: i,
        id: idFor(i),
        truth: validation[i][2],
        guess: v.val[i],
        row,
        right: validation[i][2] === v.val[i],
      }))
      snapshots.set(v, { rows, training: [...data.seeds, ...data.purchased] })
    }
    return snapshots.get(v)
  }
  // Prefer opposite mistakes. If the run only made one kind, pair a mistake
  // with a correct case of the other class. A perfect run compares two hits.
  function pair(v, reading) {
    const rows = snapshot(v).rows
    const key = v.features.includes(reading) ? reading : extra(v)[0]
    const byClass = [0, 1].map((k) => {
      const all = rows.filter((z) => z.truth === k),
        errors = all.filter((z) => !z.right)
      return errors.length ? errors : all
    })
    let best = Infinity,
      chosen = []
    for (const a of byClass[0])
      for (const b of byClass[1]) {
        const distance = key
          ? Math.abs(a.row[key] - b.row[key])
          : Math.hypot(a.row.x - b.row.x, a.row.y - b.row.y)
        // Rows are in site order. Use the first pair for equal distances.
        if (distance < best - 1e-12) {
          best = distance
          chosen = [a.index, b.index]
        }
      }
    return chosen
  }
  // Two branches can each have a run 1. Give the comparison distinct local
  // IDs and pass only the fields needed to compare validation predictions.
  function receipt({ mission, dataVersion, split, source, code, rowIds, features, cost, score, val }, id) {
    return { mission, dataVersion, split, source, code, rowIds, features, cost, score, val, id }
  }
  function prepare(v, base) {
    const world = Challenges[v.mission]
    if (base === v) base = null
    const diff = base ? LRCompare.compareRuns(receipt(base, 'a'), receipt(v, 'b'), world.validation) : null
    const rows = snapshot(v).rows.map((z) => ({
      ...z,
      old: base ? snapshot(base).rows[z.index] : null,
      status: diff?.locations[z.index].change || (z.right ? 'correct' : 'incorrect'),
    }))
    const prior = base || v
    const indices = pair(prior)
    const before = extra(prior)
    const added = base ? extra(v).filter((k) => !before.includes(k)) : []
    const union = [...new Set([...before, ...extra(v)])]
    const fields = !before.length ? ['x', 'y', ...added] : union.length === 1 ? [union[0], null] : union
    return { world, rows, base, v, fields, added, indices, items: indices.map((i) => rows[i]), diff }
  }

  // A deterministic engraved illustration for each known label. These are
  // class symbols, not sensor readings. Keep detailed SVG outside the main DOM.
  const artwork = new Map()
  const ticks = Array.from(
    { length: 60 },
    (_, i) =>
      `<path d="M100 0V${i % 5 === 0 ? 8 : 4}" transform="rotate(${6 * i} 100 100)" stroke="#31473a"/>`,
  ).join('')
  function drawSpecimen(world, k) {
    let n = k ? 13 : 7
    const rand = () => (n = (n * 16807) % 2147483647) / 2147483647
    const pick = (a) => a[Math.floor(rand() * a.length)]
    const num = (n) => n.toFixed(1),
      paint = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
    const rock = ['#b7552e', '#d27748', '#f09d5c', '#782f21', '#8b4329', '#ab5025', '#6a3728', '#421e16']
    const ice = ['#c4e6d9', '#e4f2df', '#add5c8', '#689e93', '#7db7a5', '#73a699', '#d5eddd', '#f8fbeb']
    let paper = '#eef4e6',
      pic = '',
      pattern = ''
    if (world === 'mars') {
      const colors = k ? ice : rock
      paper = colors[2]
      const line = (p) => p.map((pt) => pt.map(num).join(',')).join(' ')
      for (let i = 0; i < 36; i++) {
        let x = rand() * 230 - 15,
          y = rand() * 230 - 15,
          w = 13 + rand() * 39,
          h = k ? 28 + rand() * 50 : 10 + rand() * 19
        const m = [x, y],
          p1 = [x - w, y + h * 0.32],
          p2 = [x + w * 0.15, y + h],
          p3 = [x + w, y - h * 0.41],
          p4 = [x - w * 0.1, y - h],
          p5 = [x - w * 0.58, y - h * 0.69]
        for (const p of [
          [p1, m, p2],
          [m, p2, p3],
          [m, p3, p4],
          [m, p4, p5],
          [p5, p1, m],
        ]) {
          const c = pick(colors)
          pic += `<polygon points="${line(p)}" fill="${c}" stroke="${c}"/>`
        }
        pic += `<path d="M${line([p1, p5, p4, m, p3])}" fill="none" stroke="${k ? '#fffef2' : '#ffb775'}" stroke-width="1.1" opacity=".8"/>`
      }
    } else if (world === 'ocean') {
      paper = k ? '#214f4a' : '#eed6a4'
      pic += paint(
        14,
        (i) =>
          `<path transform="translate(-10 ${i * 17 - 15}) rotate(-14 110 0)" d="M0 0Q35 13 80 1T150 -3T230 -2" fill="none" stroke="${pick(k ? ['#356957', '#183e3c'] : ['#ddb680', '#fff0bc', '#d7ad6d'])}" stroke-width="${2 + rand() * 8}"/>`,
      )
      if (k) {
        // Branching staghorn coral.
        const twig = (len, width, depth) => {
          let x = rand() * 10 - 5
          return `<g transform="rotate(${x})"><path d="M0 0Q6 ${-len / 3} 0 ${-len}" stroke="${pick(['#df6245', '#ec9267', '#ffba7d', '#fa7d57'])}" stroke-width="${width}" stroke-linecap="round" fill="none"/><g transform="translate(0 ${-len})">${depth ? [-1, 1].map((s) => `<g transform="rotate(${s * (12 + rand() * 26)})">${twig(len * 0.73, width * 0.76, depth - 1)}</g>`).join('') : '<circle r="2" fill="#ffe4ac"/>'}</g></g>`
        }
        pic += paint(
          4,
          (i) =>
            `<g transform="translate(${80 + i * 11} 193) rotate(${-55 + 32 * i})">${twig(51, 11, 5)}</g>`,
        )
      } else {
        pic += paint(
          7,
          (i) =>
            `<g transform="translate(${35 + rand() * 130} ${40 + rand() * 110}) rotate(${rand() * 180}) scale(${0.7 + rand() * 0.65})"><path d="M0 7Q-19 -5 -8 -9T9 -9Q17 -5 0 7" fill="#fff2cd" stroke="#ad8056"/><path d="M0 6V-9M0 6L-7 -8M0 6L8 -8" fill="none" stroke="#cf9968"/></g>`,
        )
      }
    } else if (world === 'forest') {
      paper = '#345139'
      const leaves = paint(
        42,
        (
          i,
        ) => `<g transform="rotate(${i * 137.5} 100 100) translate(100 ${32 + rand() * 40}) rotate(${-45 + rand() * 90})">
     <path d="M0 0Q-25 -37 2 -61Q29 -38 0 0" fill="${pick(['#a2b35e', '#597a46', '#274f35', '#bbbc73', '#72974c'])}"/>
     <path d="M0 0L2 -60M1 -22l-9 -15M1 -30l9 -14M1 -36l-9 -13M1 -16l10 -12" stroke="#203922" opacity=".75" fill="none"/></g>`,
      )
      pic += leaves
      if (k) {
        pic += '<ellipse cx="100" cy="100" rx="60" ry="56" fill="#5f4028"/>'
        pic += paint(
          82,
          (i) =>
            `<path transform="rotate(${rand() * 360} 100 100)" d="M45 ${54 + rand() * 27}Q100 ${10 + rand() * 36} 147 ${50 + rand() * 21}" fill="none" stroke="${pick(['#ac6739', '#dbad69', '#cab783', '#442f1c', '#86552b'])}" stroke-width="${1 + rand() * 2}"/>`,
        )
        pic += paint(
          3,
          (i) =>
            `<g transform="rotate(${i * 120} 100 100) translate(100 80)"><ellipse rx="14" ry="17" fill="#e0e4b7"/><path d="M-11 0Q-10 -12 1 -13" stroke="white" fill="none" stroke-width="3"/>${paint(19, () => `<circle cx="${rand() * 18 - 9}" cy="${rand() * 22 - 11}" r="1.3" fill="#643c24"/>`)}</g>`,
        )
      } else
        pic +=
          '<path d="M0 65Q74 131 212 104L214 126Q99 159 0 122Z" fill="#634529"/><path d="M23 95Q93 132 200 112M34 110Q105 141 189 121" fill="none" stroke="#d4ae69" stroke-width="3"/>'
    } else if (world === 'factory') {
      paper = '#b6b4a1'
      pic += paint(
        60,
        (i) =>
          `<path d="M0 ${i * 4}l220 -40" stroke="${pick(['#787b65', '#e6e5cb', '#f1e7bf'])}" stroke-width="2.2"/>`,
      )
      pic +=
        '<circle cx="100" cy="100" r="66" fill="#293d35"/><circle cx="100" cy="100" r="61" fill="#acac9d" stroke="#e3e1c7" stroke-width="3"/>'
      pic += paint(
        13,
        (i) =>
          `<circle cx="100" cy="100" r="${27 + i * 2.7}" fill="none" stroke="${i % 2 ? '#7b8277' : '#d6d3bf'}"/>`,
      )
      pic += paint(
        12,
        (i) =>
          `<circle transform="rotate(${i * 30} 100 100)" cx="100" cy="54" r="5" fill="#31453b" stroke="#ede7cb" stroke-width="1.5"/>`,
      )
      pic += '<circle cx="100" cy="100" r="23" fill="#253b33" stroke="#676f65" stroke-width="4"/>'
      if (k)
        pic +=
          '<path d="M69 4L82 39L76 49L91 61L88 72L103 81M81 39L101 33L107 18M105 121L129 133L128 148L162 161L173 188M128 145L114 151L116 169" fill="none" stroke="#4e271a" stroke-width="7"/><path d="M68 4L81 39L74 49L89 61L86 72L101 81M105 121L129 133L128 148L162 161L173 188" fill="none" stroke="#fa692d" stroke-width="3"/>'
    } else {
      paper = '#414947'
      pic += paint(
        22,
        () =>
          `<circle cx="${num(15 + rand() * 170)}" cy="${num(15 + rand() * 170)}" r="${num(4 + rand() * 13)}" fill="#273531" stroke="#82877a" stroke-width="3"/>`,
      )
      pic += paint(
        6,
        (i) =>
          `<circle cx="100" cy="100" r="${12 + i * 14}" fill="none" stroke="${k ? '#ffcf6d' : '#b2c5bd'}" stroke-width="${k ? 1.8 : 1}" opacity="${k ? 0.8 : 0.32}"/>`,
      )
      pic += '<path d="M100 10V190M10 100H190" stroke="#f6f1c6" stroke-dasharray="4 5"/>'
      if (k)
        pic +=
          '<path d="M7 100h47l8 -12 9 25 11 -52 14 92 14 -117 13 85 10 -41 8 20h70" stroke="#ffcf54" fill="none" stroke-linejoin="round" stroke-width="5"/>'
    }
    pattern += paint(
      1000,
      () =>
        `<circle cx="${num(200 * rand())}" cy="${num(200 * rand())}" r="${num(rand() * 1.45)}" fill="${rand() > 0.5 ? '#fffbe4' : '#141b15'}" opacity="${k ? 0.18 : 0.38}"/>`,
    )
    return `<svg xmlns="http://www.w3.org/2000/svg" width="430" height="430" viewBox="0 0 200 200"><defs><clipPath id="window"><circle cx="100" cy="100" r="84"/></clipPath></defs><g clip-path="url(#window)"><rect width="200" height="200" fill="${paper}"/>${pic}${pattern}</g><circle cx="100" cy="100" r="87" stroke="#304035" fill="none" stroke-width="1.5"/>${ticks}</svg>`
  }
  function art(id, k) {
    const key = id + k
    if (!artwork.has(key))
      artwork.set(key, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(drawSpecimen(id, k)))
    return `<img class="ev-sample" alt="" width="164" height="164" src="${artwork.get(key)}"/>`
  }

  const reading = (z, k) => z.row[k] ?? z.old?.row[k]
  const run = (v) => 'Run ' + v.num
  const runLine = ({ v, base }) => (base ? run(base) + ' vs. ' + run(v).toLowerCase() : run(v))
  const fieldsOf = (v, base) => [...new Set([...(base?.features || []), ...v.features])]
  const source = (ctx, k) =>
    !ctx.base || (ctx.base.features.includes(k) && ctx.v.features.includes(k))
      ? ''
      : run(ctx.v.features.includes(k) ? ctx.v : ctx.base) + ' only'
  function headline(ctx) {
    const { world, v, base, items, fields, diff, added } = ctx
    const misses = items.filter((z) => !z.right).length
    if (!base) {
      if (!misses)
        return ['A clean sweep.', 'Both classes came through. Can you do it again with fewer credits?']
      const k = fields[0]
      const near = Math.abs(reading(items[0], k) - reading(items[1], k)) < 0.01
      const title = misses === 2 ? 'Two sites, two wrong calls.' : 'One hit, one miss.'
      if (k === 'thermal' && near)
        return [title, 'The temperatures nearly match. One drill hit rock, the other ice.']
      if (!extra(v).length)
        return [title, 'These sites have different labels. What can’t the coordinates tell you?']
      return [
        title,
        near
          ? `The ${field(world.id, k).toLowerCase()} readings nearly match. The labels differ.`
          : 'Compare the two readings. Which clue in the report could explain the difference?',
      ]
    }
    if (!diff.changedPredictions)
      return [
        'Same calls, every site.',
        'All 100 predictions held. What could you change in the next experiment?',
      ]
    const fixed = items.filter((z) => z.status === 'fixed').length
    const fresh = items.filter((z) => z.status === 'new').length
    if (fixed === 2)
      return [
        diff.isolated === 'features' && added[0] === 'height' && added.length === 1
          ? 'A clue in the elevation.'
          : 'Two mistakes corrected.',
        'Both calls are right this time. What sets the sites apart?',
      ]
    if (fixed && fresh)
      return [
        'One fix, one new error.',
        'The model changed its mind at both sites. Which label did it miss this time?',
      ]
    if (fixed)
      return [
        'One prediction improved.',
        misses
          ? 'What could explain the mistake that’s left?'
          : 'Both predictions now match the labels. Check the other sites below.',
      ]
    if (fresh)
      return [
        fresh === 2 ? 'Two new errors.' : 'A new error.',
        'What changed for a site the model used to get right?',
      ]
    return [
      misses === 2 ? 'Two errors remain.' : 'These calls held steady.',
      'Other predictions changed. Use the plot to find out where.',
    ]
  }
  function specimen(ctx, z) {
    const { world, fields, added } = ctx
    const label = world.labels[z.truth]
    return `<article class="ev-case">
   <button class="ev-label" type="button" data-evidence="inspect" data-index="${z.index}" aria-label="Inspect ${z.id}, actual label ${label}"><code>${z.id}</code><strong>${label}</strong></button>
   ${art(world.id, z.truth)}
   ${fields
     .map((k) => {
       const value = reading(z, k),
         name = field(world.id, k),
         owner = k ? source(ctx, k) : ''
       return `<div class="ev-track${added.includes(k) ? ' ev-enter' : ''}">
     <div><span>${name}${owner ? `<span class="ev-sr">, ${owner}</span>` : ''}</span><b>${value == null ? '<span aria-hidden="true">—</span><span class="ev-sr">Unmeasured</span>' : value.toFixed(3)}</b></div>
     <div class="ev-scale${value == null ? ' ev-empty' : ''}" aria-hidden="true">${value == null ? '' : `<i style="left:${value * 100}%"></i>`}</div>
    </div>`
     })
     .join('')}
   <div class="ev-pred"><span>Prediction</span><strong class="${z.right ? 'ev-yes' : 'ev-no'}">
   ${z.old ? `<span class="ev-sr">${run(ctx.base)} </span>${world.labels[z.old.guess]} <span aria-hidden="true">→</span> ` : ''}<span class="ev-sr">${run(ctx.v)} </span>${world.labels[z.guess]} <span aria-hidden="true">${z.right ? '✓' : '×'}</span><span class="ev-sr">, ${words[z.status]}</span></strong></div>
  </article>`
  }
  const link = (action, label) =>
    `<button type="button" class="ev-link" data-evidence="${action}">${label}</button>`
  const report = '<button type="button" class="ev-link" data-do="report">Read report</button>'
  const symbol = (k) =>
    `<i aria-hidden="true" class="ev-${k}">${symbols[k] ?? (k === 'correct' ? '✓' : '×')}</i>`
  function overview(ctx) {
    const { rows, diff } = ctx
    return `<div class="ev-legend"><strong>${rows.length} validation sites</strong>${link('plot', 'View as plot')}</div>
  <div aria-hidden="true" class="ev-matrix ev-enter">${rows.map((z) => symbol(z.status)).join('')}</div>
  <div class="ev-key">${Object.entries(diff.counts)
    .map(([k, n]) => `<span>${symbol(k)}${n} ${words[k]}${k === 'new' && n !== 1 ? 's' : ''}</span>`)
    .join('')}</div>`
  }
  function note(ctx, pin) {
    const lesson = Lessons[ctx.v.mission]
    const n = pin == null ? null : lesson.notes[pin]
    return `<div class="ev-legend"><strong>${n ? 'From the ' + safe(n[0].toLowerCase()) : 'Field report'}</strong>${report}</div>
   <p class="ev-quote">${n ? '“' + safe(n[1]) + '”' : safe(lesson.question)}</p>`
  }
  let stage = null
  function render(v, base, pinned) {
    const book = document.getElementById('evidence')
    if (!book || !v) return
    if (
      stage?.v === v &&
      stage.base === base &&
      stage.pin === pinned &&
      book.firstElementChild === stage.node
    )
      return
    const ctx = prepare(v, base),
      [title, intro] = headline(ctx)
    const removed = ctx.fields.filter((k) => k && !v.features.includes(k))
    const score = base ? '' : ` <b id="validationScore">${fmt(v.score)}</b>`
    book.innerHTML = `<div class="ev-head"><strong>${titles[v.mission]}</strong><span>${runLine(ctx)} &nbsp; / &nbsp; Validation${score}</span></div>
    <h1>${title}</h1><p class="ev-lead">${intro}</p>
    <div class="ev-pair">${ctx.items.map((z) => specimen(ctx, z)).join('')}</div>
    <div class="ev-caption"><span>Scale from 0 to 1</span>${base ? report : link('plot', 'View as plot')}<span>Illustrated labels</span></div>
    ${removed.length ? `<p class="ev-omitted">${removed.map((k) => field(v.mission, k)).join(', ')} measured in ${run(base)} only.</p>` : ''}
    ${base ? overview(ctx) : note(ctx, pinned)}
    ${canSketch(v) ? link('forest', 'Can one line divide the forest?') : ''}`
    stage = { ...ctx, pin: pinned, node: book.firstElementChild }
  }

  // Only training labels are used for this exercise. Turning or moving the
  // line never changes the fitted model or consumes a validation run.
  const canSketch = (v) =>
    v.mission === 'forest' && ['moisture', 'canopy'].every((k) => v.features.includes(k))
  function forest(v) {
    if (!canSketch(v)) return
    const train = snapshot(v).training
    const cell = (wet, shade) => {
      const group = train.filter((z) => z.moisture >= 0.5 === wet && z.canopy >= 0.5 === shade)
      return group.length ? `${group.filter((z) => z.label).length} of ${group.length}` : 'No sites'
    }
    const points = train
      .map(
        ({ moisture, canopy, label }) =>
          `<circle cx="${moisture * 280}" cy="${(1 - canopy) * 280}" r="4.3" stroke="#17382f" stroke-width="1.8" fill="${label ? '#17382f' : '#faf9ef'}"/>`,
      )
      .join('')
    show(
      'Can one line divide the forest?',
      `<div class="ev-view" id="ev-sketch"><div class="ev-wrap">
      <figure><svg class="ev-chart" role="img" aria-label="Training sites by soil moisture and canopy cover. Habitat counts for each corner are in the table." viewBox="-16 -24 312 328">
       <defs><clipPath id="ev-cut"><rect width="280" height="280"/></clipPath></defs>
       <rect width="280" height="280" fill="#fffdf7" stroke="#a2b3a5"/>
       <g clip-path="url(#ev-cut)"><g id="ev-line"><rect width="600" height="1200" y="-600" fill="#fbe399"/><path d="M0 -600V600" stroke="#a03922" stroke-width="2.5"/></g></g>
       <path d="M0 140H280M140 0V280" stroke="#7f9181" stroke-dasharray="4 3"/>
       ${points}
       <text y="-8">More canopy ↑</text><text x="280" y="298" text-anchor="end">Wetter soil →</text>
      </svg><figcaption>○ Empty &nbsp; ● Habitat &nbsp; · &nbsp; Yellow predicts habitat.</figcaption></figure>
      <div>
       <p>Try to put every filled dot on the yellow side and every empty circle on the other side.</p>
       <div class="ev-sliders"><label>Turn the line<input type="range" min="0" max="360" value="0" id="ev-angle"></label><label>Move the line<input type="range" min="-70" max="70" value="0" id="ev-shift"></label></div>
       <output id="ev-hits" for="ev-angle ev-shift"></output>
       <table><caption>Habitats among the ${train.length} training sites</caption>
        <thead><tr><th>Canopy</th><th>Dry soil</th><th>Wet soil</th></tr></thead>
        <tbody><tr><th scope="row">Shaded</th><td>${cell(false, true)}</td><td>${cell(true, true)}</td></tr>
        <tr><th scope="row">Open</th><td>${cell(false, false)}</td><td>${cell(true, false)}</td></tr></tbody>
       </table>
       <p>Both scales run from 0 to 1. The dotted lines divide them at 0.5. How does rain affect each row?</p>
      </div>
     </div><p>This sketch uses two readings. The model also sees position. Your line won’t change your model or score.</p></div>`,
      true,
    )
    const panel = document.getElementById('ev-sketch')
    const update = () => {
      const angle = Number(panel.querySelector('#ev-angle').value)
      const shift = Number(panel.querySelector('#ev-shift').value) / 100
      const dx = Math.cos((angle * Math.PI) / 180),
        dy = Math.sin((angle * Math.PI) / 180)
      const hits = train.filter(
        (z) => Number((z.moisture - 0.5) * dx + (0.5 - z.canopy) * dy >= shift) === z.label,
      ).length
      panel
        .querySelector('#ev-line')
        .setAttribute('transform', `translate(140 140) rotate(${angle}) translate(${shift * 280} 0)`)
      panel.querySelector('#ev-hits').value = `${hits} of ${train.length} training sites correct`
    }
    panel.addEventListener('input', update)
    update()
  }
  const projections = new Map()
  function axes(v, base) {
    const pair = projections.get(v.mission)
    const cols = fieldsOf(v, base)
    return pair?.every((k) => cols.includes(k)) ? [...pair] : ['x', 'y']
  }
  function setAxes(v, x, y) {
    if (x !== y) projections.set(v.mission, [x, y])
  }
  let dialog
  function inspect(v, base, index) {
    const ctx = prepare(v, base)
    const z = ctx.rows[index]
    if (!z) return
    dialog = { ...ctx, index }
    const name = ctx.world.labels[z.truth]
    const cols = fieldsOf(v, base)
    const pred = (r, point) =>
      `<dt>${run(r)} prediction</dt><dd class="${point.right ? 'ev-yes' : 'ev-no'}">${ctx.world.labels[point.guess]} · ${point.right ? 'right' : 'wrong'}</dd>`
    show(
      `${z.id} · ${words[z.status]}`,
      `<div class="ev-view">
    <div class="ev-detail">${art(v.mission, z.truth)}
     <dl><dt>Actual label</dt><dd>${name}</dd>${base ? pred(base, z.old) : ''}${pred(v, z)}</dl>
    </div>
    <table><caption>Readings on a scale from 0 to 1</caption>
    <thead><tr><th>Measurement</th>${base ? `<th>${run(base)}</th>` : ''}<th>${run(v)}</th></tr></thead>
    <tbody>${cols
      .map(
        (k) =>
          `<tr><th scope="row">${field(v.mission, k)}</th>${[z.old, z]
            .filter(Boolean)
            .map(
              (pt) =>
                `<td>${pt.row[k] == null ? '<span class="ev-sr">Unmeasured</span><span aria-hidden="true">—</span>' : pt.row[k].toFixed(5)}</td>`,
            )
            .join('')}</tr>`,
      )
      .join('')}</tbody></table>
    ${link('plot', 'View all validation sites')}
   </div>`,
    )
  }
  function plot(v, base, index) {
    if (!v) return
    dialog = { ...prepare(v, base), index: index ?? pair(base || v)[0], filter: 'all' }
    show('Validation sites', '<div class="ev-view" id="ev-view"></div>', true)
    redraw()
  }
  const color = {
    correct: '#16644c',
    incorrect: '#ad3b23',
    fixed: '#16644c',
    new: '#ad3b23',
    stillWrong: '#765c33',
    stillCorrect: '#71877b',
  }
  function scatter(ctx, subset, x, y) {
    const marks = subset
      .map((z) => {
        const dx = 40 + reading(z, x) * 274,
          dy = 290 - 274 * reading(z, y)
        const filled = z.truth === 1
        const c = color[z.status],
          radius = z.index === ctx.index ? 6 : 4.5
        return `<g data-evidence="inspect" data-index="${z.index}" transform="translate(${dx} ${dy})"><title>${z.id}, ${ctx.world.labels[z.truth]}, ${words[z.status]}</title>
   ${z.index === ctx.index ? '<circle r="10" stroke="#152c23" fill="none" stroke-width="2"/>' : ''}
   <circle r="${radius}" fill="${filled ? c : '#f9f8f2'}" stroke="${c}" stroke-width="2"/>
   <circle r="7" fill="transparent"/></g>`
      })
      .join('')
    const grid = Array.from(
      { length: 5 },
      (_, i) =>
        `<path stroke="#b3c2b9" d="M40 ${290 - i * 68.5}h274M${40 + i * 68.5} 16v274"/><text x="${40 + i * 68.5}" y="309" text-anchor="middle">${i / 4}</text><text x="32" y="${294 - i * 68.5}" text-anchor="end">${i / 4}</text>`,
    ).join('')
    const name = (k) => field(ctx.v.mission, k)
    return `<figure><svg class="ev-chart" role="img" aria-label="${name(y)} by ${name(x)}. ${subset.length} sites. Values listed in table." viewBox="0 0 338 320">${grid}${marks}</svg>
   <figcaption>○ ${ctx.world.labels[0]} &nbsp; ● ${ctx.world.labels[1]} &nbsp; · &nbsp; Select a point to inspect it.</figcaption>
   </figure>`
  }
  function redraw(focus) {
    const container = document.getElementById('ev-view')
    if (!container) return
    const ctx = dialog,
      { rows, base, v, world, index, filter } = ctx
    const [x, y] = axes(v, base)
    const cols = fieldsOf(v, base)
    const subset = rows.filter(
      (z) => filter === 'all' || (filter === 'errors' && !z.right) || z.status === filter,
    )
    const labels = world.labels
    const pick = (key, label, cur, opts) =>
      `<label>${label}<select data-evinput="${key}">${opts.map(([k, name]) => `<option${k === cur ? ' selected' : ''} value="${k}">${name}</option>`).join('')}</select></label>`
    const filt = [
      ['all', 'All sites'],
      ...(base ? [['errors', 'Current errors']] : []),
      ...(base ? Object.keys(symbols) : ['correct', 'incorrect']).map((k) => [
        k,
        k === 'new' ? 'New errors' : words[k][0].toUpperCase() + words[k].slice(1),
      ]),
    ]
    const opts = cols.map((k) => [k, field(v.mission, k) + (source(ctx, k) ? ' · ' + source(ctx, k) : '')])
    const data = subset
      .map(
        (
          z,
        ) => `<tr${z.index === index ? ' class="ev-hot"' : ''} data-evidence="inspect" data-index="${z.index}"><th scope="row">${z.id}</th>
    <td>${labels[z.truth]}</td>${base ? `<td>${labels[z.old.guess]}</td>` : ''}<td>${labels[z.guess]}</td>
    <td style="color:${z.status === 'stillCorrect' ? 'inherit' : color[z.status]}">${words[z.status]}</td>
    ${[x, y].map((k) => `<td>${reading(z, k).toFixed(3)}</td>`).join('')}</tr>`,
      )
      .join('')
    const count = rows.filter((z) => !z.right).length
    const legend = base ? ctx.diff.counts : { correct: rows.length - count, incorrect: count }
    container.innerHTML = `<div class="ev-options">${pick('x', 'Horizontal', x, opts)}${pick('y', 'Vertical', y, opts)}${pick('filter', 'Show', filter, filt)}</div>
   <div class="ev-wrap">
    <div>${scatter(ctx, subset, x, y)}
     <div class="ev-key">${Object.entries(legend)
       .map(([k, n]) => `<span>${symbol(k)}${n} ${words[k]}${k === 'new' && n !== 1 ? 's' : ''}</span>`)
       .join('')}</div>
    </div>
    <div class="ev-list">
     <strong role="status">${subset.length} of ${rows.length} validation sites</strong>
     ${
       subset.length
         ? `<div class="ev-jump">${pick(
             'site',
             'Site',
             index,
             subset.map((z) => [z.index, z.id + ' · ' + words[z.status]]),
           )}${link('current', 'Inspect')}</div>
      <div class="ev-scroll" tabindex="0" role="region" aria-label="Validation data">
       <table><thead><tr><th>Site</th><th>Actual</th>${base ? `<th>${run(base)}</th>` : ''}<th>${run(v)}</th><th>Result</th><th>${field(v.mission, x)}</th><th>${field(v.mission, y)}</th></tr></thead>
       <tbody>${data}</tbody></table>
      </div>`
         : '<p>No sites match this filter.</p>'
     }
    </div>
   </div>`
    const scroll = container.querySelector('.ev-scroll'),
      row = container.querySelector('.ev-hot')
    if (scroll && row) scroll.scrollTop = row.offsetTop - scroll.clientHeight / 2
    if (focus) container.querySelector(`[data-evinput="${focus}"]`)?.focus({ preventScroll: true })
  }

  document.addEventListener('change', (e) => {
    const key = e.target.dataset.evinput
    if (!key || !dialog) return
    const { v, base, rows } = dialog
    const k = e.target.value
    if (key === 'x' || key === 'y') {
      const [x, y] = axes(v, base)
      if (key === 'x') setAxes(v, k, y === k ? x : y)
      else setAxes(v, x === k ? y : x, k)
    } else if (key === 'filter') {
      dialog.filter = k
      dialog.index = rows.find((z) => k === 'all' || (k === 'errors' && !z.right) || z.status === k)?.index
    } else if (key === 'site') dialog.index = Number(k)
    redraw(key)
  })
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-evidence]')
    if (!btn) return
    const ctx = btn.closest('.ev-view') ? dialog : stage
    if (!ctx) return
    const { v, base, index } = ctx
    const act = btn.dataset.evidence
    if (act === 'plot') plot(v, base, index)
    if (act === 'forest') forest(v)
    if (act === 'inspect') inspect(v, base, Number(btn.dataset.index))
    if (act === 'current') inspect(v, base, index)
  })
  window.LREvidence = Object.freeze({ render, inspect, plot, pair, axes, setAxes, art })
})()
