// LabelRush validation comparison. All returned strings, including source, are plain text.
;(function () {
  'use strict'

  const same = (left, right) =>
    left.length === right.length && left.every((item, index) => item === right[index])
  const hasId = value => Number.isSafeInteger(value) ||
    (typeof value === 'string' && value.trim().length > 0)
  const sameSplit = (a, b) => ['mission', 'dataVersion', 'split'].every(key =>
    hasId(a[key]) && a[key] === b[key])
  const emptyCounts = () => ({fixed: 0, new: 0, stillWrong: 0, stillCorrect: 0})

  // History is in insertion order. Pruned runs need not have consecutive numbers.
  function defaultPair(runs, activeId) {
    const index = runs.findIndex(run => run.id === activeId)
    if (index < 0) return null
    const selected = runs[index]
    const other = run => run.id !== activeId && sameSplit(selected, run)
    for (let i = index - 1; i >= 0; i--) {
      if (other(runs[i])) return [runs[i], selected]
    }
    const next = runs.slice(index + 1).find(other)
    return next ? [selected, next] : null
  }

  function comparisonNote(a, b, changes, changed) {
    const messages = []
    if (changes.code === null) messages.push('External code unknown.')
    if (changed.length > 1) {
      messages.push('Several things changed. Keep two fixed to isolate the third.')
    } else if (changes.code === null) {
      if (changed.length) messages.push(changes.rows ? 'Training rows changed.' : 'Features changed.')
    } else if (changes.code) {
      messages.push(`Python changed. Same ${a.rowIds.length} training rows and features.`)
    } else if (changes.rows) {
      messages.push('Training rows changed. Same code and features.')
    } else if (changes.features) {
      messages.push(`Same code and ${a.rowIds.length} training rows.`)
      const added = b.features.filter(key => !a.features.includes(key))
      if (added.length === 1 && same(a.features, b.features.filter(key => key !== added[0])) && b.cost > a.cost) {
        const name = window.Market?.[a.mission]?.sensors.find(s=>s.key===added[0])?.name || 'One new feature'
        const cost = b.cost - a.cost
        messages.push(`${name} cost ${cost} credit${cost === 1 ? '' : 's'}.`)
      } else {
        messages.push('Features changed.')
      }
    } else {
      messages.push('Same Python, rows and features. Randomness can still change predictions.')
    }
    return messages.join(' ')
  }

  function compareRuns(a, b, validation) {
    if (!a || !b || !hasId(a.id) || !hasId(b.id) || a.id === b.id) {
      throw Error('Select two different saved runs.')
    }
    if (!sameSplit(a, b)) throw Error('Choose runs from the same mission, data version and validation split.')
    if (!Array.isArray(validation) || validation.length !== 100) {
      throw Error('Expected the 100 validation locations.')
    }
    for (const run of [a, b]) {
      if (!['csv', 'python'].includes(run.source) ||
          (run.source === 'python' && typeof run.code !== 'string') ||
          !Array.isArray(run.rowIds) || !Array.isArray(run.features) ||
          !Number.isInteger(run.cost) || run.cost < 0 || run.cost > 12 ||
          !Number.isInteger(run.score) || run.score < 0 || run.score > 10000) {
        throw Error('The saved run receipt is incomplete.')
      }
      if (run.val?.length !== validation.length) throw Error('Expected 100 validation predictions per run.')
    }

    const counts = emptyCounts(), byClass = [emptyCounts(), emptyCounts()]
    const totals = [0, 0], correctA = [0, 0], correctB = [0, 0], locations = []
    // The position in the canonical split is stable even when exported IDs change.
    for (let index = 0; index < validation.length; index++) {
      const [x, y, truth] = validation[index] || []
      const left = a.val[index], right = b.val[index]
      if (!Number.isFinite(x) || !Number.isFinite(y) ||
          [truth, left, right].some(label => label !== 0 && label !== 1)) {
        throw Error(`Invalid coordinates or label at validation location ${index + 1}.`)
      }
      const okA = left === truth, okB = right === truth
      const change = okA ? (okB ? 'stillCorrect' : 'new') : (okB ? 'fixed' : 'stillWrong')
      counts[change]++
      byClass[truth][change]++
      totals[truth]++
      if (okA) correctA[truth]++
      if (okB) correctB[truth]++
      locations.push({id: 'V' + String(index + 1).padStart(3, '0'), index,
        x, y, truth, a: left, b: right, change})
    }
    if (!totals[0] || !totals[1]) throw Error('Both classes must be present.')

    const changes = {
      rows: !same(a.rowIds, b.rowIds),
      features: !same(a.features, b.features),
      code: a.source === 'csv' || b.source === 'csv' ? null : a.code !== b.code
    }
    const changed = Object.keys(changes).filter(key => changes[key])
    return {
      mission: a.mission, ids: [a.id, b.id], costs: [a.cost, b.cost],
      scores: [a.score, b.score], delta: b.score - a.score,
      totals, correctA, correctB, net: correctB.map((n, i) => n - correctA[i]),
      counts, byClass, changedPredictions: counts.fixed + counts.new, locations, changes,
      isolated: changes.code !== null && changed.length === 1 ? changed[0] : null,
      note: comparisonNote(a, b, changes, changed)
    }
  }

  // Ordered longest common subsequence. Bound both matrix size and string work.
  function lineDiff(a, b, context = 3) {
    if (typeof a !== 'string' || typeof b !== 'string') throw Error('External code unknown.')
    if (context !== Infinity && (!Number.isSafeInteger(context) || context < 0)) {
      throw RangeError('Context must be a nonnegative line count.')
    }
    if (a.length + b.length > 120000) return {mode: 'side-by-side', a, b}
    const left = a.split('\n'), right = b.split('\n')
    const n = left.length, m = right.length
    if (n + m > 4000 || n * m > 500000) return {mode: 'side-by-side', a, b}
    const lcs = Array.from({length: n + 1}, () => new Uint16Array(m + 1))
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        lcs[i][j] = left[i] === right[j] ? 1 + lcs[i + 1][j + 1]
          : Math.max(lcs[i + 1][j], lcs[i][j + 1])
      }
    }
    let i = 0, j = 0
    const lines = []
    while (i < n || j < m) {
      if (i < n && j < m && left[i] === right[j]) {
        const start = i
        while (i < n && j < m && left[i] === right[j]) { i++; j++ }
        const length = i - start
        const before = start || j > length ? context : 0
        const after = i < n || j < m ? context : 0
        for (let k = 0; k < length; k++) {
          if (a !== b && k === before && length > before + after) {
            const count = length - before - after
            lines.push({type: 'skip', a: null, b: null, text: `${count} unchanged line${count === 1 ? '' : 's'}`, count})
            k += count - 1
          } else {
            lines.push({type: 'same', a: start + k + 1, b: j - length + k + 1, text: left[start + k]})
          }
        }
      } else if (j === m || (i < n && lcs[i + 1][j] >= lcs[i][j + 1])) {
        lines.push({type: 'remove', a: i + 1, b: null, text: left[i++]})
      } else {
        lines.push({type: 'add', a: null, b: j + 1, text: right[j++]})
      }
    }
    return {mode: 'diff', lines}
  }

  // Mix the correct answer with three distinct, feasible alternatives. Stable on redraw.
  function choices(format, first, second, otherFirst, otherSecond, seed) {
    const options = [format(first, second), format(otherFirst, second),
      format(first, otherSecond), format(otherFirst, otherSecond)]
    const answer = seed % options.length
    options.unshift(...options.splice(options.length - answer))
    return {options, answer}
  }

  // Describe observations only. No parameter or model is inferred from free-form Python.
  function observation(result, names = ['Class 0', 'Class 1']) {
    const {mission, byClass, correctA, correctB, totals, net} = result
    const [negative, positive] = names
    const eligible = ['rows', 'features', 'code'].includes(result.isolated)
    const seed = correctB[0] + correctA[1]
    const alternative = (n, initial, total) => n ? 0 : initial === total ? -1 : 1
    const explain = [1, 0].map(k =>
      `${names[k]} correct went from ${correctA[k]}/${totals[k]} to ${correctB[k]}/${totals[k]}.`
    ).join(' ')
    if (mission === 'forest') {
      return {
        prompt: `Which run missed fewer ${positive} sites?`,
        options: ['Run A', 'Run B', 'Same number of misses'],
        answer: net[1] < 0 ? 0 : net[1] > 0 ? 1 : 2,
        explanation: `Run A missed ${totals[1] - correctA[1]}. Run B missed ${totals[1] - correctB[1]}.`,
        eligible
      }
    }
    if (mission === 'ocean' || mission === 'factory') {
      const direction = value => value === 0 ? 'same' : value > 0 ? 'higher' : 'lower'
      const format = (p, n) => `${positive} ${direction(p)} · ${negative} ${direction(n)}`
      return {
        prompt: mission === 'ocean'
          ? `Did ${positive} recall improve at the expense of ${negative} recall?`
          : 'Did both classes improve? Compare their recall in B with A.',
        ...choices(format, net[1], net[0], alternative(net[1], correctA[1], totals[1]),
          alternative(net[0], correctA[0], totals[0]), seed),
        explanation: explain, eligible
      }
    }
    if (mission === 'lunar') {
      const signed = n => n > 0 ? '+' + n : n === 0 ? 'same' : String(n)
      const format = (found, alarms) => `Anomalies ${signed(found)} · False alarms ${signed(alarms)}`
      const found = net[1], alarms = -net[0]
      const otherFound = alternative(found, correctA[1], totals[1])
      const otherAlarms = alternative(alarms, totals[0] - correctA[0], totals[0])
      return {prompt: 'How did anomaly detections and false alarms change from A to B?',
        ...choices(format, found, alarms, otherFound, otherAlarms, seed),
        explanation: explain + ` False alarms went from ${totals[0] - correctA[0]} to ${totals[0] - correctB[0]}.`, eligible}
    }
    const a = byClass[0].fixed, b = byClass[1].fixed
    return {prompt: 'Which class had more mistakes fixed in Run B?',
      options: [negative, positive, 'Same number of fixes'], answer: a > b ? 0 : b > a ? 1 : 2,
      explanation: `Run B fixed ${a} mistakes for ${negative} and ${b} for ${positive}.`, eligible}
  }

  const api = Object.freeze({compareRuns, defaultPair, lineDiff, observation})
  if (typeof window !== 'undefined') window.LRCompare = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})()
