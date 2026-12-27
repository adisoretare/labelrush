'use strict'
// The planner quotes a whole attempt. Older runs can use fewer inputs than the draft.
function resourceGauge(p) {
  const meter = (
    label,
    amount,
    max,
    kind,
    symbol,
  ) => `<div class="pw-gauge pw-${kind} ${amount > max ? 'pw-over' : ''}">
   <div><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">${symbol}</svg>
    ${label} <strong>${amount}<span> / ${max}</span></strong></div>
   <div class="pw-segments" aria-hidden="true">${Array.from({ length: max }, (_, i) => `<i class="${i >= amount ? '' : kind === 'cash' && i >= p.spent ? 'pw-extra' : 'pw-on'}"></i>`).join('')}</div>
 </div>`
  return `<div class="pw-meters" role="group" aria-label="Deployment budget">
   ${meter('Credits', p.total, 12, 'cash', '<circle cx="12" cy="12" r="9"/><path d="M15 8.5a4.5 4.5 0 1 0 0 7"/>')}
   ${meter('Power', p.load, p.cap, 'watts', '<path d="M14 2 4 14h7l-1 8 10-13h-7z"/>')}
  </div>`
}
function powerNote(p) {
  if (p.spent > 12)
    return `Data alone is ${credit(p.spent - 12)} over budget. Drop a sensor or shrink the pack.`
  if (!p.ok)
    return `${credit(-p.left)} short for deployment. Power rental costs ${credit(p.rent)}. Try a lighter model.`
  if (p.rent)
    return `${p.spent} cr for data + ${p.rent} cr for extra power at the final test. ${p.left} cr left.`
  if (!p.model)
    return `${p.left} cr left · ${p.cap - p.load} power for a model. Extra power costs 1 cr per unit.`
  return `${p.left} cr left · ${p.cap - p.load} spare power. No rental needed.`
}
function powerPanel(p, detail = false) {
  return `<div class="pw-panel">${resourceGauge(p)}
 ${detail ? `<div class="pw-split">Power draw · Sites ${p.rows} + Sensors ${p.sensors} + Model ${p.model}</div>` : ''}
 <div aria-live="polite" class="pw-line ${!p.ok ? 'pw-warn' : ''}">${powerNote(p)}</div></div>`
}
function runBudget(v) {
  return Power.plan(d.id, v, v.code, 12 - r.cash - (r.final?.rent || 0))
}
function modelOptions(code, empty = false) {
  const idx = FieldModels.findIndex((m) => m.code === code)
  return (
    (empty
      ? `<option value="-1" ${idx < 0 ? 'selected' : ''} disabled>${Power.draw(code) ? 'Custom Python · 4 power' : 'Choose now or after buying'}</option>`
      : '') +
    FieldModels.map(
      (m, i) =>
        `<option value="${i}" ${idx === i ? 'selected' : ''}>${m.name} · ${Power.modelLoad[i]} power</option>`,
    ).join('')
  )
}
function planModel() {
  return `<label class="pw-model"><span>Model</span><select id="shopModel" aria-label="Plan your model">${modelOptions(r.code, true)}</select></label>`
}
document.addEventListener('change', (e) => {
  if (e.target.id !== 'shopModel' || r.final || job || sv.step !== 'shop') return
  const m = FieldModels[+e.target.value]
  if (!m) return
  e.target.value = String(FieldModels.findIndex((x) => x.code === r.code))
  requestCode(m.code, true)
})
