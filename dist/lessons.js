'use strict'
// A brief is evidence, not a solution. All methods are available in every mission.
const blankSource = '# Choose a model or write your own Python.\n# Fit model on X_train and y_train.\n'
window.Lessons = {
  mars: {
    title: 'Mars Ice Survey',
    concept: 'The last drill bit',
    place: 'Ares basin · Sol 46',
    by: 'Mara Chen',
    role: 'Drill chief',
    objective: 'Find buried ice before the rover runs dry.',
    call: 'We’ve got one drill bit left. Yesterday we hit bare rock ten metres from an ice core. I need a better map before we drill again.',
    notes: [
      ['Night watch', 'Two craters looked identical at noon. Only the one that cooled faster gave us water.'],
      [
        'Storm log',
        'The first ice core came out during a dust storm. We found ice there again after it cleared.',
      ],
      ['Ridge team', 'We struck ice higher up, too, but only on the coldest nights.'],
    ],
    question: 'Which reading could offset a climb up the ridge?',
    hints: [
      'Look for an observation that changed while the drill results stayed the same.',
      'Compare the two craters first. Then ask what it took for ice to survive higher up.',
      'Two measurements can compensate for one another. What would their dividing line look like?',
    ],
    stakes: ['A false ice reading costs a drill bit.', 'A missed ice pocket leaves the crew short of water.'],
    challenge: 'Can you find more ice without sending the drill into more rock?',
    ending: 'The crew has a drilling map for the next traverse.',
  },
  ocean: {
    title: 'Coral Reef Watch',
    concept: 'Passage at low tide',
    place: 'Kestrel Strait · Tide 07',
    by: 'Inez Park',
    role: 'Dive lead',
    objective: 'Chart the living reef before the supply ship arrives.',
    call: 'The supply ship has to cross the shelf at dawn. The captain thinks every patch of pale water is sand. We pulled coral from one this morning.',
    notes: [
      ['Harbour log', 'Ferries kick up waves on the exposed side of the shelf, even over bare sand.'],
      ['North shelf', 'Sunlight reaches the bottom here. Coral stops where the water goes still.'],
      ['Deep channel', 'Plankton streams past, but the divers found only sand in the dark.'],
    ],
    question: 'What can a sunlit shelf and a fast channel each be missing?',
    hints: [
      'Which surface disturbance comes and goes faster than a reef could grow?',
      'Compare the sunlit shelf with the channel. What does each site lack?',
      'A good value on one instrument may be useless beyond a limit on another. Look for a corner in the data.',
    ],
    stakes: [
      'A false reef warning closes a safe passage.',
      'Missing a reef puts the hull and the coral at risk.',
    ],
    challenge: 'How many more reefs can you protect without blocking safe water?',
    ending: 'The captain can route the supply ship around living coral.',
  },
  forest: {
    title: 'Forest Habitat',
    concept: 'Two kinds of shelter',
    place: 'Alder valley · Survey 19',
    by: 'Sam Okoro',
    role: 'Ranger',
    objective: 'Protect nesting sites before the trail crew moves in.',
    call: 'The new trail cuts through two valleys. We found nests on an exposed bank and under thick branches. The old habitat map rules out one of them.',
    notes: [
      ['Riverbank', 'The nests in full sun sit on damp ground. Dry clearings bake by noon.'],
      [
        'Upper grove',
        'Under dense leaves the ground tells a different story. Nest material rots in wet shade.',
      ],
      ['Camera traps', 'On windy days we record twice as much movement. Most of it is branches.'],
    ],
    question: 'When does the same condition go from helpful to harmful?',
    hints: [
      'Find the two observations that seem to contradict each other.',
      'Compare wet and dry plots separately in sunlight and shade.',
      'Imagine a square of four combinations. Can a single straight cut isolate opposite corners?',
    ],
    stakes: ['A false sighting diverts the trail crew.', 'An overlooked nesting site could be cleared.'],
    challenge: 'Can you recover both groups of nests without marking the whole forest?',
    ending: 'The rangers can flag nesting sites before the trail crew arrives.',
  },
  factory: {
    title: 'Factory Faults',
    concept: 'The midnight return',
    place: 'Line 04 · Night shift',
    by: 'Jo Silva',
    role: 'Shift supervisor',
    objective: 'Catch cracked parts before the morning shipment.',
    call: 'Three crates came back with hairline cracks. The night crew slowed the rollers, but the rejects kept coming. We have one shift to find the pattern.',
    notes: [
      [
        'Roller log',
        'The load dropped just before the first return. It did the same on Tuesday’s perfect run.',
      ],
      ['Bench test', 'A loose mount ruined a batch even when the furnace held steady.'],
      [
        'Cold start',
        'The first batch cracked while the kiln warmed up. The last batch cracked after it overheated.',
      ],
    ],
    question: 'Is the safest setting always the lowest reading?',
    hints: [
      'Separate the first and last batches from the bench test.',
      'What was normal during the loose-mount failure? What changed at the start and end of the shift?',
      'Sketch a safe interval on one axis. Where would a second, independent fault cut it short?',
    ],
    stakes: ['False alarms send good parts to scrap.', 'A missed crack can spoil a shipment.'],
    challenge: 'Can you catch more faults without scrapping more clean parts?',
    ending: 'The night crew has a new inspection rule for the loading dock.',
  },
  lunar: {
    title: 'Lunar Signals',
    concept: 'A voice in the static',
    place: 'Far side · Orbit 108',
    by: 'Leila Noor',
    role: 'Relay operator',
    objective: 'Separate a faint beacon from the lunar background.',
    call: 'Our missing lander transmits for six seconds at a time. The loudest return sent the rover to an empty ridge. We have one orbit to narrow the search.',
    notes: [
      ['Relay log', 'A weaker burst over a hollow stood out more than the ridge transmission.'],
      ['Sunrise', 'The first burst came at sunrise. The next one came from deep shadow.'],
      ['Rock survey', 'The receiver usually reads higher over dense rock, even during radio silence.'],
    ],
    question: 'How loud is unusual for this particular patch of ground?',
    hints: [
      'A model that always predicts quiet can sound convincing. Check both class counts.',
      'Think about the background level you would expect before a burst arrived.',
      'Look at pairs of readings. Could subtracting a local baseline separate rare bursts from routine noise?',
    ],
    stakes: [
      'A false signal sends the rover off course.',
      'Missing a burst loses a chance to locate the lander.',
    ],
    challenge: 'Can you recover one more rare burst without flooding the crew with false alarms?',
    ending: 'The relay team can focus its next sweep on the most unusual bursts.',
  },
}
for (const lesson of Object.values(window.Lessons)) lesson.starter = blankSource

