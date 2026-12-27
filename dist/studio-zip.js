/* LabelRush Survey · export one dataset and read predictions for both evaluation splits. */
(() => {
  'use strict';

  const encoder = new TextEncoder();
  const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
    for (let bit = 0; bit < 8; bit++) {
      value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
    }
    return value;
  });

  function checksum(bytes) {
    let crc = -1;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    return (crc ^ -1) >>> 0;
  }

  // ZIP32, method 0 (stored). UTF-8 filenames and a fixed DOS date for reproducibility.
  function archive(files) {
    const body = [], directory = [];
    let offset = 0, directorySize = 0;
    for (const [filename, source] of Object.entries(files)) {
      const file = encoder.encode(filename), bytes = encoder.encode(source);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true);
      local.setUint16(12, ((2026 - 1980) << 9) | 33, true);
      local.setUint32(14, checksum(bytes), true);
      local.setUint32(18, bytes.length, true);
      local.setUint32(22, bytes.length, true);
      local.setUint16(26, file.length, true);
      const entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014b50, true);
      entry.setUint16(4, 20, true);
      new Uint8Array(entry.buffer, 6, 26).set(new Uint8Array(local.buffer, 4, 26));
      entry.setUint32(42, offset, true);
      directory.push(entry.buffer, file);
      directorySize += entry.byteLength + file.length;
      body.push(local.buffer, file, bytes);
      offset += local.byteLength + file.length + bytes.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, directory.length / 2, true);
    end.setUint16(10, directory.length / 2, true);
    end.setUint32(12, directorySize, true);
    end.setUint32(16, offset, true);
    return new Blob([...body, ...directory, end.buffer], { type: 'application/zip' });
  }

  // Whitelist the exported columns. Never serialize the raw game state or evaluation labels.
  function checkFeatures(features) {
    if (!Array.isArray(features) || features.length > 5 || features[0] !== 'x' ||
        features[1] !== 'y' || new Set(features).size !== features.length) {
      throw new Error('Use x and y followed by up to three distinct sensors.');
    }
    for (const name of features) {
      if (typeof name !== 'string' || !/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/.test(name) ||
          ['id', 'label', 'constructor', 'prototype'].includes(name)) {
        throw new Error('Invalid sensor name. Use lowercase letters, digits and underscores.');
      }
    }
  }

  function csv(rows, features, withLabels) {
    const columns = ['id', ...features];
    if (withLabels) columns.push('label');
    const lines = [columns.join(',')];
    for (const row of rows) {
      const { id } = row;
      if (!/^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,127}$/.test(String(id)) || id == null) {
        throw new Error('This round contains an invalid row ID.');
      }
      const fields = [id];
      for (const name of features) {
        if (!Object.hasOwn(row, name) || !Number.isFinite(row[name])) {
          throw new Error('Missing or invalid ' + name + ' value for ' + id + '.');
        }
        fields.push(row[name]);
      }
      if (withLabels) {
        if (row.label !== 0 && row.label !== 1) throw new Error('Invalid training label.');
        fields.push(row.label);
      }
      lines.push(fields.join(','));
    }
    return lines.join('\r\n') + '\r\n';
  }


  // Student variables must never replace our row IDs, modules or CSV writer.
  // Import helpers inside each stage so the notebook can also be rerun after
  // assignments such as csv = "trial" or np = None in the model cell.
  const loadData = () => `def _lr_load():
    import csv
    import json
    from pathlib import Path
    import numpy as np

    def read_rows(name):
        with Path(name).open(encoding="utf-8-sig", newline="") as handle:
            return list(csv.DictReader(handle))

    info = json.loads(Path("manifest.json").read_text(encoding="utf-8"))
    if info.get("datasetVersion") != "${window.Catalog.dataVersion}" or info.get("edition") not in ("Survey", "Fieldwork"):
        raise ValueError("Use manifest.json from your Survey ZIP.")
    names = list(info["features"])
    train = read_rows("train.csv")
    val = read_rows("validation.csv")
    test = read_rows("test.csv")
    ids = tuple(r["id"] for r in val + test)
    if len(val) != 100 or len(test) != 300 or len(set(ids)) != 400 or not all(ids):
        raise ValueError("Expected 100 validation and 300 test locations with unique IDs.")
    prefix = "-".join((info["datasetVersion"], info["id"], info["purchaseKey"]))
    expected = tuple(f"{prefix}-{tag}{i+1:03}" for tag, n in (("V", 100), ("T", 300)) for i in range(n))
    if ids != expected or [r["id"] for r in train] != ["S1", "S2", *info["purchases"]["ids"]]:
        raise ValueError("Use the original CSVs from the same Survey ZIP in their original order.")

    def matrix(rows):
        return np.array([[float(r[key]) for key in names] for r in rows], dtype=np.float64)

    labels = np.array([int(r["label"]) for r in train], dtype=np.int64)
    print(info["name"], "·", len(train), "training examples")
    for label, name in enumerate(info["classes"]):
        print(label, name, int((labels == label).sum()))
    print("Features", names)
    data = dict(np=np, feature_names=names, X_train=matrix(train), y_train=labels,
                X_val=matrix(val), X_test=matrix(test))
    print("Shapes", data["X_train"].shape, data["X_val"].shape, data["X_test"].shape)
    return data, ids


_lr_inputs, _lr_ids = _lr_load()`;

  const predict = `def _lr_predict(env):
    import numpy as np

    def binary(values, count, name):
        labels = np.asarray(values)
        if labels.shape != (count,):
            raise ValueError(f"{name} needs shape ({count},), received {labels.shape}.")
        if labels.dtype.kind not in "biuf" or not np.isin(labels, [0, 1]).all():
            raise ValueError(f"{name} must contain only numeric labels 0 or 1.")
        return labels.astype(np.int64)

    custom = "val_pred" in env or "test_pred" in env
    if custom and ("val_pred" not in env or "test_pred" not in env):
        raise ValueError("Define both val_pred and test_pred, or omit both to use model.predict().")
    model = env.get("model")
    if not custom and not callable(getattr(model, "predict", None)):
        raise ValueError("Fit a classifier named model, or define both val_pred and test_pred.")
    v = binary(env["val_pred"] if custom else model.predict(env["X_val"]), 100, "val_pred")
    t = binary(env["test_pred"] if custom else model.predict(env["X_test"]), 300, "test_pred")
    print("Predictions", len(v), "validation and", len(t), "test")
    return np.concatenate([v, t])`;

  const save = `def _lr_save(ids, predictions):
    import csv
    from pathlib import Path

    with Path("submission.csv").open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(["id", "label"])
        writer.writerows(zip(ids, predictions, strict=True))
    print("Saved submission.csv", len(ids), "rows")


_lr_save(_lr_ids, _lr_predictions)`;

  const fileRunner = `# Read solution.py before running. It contains the code from your editor.
from pathlib import Path

source = Path("solution.py").read_text(encoding="utf-8-sig")
_lr_env = {"__name__": "__main__"}
for key, value in _lr_inputs.items():
    _lr_env[key] = value if key == "np" else value.copy()
exec(compile(source, "solution.py", "exec"), _lr_env)`;

  function notebook(code) {
    const cells = [];
    function step(id, title, explanation, source) {
      cells.push({ id: id + '-guide', cell_type: 'markdown', metadata: {},
        source: '## ' + title + '\n\n' + explanation });
      cells.push({ id, cell_type: 'code', metadata: {}, execution_count: null,
        outputs: [], source });
    }
    step('load', '1. Inspect your dataset',
      'Read the code in this notebook before running it. The model cell contains the Python saved in your editor. Extract the ZIP and open the notebook in that folder. In Colab, upload train.csv, validation.csv, test.csv and manifest.json. Run all cells in order for every experiment.',
      loadData() + '\n\n# Always reload the reserved inputs and discard old results.\n' +
      'for _key in ("model", "val_pred", "test_pred", "_lr_predictions"):\n    globals().pop(_key, None)\n' +
      'globals().update(_lr_inputs)\n');
    step('train', '2. Build your classifier',
      'Check **feature_names** for x, y and your purchased sensors in column order. Edit the code below. Fit a classifier named **model** on X_train and y_train, or produce both **val_pred** and **test_pred** yourself. What do you expect your change to improve?',
      code);
    step('predict', '3. Check both prediction arrays',
      'Keep the original row order. Each prediction must be a single numeric 0 or 1. The input coordinates are measured from the top left of the map.',
      predict + '\n\n_lr_predictions = _lr_predict(globals())\n');
    step('save', '4. Score your experiment',
      'Import submission.csv into an open Survey attempt with the same mission and purchases. Compare the validation result with your previous attempt. Which class improved, and which examples would you buy next?',
      save + '\n');
    return JSON.stringify({
      nbformat: 4, nbformat_minor: 5,
      metadata: {
        kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
        language_info: { name: 'python' }
      }, cells
    }, null, 2) + '\n';
  }

  const readme = `# LabelRush Survey · Python experiment

This ZIP contains one dataset and the Python from the selected draft or saved
run. A saved run also includes its original predictions in submission.csv.
Keep a copy of that file before rerunning. The manifest identifies the source,
data version, cost of the exported inputs and total spending at export.
If you exported a draft before choosing a model, write a classifier in
solution.py or the notebook model cell before running it.

Review solution.py and the notebook first. Python code runs with the
permissions of your local environment. Use only code you trust.

## Run locally

Extract the archive into a new folder. In a Python 3.12 virtual environment,
open a terminal in the extracted folder and run

    python -m pip install -r requirements.txt
    python train.py

The launcher loads the arrays below, then runs solution.py and writes
submission.csv. To change the classifier, edit solution.py and run train.py
again. Install any extra libraries your code imports, such as pandas.

## Run in Jupyter or Colab

Open starter.ipynb and review the cells. In Colab, upload train.csv,
validation.csv, test.csv and manifest.json to the Files panel. Edit the
model cell, then run all cells from the top for each new experiment.
Download submission.csv from Colab. The notebook and solution.py start
with the same code. Later edits to one do not update the other.

## Dataset

| File | Contents |
| --- | --- |
| seeds.csv | Two free labeled examples |
| purchased.csv | Manual purchases and any batch labels, possibly just the header |
| train.csv | Seeds and purchases combined |
| validation.csv | Validation IDs, coordinates and purchased sensors |
| test.csv | Final test IDs, coordinates and purchased sensors |
| manifest.json | Mission, classes, features, packSize, credit balance and row counts |

The first two columns of each input matrix are x from left to right and y
from top to bottom. Both coordinates are normalized to the range 0 to 1. The first class in the manifest is 0
and the second is 1. Use IDs only to match rows. Any purchased sensor
columns follow x and y in the same order across every split. The packSize
field counts only batch labels. The purchase total includes manual labels too.

## Write your model

Your code receives NumPy as np, feature_names, X_train with shape (n, d),
y_train with shape (n,), X_val and X_test. The list feature_names gives the
names of all d columns in the three input matrices. To select a feature by
name, use X_train[:, feature_names.index("x")]. Keep your feature selection
consistent when predicting on the validation and test sets.
Import the estimator you want, assign it to model, then call
model.fit(X_train, y_train). Use the field brief to decide how you expect
the measurements to interact. Change one thing at a time to test that idea.

The runner calls model.predict on X_val and X_test. To make predictions
yourself, set both val_pred and test_pred instead. Use one flat array per
split with a single 0 or 1 per location. Keep the original row order.

## Compare attempts

Upload submission.csv into an open Survey attempt on the same mission
with the same rows and sensors. The same v2 purchases also work with Fieldwork.
The output has two columns, id,label, and contains predictions for every
validation ID followed by every test ID. Keep any leading zeros in the IDs.
Running again replaces the file. Check for a successful save before uploading.

Use validation to compare ideas. The final test measures the chosen model on
separate examples. Balanced accuracy gives the same weight to each class.
If you buy more labels or sensors, download a fresh ZIP for the updated dataset.
The requirements match the browser runtime. Other versions and unseeded
algorithms can produce different predictions. Colab may use newer packages.
`;

  function assertUnique(rows) {
    const ids = new Set(rows.map(r => String(r.id)));
    if (ids.size !== rows.length) throw new Error('Each evaluation point needs a unique ID.');
  }

  const externalReadme = `# LabelRush Survey · External predictions

This run came from an imported CSV. The external model and its source are
unknown. No Python from the editor has been attached to this run.

Import submission.csv in an open Survey attempt on the same mission
with the same purchases to recover the predictions. IDs match validation.csv
and test.csv. Labels are available
only in seeds.csv, purchased.csv and their union train.csv. The predictions
are the original guesses for each location, in canonical split order.

The manifest identifies the purchase, mission, data version, training features
and costs. Its runtime versions describe the game. The external model's
runtime is unknown.
`;

  // Mirror the browser packages in runtime/pyodide-lock.json.
  const runtime = Object.freeze({ python: '3.12.7', pyodide: '0.27.7',
    numpy: '2.0.2', scipy: '1.14.1', 'scikit-learn': '1.6.1' });
  const requirements = ['numpy', 'scipy', 'scikit-learn']
    .map(name => name + '==' + runtime[name] + '\n').join('');
  const MAX_BYTES = 4000000;

  function filename(p, {dataVersion = p.dataVersion, purchaseKey = p.purchaseKey, run, attempt} = {}) {
    const tag = run ? 'run-' + String(run.id).padStart(2, '0') : 'draft';
    return ['LabelRush-Survey', p.id, dataVersion, attempt && 'attempt-' + attempt, tag, purchaseKey]
      .filter(Boolean).map(s => String(s).replace(/[^a-zA-Z0-9_-]+/g, '-')).join('-') + '.zip';
  }

  function submission(p, run) {
    const lines = ['id,label'];
    for (const [rows, values] of [[p.validation, run.val], [p.test, run.test]]) {
      if (!Array.isArray(values) || values.length !== rows.length) {
        throw new Error('This run has incomplete predictions.');
      }
      rows.forEach(({id}, i) => {
        if (values[i] !== 0 && values[i] !== 1) throw new Error('A saved prediction is invalid.');
        lines.push(id + ',' + values[i]);
      });
    }
    return lines.join('\r\n') + '\r\n';
  }

  function make(p, {dataVersion = p.dataVersion, purchaseKey = p.purchaseKey, roundSpend, run, attempt} = {}) {
    const catalog = window.Catalog;
    if (dataVersion !== catalog.dataVersion || dataVersion !== p.dataVersion ||
        !purchaseKey || purchaseKey !== p.purchaseKey) {
      throw new Error('Use the Survey dataset and purchases for this export.');
    }
    const external = run?.source === 'csv';
    const code = run ? run.code : p.code;
    if (run && (!Number.isInteger(run.id) || run.id < 1 ||
        run.mission !== p.id || run.dataVersion !== dataVersion || catalog.key(run) !== purchaseKey)) {
      throw new Error('Use a saved run from this mission and dataset version.');
    }
    if (!external && typeof code !== 'string') throw new Error('Expected the Python for this snapshot.');
    const snapshotCost = p.budget - p.remaining;
    const roundSpendAtExport = roundSpend ?? snapshotCost;
    if (!Number.isInteger(roundSpendAtExport) || roundSpendAtExport < snapshotCost || roundSpendAtExport > p.budget) {
      throw new Error('Round spending must cover the exported purchases and fit the budget.');
    }
    const { features = ['x', 'y'], packSize = 0 } = p;
    checkFeatures(features);
    const [mask, pack, channels] = purchaseKey.split('-').map(Number);
    const snapshot = {mask, pack, channels};
    if (!catalog.allowed(p.id, {mask:0,pack:0,channels:0}, snapshot) ||
        catalog.key(snapshot) !== purchaseKey || catalog.cost(p.id, snapshot) !== snapshotCost ||
        pack !== packSize || p.seeds.length !== 2 || catalog.rows(snapshot) !== p.purchased.length + 2 ||
        JSON.stringify(features) !== JSON.stringify(catalog.features(p.id, snapshot))) {
      throw new Error('These columns or rows differ from the selected purchases.');
    }
    if (![0, 10, 50, 200].includes(packSize) || packSize > p.purchased.length) {
      throw new Error('Invalid batch size for this purchase.');
    }
    for (const [split, tag, size] of [[p.validation, 'V', 100], [p.test, 'T', 300]]) {
      const prefix = [dataVersion, p.id, purchaseKey, tag].join('-');
      if (split.length !== size || split.some((row, i) => row.id !== prefix + String(i + 1).padStart(3, '0'))) {
        throw new Error('Use the matching Survey evaluation splits.');
      }
    }
    const train = [...p.seeds, ...p.purchased];
    if (run && ((run.cost != null && run.cost !== snapshotCost) ||
        (run.features && JSON.stringify(run.features) !== JSON.stringify(features)) ||
        (run.rowIds && JSON.stringify(run.rowIds) !== JSON.stringify(train.map(row => row.id))))) {
      throw new Error('These inputs differ from the selected run. Export its saved dataset.');
    }
    const manifest = {
      schemaVersion: 2, edition: 'Survey', datasetVersion: dataVersion, kind: run ? 'run' : 'draft',
      attempt: attempt ?? null,
      purchaseKey, source: external ? 'csv' : 'python', runId: run?.id ?? null,
      model: !external && typeof run?.model === 'string' ? run.model : null,
      snapshotCost, roundSpendAtExport, runtime,
      id: String(p.id), name: String(p.name),
      classes: [String(p.classes[0]), String(p.classes[1])],
      features, packSize, target: p.target, metric: 'balanced_accuracy_percent',
      credits: { budget: p.budget, remaining: p.remaining, spent: p.budget - p.remaining },
      purchases: { count: p.purchased.length, ids: p.purchased.map(row => row.id) },
      rows: { seeds: p.seeds.length, purchased: p.purchased.length,
        train: train.length, validation: p.validation.length, test: p.test.length }
    };
    const files = {
      'README.md': external ? externalReadme : readme,
      'manifest.json': JSON.stringify(manifest, null, 2) + '\n',
      'purchased.csv': csv(p.purchased, features, true),
      'seeds.csv': csv(p.seeds, features, true),
      'train.csv': csv(train, features, true),
      'validation.csv': csv(p.validation, features, false),
      'test.csv': csv(p.test, features, false),
    };
    if (run) files['submission.csv'] = submission(p, run);
    if (!external) {
      files['requirements.txt'] = requirements;
      files['solution.py'] = code;
      files['train.py'] = [loadData(), fileRunner, predict, '_lr_predictions = _lr_predict(_lr_env)', save]
        .join('\n\n') + '\n';
      files['starter.ipynb'] = notebook(code);
    }
    return archive(files);
  }

  // Only short IDs and binary labels are valid, so neither field can contain a
  // comma or line break. Accept quotes added by spreadsheets. Never run input.
  function parse(text, validationRows, testRows) {
    const rows = [...validationRows, ...testRows];
    assertUnique(rows);
    if (typeof text === 'string' && (text.length > MAX_BYTES || encoder.encode(text).length > MAX_BYTES)) {
      throw new Error('This file is too large. Upload at most 4,000,000 bytes of id,label predictions.');
    }
    if (typeof text !== 'string' || !text.trim()) throw new Error('The CSV is empty. Choose submission.csv.');
    const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
    const columns = line => line.split(',').map(s => s.trim().replace(/^"([^"]*)"$/, '$1'));
    const first = lines.findIndex(line => line.trim());
    if (!/^(?:id|"id"),(?:label|"label")$/.test(lines[first])) {
      throw new Error('Line ' + (first + 1) + ' · Use the exact header id,label. Save as a comma-separated CSV without an index.');
    }
    const index = new Map(rows.map((row, i) => [String(row.id), i]));
    const out = Array(rows.length);
    let count = 0;
    for (let i = first + 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const fields = columns(lines[i]);
      const where = 'Line ' + (i + 1) + ' · ';
      if (fields.length !== 2) throw new Error(where + 'Expected exactly two fields, id and label.');
      const [id, label] = fields;
      if (!id) throw new Error(where + 'Missing the row ID.');
      if (!index.has(id)) throw new Error(where + 'Unknown ID. Use the Survey ZIP for this mission and these exact purchases. Keep the original IDs, including the version and leading zeros.');
      const at = index.get(id);
      if (out[at] !== undefined) throw new Error(where + 'Duplicate ID. Include each row ID only once.');
      if (label !== '0' && label !== '1') throw new Error(where + 'The label must be 0 or 1. Submit predicted classes.');
      out[at] = Number(label);
      count++;
    }
    if (count < out.length) {
      throw new Error('Found ' + count + ' of ' + out.length + ' predictions. Include every ID from validation.csv and test.csv.');
    }
    return {val: out.slice(0, validationRows.length), test: out.slice(validationRows.length)};
  }

  window.StudioZip = Object.freeze({ make, parse, filename, MAX_BYTES });
})();
