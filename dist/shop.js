'use strict'
// A free preview and a confirmed purchase are distinct. Neither selection
// nor switching packs alters the active model or the persisted budget.
let basket, order, owner
const priceOf = (next) => Catalog.cost(d.id, next) - Catalog.cost(d.id, r)
const keyList = (next) => columns(next).join(', ')
const shortage = (gap) => `Need ${gap} more credit${gap === 1 ? '' : 's'}`
const motionPref = matchMedia('(prefers-reduced-motion: reduce)')
let quiet = motionPref.matches
function motionMode(value) {
  quiet = value
  document.documentElement.classList.toggle('quiet', quiet)
  const el = $('#motion')
  el.innerHTML = icon(quiet ? 'play' : 'pause')
  el.title = quiet ? 'Play motion' : 'Pause motion'
  el.setAttribute('aria-label', el.title)
  if (quiet) document.getAnimations?.().forEach((a) => a.cancel())
}
motionPref.addEventListener('change', () => motionMode(motionPref.matches))
motionMode(quiet)
function animateIn(el, offset = 5) {
  if (!quiet && el?.animate)
    el.animate(
      [
        { opacity: 0.6, transform: `translateY(${offset}px)` },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 270, easing: 'cubic-bezier(.16,.88,.34,1)' },
    )
}
// Selections affect only the unpaid preview until the learner confirms.
function toggleProduct(type, n) {
  if (job || r.final || owner !== r || route !== 'home') return
  const next = { ...basket }
  if (type === 'pack') next.pack = n === basket.pack ? r.pack : n
  else {
    next.channels ^= 1 << n
    // At the last decision an alternate choice can replace the preview with one click.
    if (sv.step === 'result' && priceOf(next) > r.cash && !(r.channels & (1 << n)))
      next.channels = r.channels | (1 << n)
  }
  if (!Catalog.allowed(d.id, r, next)) return
  basket = next
  sv.forecast = null
  surveyPlan()
  $(`#plan [data-do=${type}][data-k="${n}"]`)?.focus({ preventScroll: true })
  say(
    `Preview, ${credit(priceOf(basket))}. ${dataset(basket)}. ${credit(r.cash - priceOf(basket))} left after purchase. ${powerNote(Power.plan(d.id, basket, r.code))}`,
  )
}
function clearChoices() {
  if (sv.step === 'confirm') sv.step = sv.returnTo || 'shop'
  basket = purchase(r)
  sv.forecast = null
  order = null
  surveyPlan()
}
function preview(mask) {
  if (r.final || job) return
  const next = { ...purchase(r), mask: r.mask | mask }
  const fee = priceOf(next)
  const ids = d.probes.flatMap((_, i) => (mask & ~r.mask & (1 << i) ? [siteId(i)] : []))
  if (!fee) return
  order = { next, round: r, key: Catalog.key(r) }
  const title = `Add row ${ids[0]}?`
  const info = `Row ${ids[0]}`
  const message =
    fee <= r.cash
      ? `${info} for ${credit(fee)}. Your model gets ${rowCount(next)} training rows with the same ${columns(r).length} features.`
      : 'You need more credits for this order. Training is free. Extra power is billed at the final test.'
  const rows = d.probes.flatMap(([x, y], i) => (ids.includes(siteId(i)) ? [[siteId(i), x, y, '2 cr']] : []))
  show(
    title,
    `<p>${message}</p>` +
      (fee <= r.cash
        ? table(['Row', 'x', 'y', 'Price'], rows) +
          `<div class="record"><div><small>Training rows</small>${rowCount(r)} → ${rowCount(next)}</div><div><small>Features</small>${columns(next).length}</div><div><small>Credits left</small>${r.cash} → ${r.cash - fee}</div></div>
     <p>One extra site draws 1 power. ${powerNote(Power.plan(d.id, next, r.code))}</p><small>${priceOf(basket) ? 'This order replaces the pending selections. ' : ''}Labels are revealed after purchase.</small>` +
          acts(button('cancelOrder', 'Cancel'), button('purchase', `Buy for ${credit(fee)}`, 'primary'))
        : acts(closeBtn())),
  )
}
function selectedOrder() {
  return { next: { ...basket }, round: owner, key: Catalog.key(r) }
}
function offerRun() {
  const fee = priceOf(basket)
  order = selectedOrder()
  show(
    'Use the selected data?',
    `<p>Your current model has ${dataset(r)}. You can run it for free or buy the selections first.</p>
    <div class="record"><div><small>After purchase</small>${rowCount(basket)} rows</div><div><small>Features</small>${columns(basket).length}</div><div><small>Credits left</small>${r.cash - fee}</div></div>
    <code>${keyList(basket)}</code><p>${powerNote(Power.plan(d.id, basket, r.code))}</p>` +
      acts(
        button('currentRun', 'Run current data'),
        button('buyRun', `Buy for ${credit(fee)} and run`, 'primary'),
      ),
  )
}
function buy(source, thenRun = false) {
  const receipt = order
  if (!receipt || r.final || job || route !== 'home') return
  const { next } = receipt,
    fee = priceOf(next)
  if (
    receipt.round !== r ||
    receipt.key !== Catalog.key(r) ||
    !Catalog.allowed(d.id, r, next) ||
    fee <= 0 ||
    fee > r.cash
  )
    return
  order = null
  Object.assign(r, next, { cash: r.cash - fee })
  basket = purchase(r)
  modal.close()
  persist()
  if (source.closest('#modal') && !thenRun) sv.forecast = null
  sv.step = hasModel() ? 'ready' : 'methods'
  render()
  if (!thenRun) svFocus()
  say(`Paid ${credit(fee)}. ${dataset(r)}. ${r.cash} credits left.`)
  tone(660)
  if (thenRun) run()
}