window.FieldModels = [
  [
    'Logistic regression',
    'linear_model',
    'LogisticRegression',
    '',
    'Combines the readings into one score. With two readings, a straight line separates the predicted classes.',
  ],
  [
    'Gaussian Bayes',
    'naive_bayes',
    'GaussianNB',
    '',
    'Learns a typical range for each class. Treats features as independent within a class.',
  ],
  [
    'Nearest neighbors',
    'neighbors',
    'KNeighborsClassifier',
    'n_neighbors=min(3, len(y_train))',
    'Lets up to three similar examples vote. Sparse regions and irrelevant measurements can mislead it.',
  ],
  [
    'Decision tree',
    'tree',
    'DecisionTreeClassifier',
    'random_state=42',
    'Asks a series of yes-or-no questions. Can follow sharp cutoffs or memorize stray examples.',
  ],
  [
    'Support vector machine',
    'svm',
    'SVC',
    '',
    'Fits a curved boundary around groups of examples. Scattered data can leave gaps.',
  ],
].map(([name, module, type, args, description]) => ({
  name,
  type,
  description,
  code: `from sklearn.${module} import ${type}\n\nmodel = ${type}(${args})\nmodel.fit(X_train, y_train)`,
}))
function modelLabel(code) {
  if (code == null) return 'CSV'
  if (code === blankSource || !code.trim()) return 'No model'
  return window.FieldModels.find((m) => m.code === code)?.name || 'Custom Python'
}

// Optional transfer questions follow a successful test. No score or budget depends on them.
window.FieldQuestions = {
  mars: {
    prompt: 'Two sites have the same thermal reading. Which would you drill first in this survey?',
    choices: ['The higher site', 'The lower site', 'The dustier site'],
    answer: 1,
    explain:
      'Cold and low ground both helped in this simulation. A high ridge needed an unusually cold reading to compensate. That tradeoff can form a sloping boundary.',
  },
  ocean: {
    prompt:
      'The current picks up in a channel too deep for light to reach the bottom. What would you expect?',
    choices: ['It stays sandy', 'A reef starts growing', 'Wave height decides'],
    answer: 0,
    explain:
      'The simulated coral needed light and flowing water together. Extra current cannot make up for darkness. Two limits can form a corner in the data.',
  },
  forest: {
    prompt: 'A dry, shaded plot becomes waterlogged. What happens to its suitability for nesting?',
    choices: ['It improves', 'It stays the same', 'It drops'],
    answer: 2,
    explain:
      'Rain helps open ground but hurts shaded ground here. This interaction puts habitats in opposite corners of the plot. A single straight line cannot separate them.',
  },
  factory: {
    prompt:
      'A technician fixes the loose mount, but the furnace runs far below its usual range. What should the crew do?',
    choices: ['Release the batch', 'Inspect for cracks', 'Ignore the first strips'],
    answer: 1,
    explain:
      'Stable machinery removes one source of cracks. The simulation also has a safe temperature interval. Falling below it can spoil parts just as overheating can.',
  },
  lunar: {
    prompt:
      'Two bursts are equally strong. One is over a dense ridge and one is over a hollow. Which looks less like background noise?',
    choices: ['The hollow', 'The ridge', 'They are equally unusual'],
    answer: 0,
    explain:
      'Dense rock raised the expected radio background in this scenario. The same reading stood out more over a hollow. A single cutoff on signal strength loses that context.',
  },
}
