'use strict'
function hints() {
  const n = Math.min(lesson.hints.length, Math.max(1, r.hint || 0))
  if (r.hint !== n) {
    r.hint = n
    persist()
  }
  show(
    'Field clues',
    `<p>${lesson.question}</p><ol class="clueList">${lesson.hints
      .slice(0, n)
      .map((t) => `<li>${t}</li>`)
      .join('')}</ol>` +
      acts(
        button('report', 'Field report'),
        n < lesson.hints.length
          ? button('nextHint', 'Reveal clue ' + (n + 1) + ' of ' + lesson.hints.length)
          : '',
        closeBtn('Back'),
      ),
  )
}
function methodGraphic(n) {
  const traces = [
    'M5 45 63 6',
    'M4 23a21 12 -23 1 0 41 -10a21 12 -23 1 0 -41 10M26 36a20 11 -23 1 0 38 -9a20 11 -23 1 0 -38 9',
    'M32 22m-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0M31 21l8 -7m-8 7 -8 -2m8 2 2 12',
    'M4 29H64M42 29V4',
    'M1 28C9 10 24 48 43 23S60 16 68 20',
  ]
  const dots = [
    [
      [10, 16],
      [19, 27],
      [24, 12],
      [39, 14],
      [56, 36],
      [44, 41],
      [33, 33],
      [51, 26],
    ],
    [
      [10, 16],
      [19, 23],
      [24, 12],
      [35, 14],
      [56, 36],
      [44, 37],
      [33, 33],
      [51, 26],
    ],
    [
      [10, 33],
      [23, 19],
      [24, 9],
      [39, 14],
      [56, 36],
      [33, 33],
      [14, 42],
      [55, 17],
    ],
    [
      [10, 16],
      [19, 8],
      [24, 22],
      [36, 14],
      [55, 10],
      [44, 41],
      [35, 33],
      [17, 39],
    ],
    [
      [10, 16],
      [19, 22],
      [29, 14],
      [40, 12],
      [56, 36],
      [44, 41],
      [33, 36],
      [51, 26],
    ],
  ]
  if (n > 4) return '<div class="diagram">' + icon('code') + '</div>'
  return `<div class="diagram"><svg viewBox="0 0 68 50" fill="none" aria-hidden="true">
 <path d="${traces[n]}" stroke="#f8e6d3" stroke-opacity=".8" stroke-dasharray="3 2" stroke-width="1.2" />
 ${dots[n].map(([x, y], i) => `<rect x="${x - 2.6}" y="${y - 2.6}" width="5.2" height="5.2" rx="${i < 4 ? 0.25 : 2.6}" fill="${i < 4 ? '#ff965b' : '#8ce2b0'}"/>`).join('')}
 ${n === 2 ? '<path d="M28 18l6 6m-6 0 6-6" stroke="white" stroke-width="1.5"/>' : ''}</svg><small>Example</small></div>`
}
function runLesson(v, test) {
  const stat = LRModel.evaluate(test ? d.test : d.validation, test ? v.test : v.val)
  const missed = stat.totals[1] - stat.correct[1],
    alarms = stat.totals[0] - stat.correct[0]
  const issue = missed * stat.totals[0] >= alarms * stat.totals[1] ? 1 : 0
  const next =
    stat.score >= d.target
      ? lesson.challenge
      : v.pack === 200
        ? 'The large pack used nine credits. Try fewer rows and spend the difference on a measurement from the report.'
        : !v.channels
          ? 'Your model saw coordinates alone. Which clue in the report could explain different outcomes at nearby sites?'
          : rowCount(v) < 8
            ? 'Look at the number of training examples. Does each class cover more than one situation?'
            : v.features.length === 3
              ? 'What other measurement would help you interpret ' +
                Catalog.sensors(d.id, v)[0].name.toLowerCase() +
                '? Revisit the crew’s observations.'
              : v.score >= d.target
                ? 'This passed validation but fell short on new cases. Branch from this run and compare a second model on exactly the same data.'
                : lesson.question + ' Try another model on the same data to test that idea.'
  return `<div class="debrief"><b>${missed} missed · ${alarms} false alarms</b>
 <p>${missed || alarms ? lesson.stakes[issue] + ' ' : ''}${next}</p></div>`
}
