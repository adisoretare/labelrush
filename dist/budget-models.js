// The five rules as the expeditions and the Workbench train them. Readings run
// from 0 to 1, and scikit-learn's default penalty holds a straight line back so
// hard on that scale that it calls nearly everything one group. Two settings are
// changed for that reason. balance/choose_settings.py shows how they were picked,
// on surveys that no level uses. The Data lab and Field campaign keep their own.
window.BudgetModels = window.FieldModels.map((m, i) => ({
  ...m,
  code: m.code.replace('LogisticRegression()', 'LogisticRegression(C=100.0, max_iter=1000)').replace('SVC()', 'SVC(C=10.0)'),
}))
// One way in to the shared Python worker for every plan. `inputs` holds only what
// the player paid for. The worker is shared with the older activities, whose jobs
// carry a purchase record. A plan has none, so it sends an empty one.
window.fitPlan = (model, inputs, world) => new Promise((resolve, reject) =>
  startJob(BudgetModels[model].code, { pack: 0, mask: 0, channels: 0 }, { demoInputs: inputs, labWorld: world === 'hive' ? 'mars' : world, resolve, reject }))
