// One localStorage value per mission. Draft conflicts survive a reload in this tab.
;(function () {
  'use strict'
  const { Challenges, Catalog, LRModel } = window
  // Fieldwork uses different maps. Never import an earlier campaign's predictions.
  const schema = 5,
    dataVersion = 'v2'
  const prefix = 'label-rush.fieldwork.' + schema + '.'
  const missions = ['mars', 'ocean', 'forest', 'factory', 'lunar']
  const key = (id) => prefix + id
  const prefsKey = prefix + 'preferences'
  const empty = { mask: 0, pack: 0, channels: 0 }
  const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
  const integer = (x, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(x) && x >= 0 && x <= max
  const binary = (x, n) =>
    Array.isArray(x) && x.length === n && !Array.from(x).some((k) => k !== 0 && k !== 1)
  const matches = (x, expected) =>
    Array.isArray(x) && x.length === expected.length && expected.every((value, i) => value === x[i])
  const copy = (x) => JSON.parse(JSON.stringify(x))
  const requireValid = (condition) => {
    if (!condition) throw Error('Invalid mission record')
  }
  const numberOf = (r) => r.attempt ?? 1

  // Training IDs are independent of sensor ownership. Reuse them during validation.
  const rowCache = new Map()
  function rowIds(id, v) {
    const cacheKey = [id, v.mask, v.pack].join('/')
    if (!rowCache.has(cacheKey)) {
      const data = Catalog.create(Challenges[id], v, id, null)
      rowCache.set(
        cacheKey,
        [...data.seeds, ...data.purchased].map((row) => row.id),
      )
    }
    return rowCache.get(cacheKey).slice()
  }

  function retain(round) {
    if (round.runs.length <= 30) return
    const best = round.runs.reduce((a, b) => (a.score >= b.score ? a : b))
    while (round.runs.length > 30) {
      const index = round.runs.findIndex((v) => v !== best && v.num !== round.active)
      const [old] = round.runs.splice(index, 1)
      // Retire predictions and code. Preserve the learner's own observations
      // and the original run number, even when its parent is gone too.
      const entry = round.journal?.[old.id]
      if (entry && !entry.note.trim() && entry.first == null && !entry.forecast && entry.pin == null)
        delete round.journal[old.id]
    }
  }

  // Schema 5 records may predate field notes. References are local to the
  // enclosing mission / version / attempt, so renumbering a conflicting path
  // never redirects its notes into another path's Run 01.
  function readJournal(round) {
    const choice = (value) => value === null || integer(value, 2)
    if (round.pin !== undefined) requireValid(choice(round.pin))
    if (round.journal === undefined) return
    requireValid(object(round.journal))
    for (const [key, entry] of Object.entries(round.journal)) {
      const n = Number(key)
      requireValid(
        String(n) === key &&
          integer(n, round.total) &&
          n > 0 &&
          object(entry) &&
          (entry.base === null || (integer(entry.base, n - 1) && entry.base > 0)) &&
          choice(entry.pin) &&
          [null, 'fewer', 'same', 'more', 'unsure'].includes(entry.forecast) &&
          (entry.base !== null || entry.forecast === null) &&
          (entry.site === null || integer(entry.site, 99)) &&
          typeof entry.note === 'string' &&
          entry.note.length <= 600 &&
          choice(entry.first) &&
          choice(entry.latest) &&
          (entry.first === null) === (entry.latest === null),
      )
    }
  }

  // Decode only records from the current maps. A version mismatch never scores
  // old predictions against a different split or updates an earlier record.
  function readRun(id, v) {
    requireValid(
      object(v) &&
        integer(v.num) &&
        v.num > 0 &&
        integer(v.score, 10000) &&
        Catalog.allowed(id, empty, v) &&
        typeof v.imported === 'boolean' &&
        typeof v.model === 'string' &&
        typeof v.log === 'string',
    )
    if (v.dataVersion !== dataVersion) throw Error('incompatible')
    requireValid(
      v.mission === id &&
        v.split === 'validation' &&
        v.id === v.num &&
        (v.imported
          ? v.source === 'csv' && v.code === null
          : v.source === 'python' && typeof v.code === 'string') &&
        v.cost === Catalog.cost(id, v) &&
        matches(v.features, Catalog.features(id, v)) &&
        matches(v.rowIds, rowIds(id, v)) &&
        binary(v.val, 100) &&
        binary(v.test, 300),
    )
    v.score = LRModel.evaluate(Challenges[id].validation, v.val).score
    for (const array of [v.val, v.test, v.features, v.rowIds]) Object.freeze(array)
    return Object.freeze(v)
  }

  // Earlier Survey attempts closed before power rentals existed. Preserve their
  // receipts. New ones include rent even when the onboard supply was enough.
  const validSpend = (f) => integer(f.spent, 12) && (f.rent === undefined || integer(f.rent, f.spent))

  function readFinal(id, f, run) {
    requireValid(
      object(f) &&
        run &&
        f.num === run.num &&
        integer(f.score, 10000) &&
        validSpend(f) &&
        f.spent - (f.rent ?? 0) >= run.cost &&
        (f.rent === undefined || f.rent === window.Power.plan(id, run).rent) &&
        f.used === run.rowIds.length - 2,
    )
    f.score = LRModel.evaluate(Challenges[id].test, run.test).score
    if (run.imported) f.code = null
  }

  function readRound(id, r) {
    requireValid(
      object(r) &&
        integer(numberOf(r)) &&
        numberOf(r) > 0 &&
        Catalog.allowed(id, empty, r) &&
        integer(r.cash, 12) &&
        r.cash === 12 - Catalog.cost(id, r) - (r.final?.rent ?? 0) &&
        typeof r.code === 'string' &&
        integer(r.total) &&
        Array.isArray(r.runs) &&
        r.runs.length <= 30 &&
        (r.cursor == null || (object(r.cursor) && integer(r.cursor.line) && integer(r.cursor.ch))) &&
        (r.hint == null || integer(r.hint)),
    )
    if (r.origin) {
      requireValid(
        integer(r.origin.attempt) && r.origin.attempt > 0 && integer(r.origin.run) && r.origin.run > 0,
      )
    }
    let previous = 0
    for (const v of r.runs) {
      readRun(id, v)
      requireValid(v.num > previous && Catalog.allowed(id, v, r))
      previous = v.num
    }
    const active = r.runs.find((v) => v.num === r.active)
    requireValid(previous === r.total && (r.total ? active : r.active === null))
    readJournal(r)
    if (r.final !== null) {
      readFinal(id, r.final, active)
      requireValid(r.final.spent === 12 - r.cash)
    }
  }

  function decode(id, record) {
    requireValid(object(record))
    if (record.schema !== schema || record.dataVersion !== dataVersion) throw Error('incompatible')
    requireValid(record.mission === id && integer(record.revision) && record.revision > 0)
    const { round, archive, best, efficiency, explained, last } = record
    requireValid(Array.isArray(archive) && (round !== null || !archive.length))
    const attempts = round === null ? [] : [round, ...archive]
    const seen = new Set()
    for (const saved of attempts) {
      readRound(id, saved)
      requireValid(!seen.has(numberOf(saved)))
      seen.add(numberOf(saved))
    }
    for (const saved of attempts) {
      if (saved.origin)
        requireValid(seen.has(saved.origin.attempt) && saved.origin.attempt !== numberOf(saved))
    }
    if (best != null) requireValid(object(best) && integer(best.score, 10000) && validSpend(best))
    if (efficiency != null)
      requireValid(object(efficiency) && validSpend(efficiency) && integer(efficiency.used, 212))
    requireValid(explained == null || typeof explained === 'boolean')
    if (last != null) {
      requireValid(object(last))
      readFinal(id, last.final, readRun(id, last.run))
    }
    return record
  }

  // A conflicting save may already contain many of the same attempts. Keep the
  // chosen one active. Keep changed alternatives as separate attempts and
  // rewrite references if the same attempt number was used by both tabs.
  function merge(primary, other) {
    if (!primary.round) return other
    if (!other.round) return primary
    const base = [primary.round, ...primary.archive]
    const byNumber = new Map(base.map((v) => [numberOf(v), v]))
    const alternate = [other.round, ...other.archive].sort((a, b) => numberOf(a) - numberOf(b))
    const numbering = new Map()
    let last = Math.max(...byNumber.keys(), ...alternate.map(numberOf))
    for (const v of alternate) {
      const match = byNumber.get(numberOf(v))
      const distinct = match && JSON.stringify(match) !== JSON.stringify(v)
      numbering.set(numberOf(v), distinct ? ++last : numberOf(v))
    }
    for (const v of alternate) {
      const attempt = numbering.get(numberOf(v))
      if (byNumber.has(attempt)) continue
      const origin = v.origin && { ...v.origin, attempt: numbering.get(v.origin.attempt) }
      primary.archive.push({ ...v, attempt, origin })
    }
    if (
      other.best &&
      (!primary.best ||
        other.best.score > primary.best.score ||
        (other.best.score === primary.best.score && other.best.spent < primary.best.spent))
    ) {
      primary.best = other.best
    }
    const a = primary.efficiency,
      b = other.efficiency
    if (b && (!a || b.spent < a.spent || (b.spent === a.spent && b.used < a.used))) primary.efficiency = b
    primary.last ||= other.last
    primary.explained ||= other.explained
    return primary
  }

  function open(onChange = () => {}) {
    const save = {
      active: 0,
      sound: false,
      ids: false,
      rounds: {},
      archive: {},
      best: {},
      efficiency: {},
      explained: {},
      last: {},
    }
    const state = Object.fromEntries(
      missions.map((id) => [
        id,
        {
          raw: null,
          revision: 0,
          status: 'saved',
          timer: null,
          issue: null,
        },
      ]),
    )
    let ready = false,
      previousPrefs = {}
    const status = (id) => state[id].status
    const issue = (id) => state[id].issue
    const prefs = () => ({ active: save.active, sound: save.sound, ids: save.ids })
    const body = (id) => ({
      round: save.rounds[id] || null,
      archive: save.archive[id] || [],
      best: save.best[id],
      efficiency: save.efficiency[id],
      explained: save.explained[id],
      last: save.last[id],
    })
    const serialize = (id, revision) =>
      JSON.stringify({ schema, dataVersion, mission: id, revision, ...body(id) })
    function update(id, value, problem = null) {
      const s = state[id],
        notify = s.status !== value || s.issue !== problem
      s.status = value
      s.issue = problem
      if (ready && notify) onChange(id, value)
    }
    function apply(id, record, raw) {
      save.rounds[id] = record.round || undefined
      save.archive[id] = record.archive || []
      for (const field of ['best', 'efficiency', 'explained', 'last']) save[field][id] = record[field]
      Object.assign(state[id], { raw, revision: record.revision || 0 })
    }
    function recovery(id, raw, error, record) {
      const kind = error.message === 'incompatible' ? 'incompatible' : 'recovery'
      const message =
        kind === 'incompatible'
          ? 'This save belongs to a different version. It is read-only. Export it before starting over.'
          : 'We could not verify this mission. Export its original save or reset just this mission.'
      update(id, kind, { kind, raw, message, other: object(record?.round) ? record.round : null })
    }
    function preferences() {
      try {
        const values = prefs(),
          target = window.localStorage
        const changed = Object.keys(values).filter((k) => previousPrefs[k] !== values[k])
        if (!changed.length) return true
        let next
        try {
          next = JSON.parse(target.getItem(prefsKey))
        } catch {}
        if (!object(next)) next = {}
        for (const k of changed) next[k] = values[k]
        target.setItem(prefsKey, JSON.stringify(next))
        previousPrefs = values
        return true
      } catch {
        return false
      }
    }
    function remember(id) {
      // The other tab owns the newer localStorage value. Keep this tab's fork
      // across refresh without writing over either version of the mission.
      try {
        window.sessionStorage.setItem(key(id) + '.fork', serialize(id, state[id].revision || 1))
      } catch {}
    }
    function conflict(id, raw) {
      let other, record
      try {
        record = JSON.parse(raw)
        other = raw === null ? null : decode(id, record).round
      } catch (error) {
        state[id].raw = raw
        recovery(id, raw, error, record)
        return false
      }
      remember(id)
      update(id, 'conflict', {
        kind: 'conflict',
        raw,
        other,
        message:
          'Another tab changed this mission. Choose which draft to open. Both paths will stay in Attempts.',
      })
      return false
    }
    function flush(id) {
      const s = state[id]
      clearTimeout(s.timer)
      s.timer = null
      if (s.issue) {
        if (s.issue.kind === 'conflict') remember(id)
        return false
      }
      try {
        const target = window.localStorage,
          current = target.getItem(key(id))
        if (current !== s.raw) return conflict(id, current)
        if (current !== serialize(id, s.revision)) {
          const next = serialize(id, s.revision + 1)
          // Reject invalid state before replacing a good record.
          decode(id, JSON.parse(next))
          target.setItem(key(id), next)
          const verified = target.getItem(key(id))
          if (verified !== next) return conflict(id, verified)
          s.raw = next
          s.revision++
        }
        if (!preferences()) throw Error('Preferences unavailable')
        try {
          window.sessionStorage.removeItem(key(id) + '.fork')
        } catch {}
        update(id, 'saved')
        return true
      } catch {
        remember(id)
        update(id, 'unavailable')
        return false
      }
    }
    function queue(id) {
      const s = state[id]
      clearTimeout(s.timer)
      if (!s.issue && s.status !== 'unavailable') update(id, 'saving')
      s.timer = setTimeout(() => flush(id), 300)
    }
    function resolve(id, choice) {
      const s = state[id],
        problem = s.issue
      if (
        !problem ||
        !['mine', 'theirs', 'reset'].includes(choice) ||
        (problem.kind !== 'conflict' && choice !== 'reset')
      )
        return false
      clearTimeout(s.timer)
      s.timer = null
      try {
        const target = window.localStorage,
          raw = target.getItem(key(id))
        if (raw !== (problem.kind === 'conflict' ? problem.raw : s.raw)) return conflict(id, raw)
        let remote
        try {
          remote = JSON.parse(raw)
        } catch {}
        if (choice === 'reset') {
          if (raw !== null) target.setItem(key(id) + '.backup', raw)
          apply(id, {}, raw)
        } else {
          const mine = body(id)
          const theirs = remote ? decode(id, remote) : {}
          const combined = choice === 'theirs' ? merge(theirs, mine) : merge(mine, theirs)
          apply(id, { ...combined, revision: Math.max(s.revision, remote?.revision || 0) }, raw)
        }
        s.issue = null
        flush(id)
        return true
      } catch {
        update(id, 'unavailable', problem)
        return false
      }
    }
    // The active draft and every archived attempt are one atomic mission
    // record. Opening a previous attempt swaps it back into the editor.
    function activate(id, next) {
      const current = save.rounds[id]
      if (!current || !next || issue(id) || current === next) return false
      const history = save.archive[id] || []
      const opening = history.includes(next)
      if (!opening) {
        next.attempt = Math.max(numberOf(current), ...history.map(numberOf)) + 1
      }
      archive(id)
      save.archive[id] = [current, ...history.filter((item) => item !== next)]
      save.rounds[id] = next
      flush(id)
      return true
    }

    function archive(id) {
      const r = save.rounds[id]
      // Reopening an older result for review should not make it the latest test.
      if (!r?.final || r.testArchived) return
      const run = r.runs.find((v) => v.num === r.final.num)
      if (run) {
        save.last[id] = copy({ run, final: r.final })
        r.testArchived = true
      }
    }

    let storedPrefs
    try {
      storedPrefs = JSON.parse(window.localStorage.getItem(prefsKey))
    } catch {}
    const input = object(storedPrefs) ? storedPrefs : {}
    if (integer(input.active, missions.length - 1)) save.active = input.active
    save.sound = input.sound === true
    save.ids = input.ids === true
    if (object(storedPrefs)) previousPrefs = prefs()
    for (const id of missions) {
      const s = state[id]
      try {
        s.raw = window.localStorage.getItem(key(id))
      } catch {
        update(id, 'unavailable')
        try {
          const tab = window.sessionStorage.getItem(key(id) + '.fork')
          if (tab) apply(id, decode(id, JSON.parse(tab)), null)
        } catch {}
        continue
      }
      let record
      try {
        if (s.raw !== null) {
          record = JSON.parse(s.raw)
          apply(id, decode(id, record), s.raw)
        }
      } catch (error) {
        recovery(id, s.raw, error, record)
      }
      if (s.issue) continue
      try {
        const fork = window.sessionStorage.getItem(key(id) + '.fork')
        if (fork && fork !== s.raw) {
          const draft = decode(id, JSON.parse(fork))
          apply(id, draft, s.raw)
          if (s.raw === null) update(id, 'unavailable')
          else conflict(id, s.raw)
        }
      } catch {}
    }
    ready = true
    function changed(event) {
      for (const id of missions) {
        if (event.key !== key(id) && event.key !== null) continue
        const s = state[id]
        let raw
        try {
          raw = window.localStorage.getItem(key(id))
        } catch {
          update(id, 'unavailable', s.issue)
          continue
        }
        if (raw === s.raw || raw === s.issue?.raw) continue
        if (missions[save.active] === id || s.issue || s.timer || s.status === 'unavailable') {
          conflict(id, raw)
        } else {
          // Only a background, clean mission may adopt another tab's state.
          let record
          try {
            record = JSON.parse(raw)
            apply(id, raw === null ? {} : decode(id, record), raw)
            update(id, 'saved')
          } catch (error) {
            s.raw = raw
            recovery(id, raw, error, record)
          }
        }
      }
    }
    function pagehide() {
      if (window.LRCleared) return // New player. Nothing may be written back.
      for (const id of missions) {
        if (state[id].timer || (missions[save.active] === id && save.rounds[id])) flush(id)
      }
    }
    window.addEventListener?.('storage', changed)
    window.addEventListener?.('pagehide', pagehide)
    return { save, flush, queue, preferences, status, issue, resolve, activate }
  }

  window.LRStorage = Object.freeze({ open, rowIds, retain, numberOf, schema, dataVersion, key })
})()
