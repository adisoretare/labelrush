// Power is a simulated deployment limit. It is never inferred from browser speed.
// Data purchases persist. Rental is billed once, only on the chosen final test.
;(function () {
  'use strict'
  const cap = 8
  const packLoad = Object.freeze({ 0: 0, 10: 1, 50: 3, 200: 6 })
  const modelLoad = Object.freeze([2, 1, 3, 3, 4])
  function draw(code) {
    if (
      typeof code === 'string' &&
      !code.split('\n').some((line) => line.trim() && !line.trim().startsWith('#'))
    )
      return 0
    return modelLoad[window.FieldModels.findIndex((m) => m.code === code)] ?? 4
  }
  function plan(id, snapshot, code = snapshot.code, spent = window.Catalog.cost(id, snapshot)) {
    const rows = packLoad[snapshot.pack || 0] + window.Catalog.rows(snapshot) - 2 - (snapshot.pack || 0)
    const sensors = window.Catalog.sensors(id, snapshot).length
    const model = draw(code)
    const load = rows + sensors + model
    const rent = Math.max(0, load - cap)
    const total = spent + rent
    const left = 12 - total
    return { load, cap, rent, spent, total, left, ok: left >= 0, rows, sensors, model }
  }
  window.Power = Object.freeze({ cap, packLoad, modelLoad, draw, plan })
})()
