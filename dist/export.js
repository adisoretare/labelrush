/* Label Rush · offline ZIP writer and strict prediction reader. */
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

  // Whitelist the exported columns. Never serialize the raw game state or test labels.
  function csv(rows, withLabels) {
    const lines = [withLabels ? 'id,x,y,label' : 'id,x,y'];
    for (const row of rows) {
      const { id, x, y } = row;
      if (!/^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,127}$/.test(String(id)) || id == null) {
        throw new Error('This round contains an invalid row ID.');
      }
      if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('Invalid map coordinates.');
      const fields = [id, x, y];
      if (withLabels) {
        if (row.label !== 0 && row.label !== 1) throw new Error('Invalid training label.');
        fields.push(row.label);
      }
      lines.push(fields.join(','));
    }
    return lines.join('\r\n') + '\r\n';
  }

  const steps = [
    ['load', '1. Load your round',
      'Extract the ZIP first. Open this notebook in the extracted folder. In Colab, upload train.csv, test.csv and manifest.json to the Files panel. Run the cells in order.',
`import json
from pathlib import Path

import pandas as pd
from sklearn.neighbors import KNeighborsClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression

# Keep IDs as strings, including any leading zeroes.
def read_table(filename):
    return pd.read_csv(filename, dtype={"id": str}, keep_default_na=False,
                       float_precision="round_trip")

info = json.loads(Path("manifest.json").read_text(encoding="utf-8"))
train = read_table("train.csv")
test = read_table("test.csv")
print(info["name"], "·", len(train), "labeled points ·", len(test), "test points")
print("0 =", info["classes"][0], "  |  1 =", info["classes"][1])
print(train.head())`],
    ['features', '2. Separate inputs and labels',
      'Each point has two coordinates. Your two free examples and every purchased label are already in train.csv. The ID only identifies a row.',
`features = ["x", "y"]
X_train = train[features]
y_train = train["label"]
X_test = test[features]
print("Training examples by class")
print(y_train.value_counts().sort_index())`],
    ['train', '3. Train your chosen model',
      'Start with the model selected in the game. For a separate experiment, replace the choice with "knn", "tree" or "logit". Predict how that choice will affect the boundary before training.',
`choice = info["model"]
models = {
    "knn": KNeighborsClassifier(n_neighbors=1, algorithm="kd_tree"),
    "tree": DecisionTreeClassifier(max_depth=3, random_state=42),
    "logit": LogisticRegression(C=100.0, solver="lbfgs", max_iter=300, tol=1e-6),
}
model = models[choice]
model.fit(X_train, y_train)
print("Trained", model)`],
    ['predict', '4. Predict the hidden labels',
      'The test file contains only IDs and coordinates. Keep every ID paired with its own prediction.',
`prediction = model.predict(X_test)
submission = test[["id"]].copy()
submission["label"] = prediction.astype(int)
print(submission.head())`],
    ['save', '5. Save your submission',
      'Upload submission.csv into the same Label Rush round. The game scores both classes equally. If one class was harder to learn, which point would you buy next time?',
`assert submission["id"].is_unique
assert submission["label"].isin([0, 1]).all()
submission.to_csv("submission.csv", index=False)
print("Saved submission.csv with", len(submission), "predictions.")`]
  ];

  function notebook() {
    const cells = [];
    for (const [id, title, explanation, code] of steps) {
      cells.push({ id: id + '-guide', cell_type: 'markdown', metadata: {},
        source: '## ' + title + '\n\n' + explanation });
      cells.push({ id, cell_type: 'code', metadata: {}, execution_count: null,
        outputs: [], source: code + '\n' });
    }
    return JSON.stringify({
      nbformat: 4, nbformat_minor: 5,
      metadata: {
        kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
        language_info: { name: 'python' }
      }, cells
    }, null, 2) + '\n';
  }

  const readme = `# Label Rush · your round

Train a binary classifier on the labels you collected. Return one prediction for
each test point to the same round in Label Rush.

## Quick start

Extract this archive into a new folder. Use Python 3.12 in a virtual environment.
Open a terminal in the extracted folder and run

    python -m pip install -r requirements.txt
    python train.py

Alternatively, open **starter.ipynb** in Jupyter and run all five code cells in
order. In Colab, open the notebook and upload train.csv, test.csv and manifest.json
in the Files panel first. The script and notebook use the same training code.
Both write **submission.csv** in the current folder. Running them again replaces
that file. Download it from Colab if necessary, then upload it to Label Rush.

## Your data

| File | Contents |
| --- | --- |
| seeds.csv | The two free labeled examples |
| purchased.csv | Only the labels you bought, possibly just a header |
| train.csv | Seeds followed by purchases, ready for training |
| test.csv | Unlabeled points for this round |
| manifest.json | Level, class names, model, goal, credits and purchase summary |

The two features are x (left to right) and y (top to bottom), both in the range
0 to 1. Keep IDs as text. Use only x and y to train. Each label is either 0 or 1,
corresponding to the first or second class in the manifest.

## Submitting predictions

Use exactly two comma-separated columns with the header **id,label**.
Include every ID from test.csv once and keep its spelling. Use the integer 0 or 1
for each prediction. Leave out row numbers, scores and probabilities.

Label Rush uses balanced accuracy. It averages the percentage correct within
class 0 and the percentage correct within class 1. The hidden labels stay in
the game. Use your labeled examples to choose a model and keep the hidden set
for your final check. Small numeric differences between implementations can
occasionally change a prediction near a boundary.
`;

  function make(p) {
    const train = [...p.seeds, ...p.purchased];
    const manifest = {
      id: p.id, name: String(p.name),
      classes: [String(p.classes[0]), String(p.classes[1])],
      model: p.model, target: p.target, metric: 'balanced_accuracy_percent',
      credits: { budget: p.budget, remaining: p.remaining, spent: p.budget - p.remaining },
      purchases: { count: p.purchased.length, ids: p.purchased.map(row => row.id) },
      rows: { seeds: p.seeds.length, purchased: p.purchased.length,
        train: train.length, test: p.test.length }
    };
    return archive({
      'README.md': readme,
      'manifest.json': JSON.stringify(manifest, null, 2) + '\n',
      'purchased.csv': csv(p.purchased, true),
      'seeds.csv': csv(p.seeds, true),
      'train.csv': csv(train, true),
      'test.csv': csv(p.test, false),
      'requirements.txt': 'numpy==2.3.5\npandas==2.2.3\nscipy==1.17.0\nscikit-learn==1.8.0\n',
      'train.py': steps.map(([, title, , code]) => '# ' + title + '\n' + code).join('\n\n') + '\n',
      'starter.ipynb': notebook()
    });
  }

  // Only short IDs and binary labels are valid, so neither field can contain a
  // comma or line break. Accept quotes added by spreadsheets. Never run input.
  function parse(text, testRows) {
    if (typeof text !== 'string' || !text.trim()) throw new Error('The CSV is empty. Choose submission.csv.');
    if (text.length > 4 * 1024 * 1024) throw new Error('This file is too large. Upload only id,label predictions.');
    const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
    const columns = line => line.split(',').map(s => s.trim().replace(/^"([^"]*)"$/, '$1'));
    const first = lines.findIndex(line => line.trim());
    if (first < 0 || columns(lines[first]).join(',').toLowerCase() !== 'id,label') {
      throw new Error('Use exactly two columns with the header id,label. Save as a comma-separated CSV without an index.');
    }
    const index = new Map(testRows.map((row, i) => [String(row.id), i]));
    const out = Array(testRows.length);
    let count = 0;
    for (let i = first + 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const fields = columns(lines[i]);
      const where = 'Line ' + (i + 1) + ' · ';
      if (fields.length !== 2) throw new Error(where + 'Expected exactly two fields, id and label.');
      const [id, label] = fields;
      if (!id) throw new Error(where + 'Missing the test ID.');
      if (!index.has(id)) throw new Error(where + 'Unknown ID. Use test.csv from this round and keep leading zeros.');
      const at = index.get(id);
      if (out[at] !== undefined) throw new Error(where + 'Duplicate ID. Include each test ID only once.');
      if (label !== '0' && label !== '1') throw new Error(where + 'The label must be 0 or 1. Submit classes, not probabilities.');
      out[at] = Number(label);
      count++;
    }
    if (count < out.length) {
      throw new Error('Found ' + count + ' of ' + out.length + ' predictions. Include every ID from test.csv.');
    }
    return out;
  }

  window.LRZip = Object.freeze({ make, parse });
})();
