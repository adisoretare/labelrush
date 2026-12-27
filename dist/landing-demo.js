// A disposable two-run comparison. The shared worker already has a
// validation-only mode, so no attempt, journal or training purchase is needed.
;(function () {
  'use strict'
  let pending = null

  function aborted() {
    return new DOMException('The sample experiment was closed.', 'AbortError')
  }

  const baseline = Object.freeze({ pack: 50, mask: 0, channels: 4, method: 0 })
  function selectionOf(key) {
    if (key === 'dust' || key === 'height') return { ...baseline, channels: key === 'dust' ? 5 : 6 }
    if (
      !key ||
      !Number.isInteger(key.method) ||
      !FieldModels[key.method] ||
      !Catalog.allowed('mars', baselineEmpty, key) ||
      key.mask !== 0
    )
      throw Error('Choose a model and an affordable set of inputs.')
    return { pack: key.pack, channels: key.channels, mask: 0, method: key.method }
  }
  const baselineEmpty = { mask: 0, pack: 0, channels: 0 }
  async function fit(ticket, selection) {
    if (pending !== ticket) throw aborted()
    if (job) throw Error('Finish the current run first.')
    // Never even access Mars test rows on this practice path.
    const { id, labels, free, probes, validation, target } = Challenges.mars
    const survey = { id, labels, free, probes, validation, target, test: [] }
    const { code } = FieldModels[selection.method]
    const data = Catalog.create(survey, selection, id, code)
    const { features, train, validation: sites } = Catalog.arrays(data)
    if (train.length !== 2 + selection.pack || sites.length !== 100) throw Error('Missing sites.')

    const reply = await new Promise((resolve, reject) => {
      startJob(code, selection, {
        demoInputs: { features, train, validation: sites },
        resolve,
        reject,
      })
    })
    if (pending !== ticket) throw aborted()
    const { val } = reply
    if (!Array.isArray(val) || val.length !== sites.length || val.some((v) => v !== 0 && v !== 1)) {
      throw Error('The sample model did not return a prediction for each site.')
    }
    const score = LRModel.evaluate(validation, val).score
    return Object.freeze({ score, val: Object.freeze(val) })
  }

  function run(key, reference = baseline, single = false) {
    let selection
    try {
      selection = selectionOf(key)
      reference = selectionOf(reference)
    } catch (err) {
      return Promise.reject(err)
    }
    key = JSON.stringify([reference, selection, single])
    if (pending) {
      return pending.key === key ? pending.promise : Promise.reject(Error('The sample is already running.'))
    }
    const ticket = { key }
    pending = ticket
    ticket.promise = (async () => {
      try {
        if (single) return await fit(ticket, selection)
        const before = await fit(ticket, reference)
        const after = await fit(ticket, selection)
        return Object.freeze({ before, after })
      } finally {
        if (pending === ticket) pending = null
      }
    })()
    return ticket.promise
  }

  function cancel() {
    if (!pending) return
    pending = null
    // release() clears the deadline and detaches the old request ID. A late
    // reply is ignored by studio.js while the warm interpreter stays available.
    if (job?.demoInputs) release().reject(aborted())
  }

  const measure = selection => run(selection, baseline, true)
  window.LRLandingDemo = Object.freeze({ run, measure, cancel, baseline })
})()
