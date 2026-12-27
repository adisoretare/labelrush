'use strict'
// A local inspection desk. Keep future packs anonymous, and never read
// validation or test rows. Only the Owned rows view renders individual sites.
const CampaignData = (() => {
  const count = (rows) => rows.reduce((total, row) => total + row.label, 0)
  function training(snapshot) {
    const { id, labels, free, probes, target } = d
    const input = Catalog.create({ id, labels, free, probes, target, validation: [], test: [] }, snapshot)
    return [...input.seeds, ...input.purchased]
  }
  function card({ pack, rows }, selected) {
    const n = rows.length, positives = count(rows)
    const bin = (x) => Math.min(3, Math.floor(4 * x))
    const areas = new Set(rows.map(({ x, y }) => bin(x) + 4 * (3 - bin(y))))
    const cost = Catalog.prices[pack] - Catalog.prices[r.pack]
    const price = cost < 0 ? 'Included' : cost === 0 ? 'Owned' : cost + ' cr'
    const title = pack ? pack + ' sites' : 'No pack'
    const summary = `${title}, ${price}. ${n} total. ${n - positives} ${d.labels[0]}, ${positives} ${d.labels[1]}. ${areas.size} of 16 areas.`
    return `<button type="button" class="cd-card" data-cd-pack="${pack}" aria-label="${summary}" aria-pressed="${selected}">
      <span><b>${title}</b><small>${price}</small></span>
      <span class="cd-split" aria-hidden="true"><i style="width:${100 * positives / n}%"></i></span>
      <span class="cd-count"><b>${n - positives}</b><b>${positives}</b></span>
      <span class="cd-area"><span aria-hidden="true">${Array.from({ length: 16 }, (_, i) => areas.has(i) ? '<i class="cd-filled"></i>' : '<i></i>').join('')}</span>${areas.size}/16 areas</span>
    </button>`
  }
  // These are prompts about the displayed cells, never model scores or
  // level-specific solutions. Check the sample sizes before inferring a shape.
  function hypothesis(cells) {
    if (cells.some(({ n }) => n < 5))
      return ['Too few examples?', 'At least one group has fewer than five sites. A few new labels could change the pattern. Try another pack before trusting a vote from nearby sites.']
    const [a, b, c, e] = cells.map(cell => cell.rate)
    const sorted = [a, b, c, e].sort((x, y) => x - y)
    if (sorted[3] - sorted[0] < 25)
      return ['Similar groups', 'The four rates differ by less than 25 percentage points. Check a different feature pair. A finer split might also reveal a pattern these groups hide.']
    if (Math.min(a, e) - Math.max(b, c) > 30 || Math.min(b, c) - Math.max(a, e) > 30)
      return ['Opposite corners', 'Two diagonal groups have higher rates. One straight line cannot isolate opposite corners. Try a decision tree or a support vector machine.']
    if ((sorted[3] - sorted[2] > 40) !== (sorted[1] - sorted[0] > 40))
      return ['One corner stands out', 'Could two cutoffs explain this corner? A decision tree can split on one reading and then the other. Compare it with logistic regression.']
    if ((b - a) * (e - c) < 0 && (c - a) * (e - b) < 0)
      return ['A change in direction', 'Moving right raises the rate in one row and lowers it in the other. Try a tree to test whether the readings work differently together.']
    return ['Look for a slope', 'Does the rate rise or fall as you move right or up? Try a straight boundary with logistic regression, then see whether a tree improves on it.']
  }
  function preview({ pack, rows, next }, pair, pairs, names) {
    const [x, y] = pairs[pair]
    const cells = Array.from({ length: 4 }, (_, index) => {
      const group = rows.filter(row => Number(row[x] >= 0.5) + 2 * Number(row[y] >= 0.5) === index)
      const n = group.length, hits = count(group)
      return { n, hits, rate: n ? Math.round(hits * 100 / n) : null }
    })
    const restricted = changedData(next, r)
    const cell = ({ n, hits, rate }) => {
      const hide = restricted && n < 3
      if (hide || !n) return `<td>—<small>${n} site${n === 1 ? '' : 's'}</small></td>`
      return `<td class="${rate >= 65 ? 'cd-high' : rate <= 35 ? 'cd-low' : ''}">${rate}%<small>${hits} of ${n}</small></td>`
    }
    const [title, advice] = hypothesis(cells)
    const packLabel = pack ? `${pack}-site pack` : 'No pack'
    const cost = priceOf(next)
    const actionable = sv.step === 'shop' && pack !== basket.pack && Catalog.allowed(d.id, r, next)
    const message = pack < r.pack
      ? 'This smaller pack is already included in your data.'
      : sv.step !== 'shop'
        ? 'To change your pack, choose Manage budget.'
        : pack === basket.pack
          ? 'This pack choice is already in your plan.'
          : cost > r.cash
            ? `${credit(cost - r.cash)} short with the selected sensors.`
            : `${credit(cost)} for planned purchases. ${powerNote(Power.plan(d.id, next, r.code))}`
    return `<div class="cd-feature">
      <label>${rows.length} training sites · ${packLabel}
        <select aria-label="Feature pair" data-cd-pair>${pairs.map(([a, b], i) =>
          `<option value="${i}" ${i === pair ? 'selected' : ''}>${names[a]} × ${names[b]}</option>`
        ).join('')}</select>
      </label>
      <div class="cd-explain">${next.channels ? 'Compare pairs from your selected features.' : 'Select sensors in Plan to compare their readings here.'}</div>
    </div>
    <div class="cd-chart">
      <table aria-label="Share of ${d.labels[1]} by ${names[x]} and ${names[y]}">
        <thead><tr><th>${d.labels[1]} %</th><th scope="col">Low<br>${names[x]}</th><th scope="col">High<br>${names[x]}</th></tr></thead>
        <tbody>
          <tr><th scope="row">High<br>${names[y]}</th>${cell(cells[2])}${cell(cells[3])}</tr>
          <tr><th scope="row">Low<br>${names[y]}</th>${cell(cells[0])}${cell(cells[1])}</tr>
        </tbody>
      </table>
      <div class="cd-tip"><strong>${title}</strong><p>${advice}</p>
        <p>Compare models on the same validation sites.</p></div>
    </div>
    <div class="cd-explain">High starts at 0.5 on a 0–1 scale. ${restricted ? 'Preview rates need at least three sites per cell.' : 'A dash marks an empty group.'}</div>
    <div class="cd-actions"><span>${message}</span>${actionable
      ? '<button class="primary" data-cd-apply>Use in plan' + icon('arrow') + '</button>'
      : closeBtn(sv.step === 'shop' ? 'Back to plan' : 'Back to model')}</div>`
  }
  function owned(rows, names, filter, sort, page) {
    const n = 7
    const fields = ['id', 'label', ...columns(r)]
    const headers = { ...names, id: 'Site', label: 'Class' }
    const selected = rows.filter(row => filter === 'all' || row.label === +filter)
    const [key, dir] = sort.split(':')
    if (key !== 'id') selected.sort((a, b) => (a[key] - b[key]) * Number(dir))
    const first = page * n, last = Math.min(first + n, selected.length)
    return `<div class="cd-filters">
      <label>Class<select data-cd-filter>${['All classes', ...d.labels].map((s, i) => {
        const value = i ? String(i - 1) : 'all'
        return `<option value="${value}" ${value === filter ? 'selected' : ''}>${s}</option>`
      }).join('')}</select></label>
      <label>Sort by<select data-cd-sort><option value="id">Original order</option>${columns(r).flatMap(k =>
        [1, -1].map(order => `<option value="${k}:${order}" ${sort === k + ':' + order ? 'selected' : ''}>${headers[k]} · ${order === 1 ? 'low first' : 'high first'}</option>`)
      ).join('')}</select></label>
    </div>
    <div class="cd-explain">Compare labels at similar readings. All values use a 0–1 scale. Only owned sites and sensors appear here.</div>
    <div class="cd-scroll" role="region" aria-label="Owned training sites" tabindex="0">
      <table><thead><tr>${fields.map(k => `<th scope="col">${headers[k]}</th>`).join('')}</tr></thead>
      <tbody>${selected.slice(first, last).map(row =>
        `<tr><th scope="row">${row.id}</th><td class="cd-class-${row.label}">${d.labels[row.label]}</td>${columns(r).map(k => `<td>${row[k].toFixed(5)}</td>`).join('')}</tr>`
      ).join('')}</tbody></table>
    </div>
    <div class="cd-actions"><span role="status">Rows ${first + 1}–${last} of ${selected.length}</span>${button('data', 'Raw table')}
      <button data-cd-page="-1" ${first === 0 ? 'disabled' : ''}>Previous</button>
      <button data-cd-page="1" ${last === selected.length ? 'disabled' : ''}>Next</button></div>`
  }
  function open() {
    if (r.final || job || owner !== r) return
    const round = r, plan = basket
    const names = { x: 'x', y: 'y', ...Object.fromEntries(Catalog.sensors(d.id, plan).map(s => [s.key, s.name])) }
    const fields = columns(plan).reverse()
    const pairs = fields.flatMap((b, i) => fields.slice(i + 1).map(a => [a, b]))
    const rows = training(r)
    const packs = Object.keys(Catalog.prices).map(key => {
      const next = { ...plan, pack: +key }
      return { next, rows: training(next), pack: +key }
    })
    // When no pack is selected, preview the first affordable upgrade.
    let pack = plan.pack || (Catalog.allowed(d.id, r, { ...plan, pack: 10 }) ? 10 : 0)
    let pair = 0, filter = 'all', sort = 'id', page = 0
    let table = sv.step !== 'shop'
    show('Inspect data', `<div class="cd-desk">
      <div class="cd-switch" role="group" aria-label="Inspect training data">
        <button data-cd-tab="packs">${icon('layers')}Compare packs</button>
        <button data-cd-tab="rows">${icon('table')}Owned rows (${rows.length})</button>
      </div>
      <div class="cd-content"></div></div>`, true)
    const desk = modal.querySelector('.cd-desk')
    function render(focus) {
      const result = packs.find(p => p.pack === pack)
      for (const tab of desk.querySelectorAll('[data-cd-tab]'))
        tab.setAttribute('aria-pressed', String(table === (tab.dataset.cdTab === 'rows')))
      desk.querySelector('.cd-content').innerHTML = table ? owned(rows, names, filter, sort, page) : `
        <div class="cd-key"><strong>${d.labels[0]}</strong><strong>${d.labels[1]}</strong><span>4 × 4 grid of x and y</span></div>
        <div class="cd-packs" role="group" aria-label="Preview a pack for free">${packs.map(p => card(p, p.pack === pack)).join('')}</div>
        <div class="cd-explain">Counts include ${rows.length - r.pack} ${r.mask ? 'starter and individual sites' : 'starter sites'}. Which pack covers enough areas and examples of both classes?</div>
        ${preview(result, pair, pairs, names)}`
      if (focus) desk.querySelector(focus)?.focus({ preventScroll: true })
    }
    desk.onclick = e => {
      const button = e.target.closest('button')
      if (!button || button.disabled || r !== round || plan !== basket || !modal.open) return
      const { cdTab, cdPack, cdPage, cdApply } = button.dataset
      if (cdTab) {
        table = cdTab === 'rows'
        render()
      } else if (cdPack) {
        pack = +cdPack
        render(`[data-cd-pack="${pack}"]`)
      } else if (cdPage) {
        page += +cdPage
        render()
        const same = desk.querySelector(`[data-cd-page="${cdPage}"]`)
        const target = same.disabled ? desk.querySelector('[data-cd-page]:enabled') : same
        target?.focus({ preventScroll: true })
      } else if (cdApply != null && sv.step === 'shop' && pack !== basket.pack) {
        modal.close()
        toggleProduct('pack', pack === r.pack ? basket.pack : pack)
        if (pack === r.pack) $('#plan [data-survey=inspectData]')?.focus({ preventScroll: true })
        else document.activeElement?.scrollIntoView({ block: 'nearest' })
      }
    }
    desk.onchange = e => {
      const el = e.target
      if (el.hasAttribute('data-cd-pair')) {
        pair = +el.value
        render('[data-cd-pair]')
      } else {
        const byClass = el.hasAttribute('data-cd-filter')
        if (byClass) filter = el.value
        else sort = el.value
        page = 0
        render(byClass ? '[data-cd-filter]' : '[data-cd-sort]')
      }
    }
    render()
  }
  return Object.freeze({ open })
})()
