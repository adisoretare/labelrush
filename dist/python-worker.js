/* Label Rush · classic Web Worker. Only feature data, training labels and code
 * enter the worker. Deliberately keep both evaluation label sets in the UI.
 * An isolated thread keeps the page responsive. Treat Python as trusted
 * user-authored code and never auto-run code supplied by other people. */
(() => {
  'use strict';
  const send = self.postMessage.bind(self);
  const status = text => send({type: 'status', text});
  let runner = null;
  let init = null;
  const python = String.raw`
import ast, contextlib, json, random, traceback, warnings
import numpy as np
import sklearn

class _Log:
    def __init__(self):
        self.text = ""
    def write(self, text):
        budget = 2000 - len(self.text)
        if budget > 0:
            self.text += text[:budget]
            if len(text) > budget:
                self.text += "\n… output truncated"
        return len(text)
    def flush(self):
        pass

class _OutputError(ValueError):
    def __init__(self, name, message):
        self.name = name
        super().__init__(message)

def _labels(raw, expected, name):
    labels = np.asarray(raw)
    split = "validation" if name == "val_pred" else "test"
    if labels.shape != (expected,):
        shape = " × ".join(map(str, labels.shape)) or "a scalar"
        detail = " probabilities. Use predict or apply a threshold" if labels.shape == (expected, 2) else ""
        raise _OutputError(name, f"Expected {expected} {split} labels. Received {shape}{detail}.")
    if labels.dtype.kind not in "biuf" or not np.isin(labels, [0, 1]).all():
        raise _OutputError(name, f"{name} must contain only class labels 0 or 1. Use predict or apply a threshold to probabilities.")
    return labels.astype(np.uint8).tolist()

def _line(err, code):
    if isinstance(err, SyntaxError) and err.filename == "solution.py":
        return err.lineno
    frames = [f for f in traceback.extract_tb(err.__traceback__) if f.filename == "solution.py"]
    if frames:
        return frames[-1].lineno
    # Post-execution checks run outside solution.py. Point to the assignment
    # if we can locate it, never to an internal worker line.
    target = err.name if isinstance(err, _OutputError) else "model"
    try:
        return max((n.lineno for n in ast.walk(ast.parse(code))
                    if isinstance(n, ast.Name) and n.id == target and isinstance(n.ctx, ast.Store)), default=None)
    except (SyntaxError, ValueError, RecursionError):
        return None

def _reason(err, line):
    where = f"Line {line} · " if line else ""
    if isinstance(err, SyntaxError):
        return f"{where}{type(err).__name__} · {err.msg}"[:1800]
    detail = str(err)[:1700] or 'Execution stopped.'
    if isinstance(err, _OutputError):
        return where + detail
    return f"{where}{type(err).__name__} · {detail}"

@contextlib.contextmanager
def _settings():
    # The worker process outlives each solution. Restore process-wide settings
    # on every path without forcing a seed on the player's estimator.
    printing, errors, callback = np.get_printoptions(), np.geterr(), np.geterrcall()
    rng, np_rng = random.getstate(), np.random.get_state()
    try:
        with sklearn.config_context(), warnings.catch_warnings():
            warnings.simplefilter("default")
            yield
    finally:
        np.set_printoptions(**printing)
        np.seterr(**errors)
        np.seterrcall(callback)
        random.setstate(rng)
        np.random.set_state(np_rng)

def _how(model):
    # What a built-in rule learned, in a form the page can follow step by step.
    # Neighbors and usual ranges need nothing extra: both come straight from the notes.
    kind, plain = type(model).__name__, lambda a: np.asarray(a, dtype=float).tolist()
    if kind == "LogisticRegression":
        return dict(line=plain(model.coef_[0]) + [float(model.intercept_[0])])
    if kind == "DecisionTreeClassifier":
        t = model.tree_
        return dict(cuts=[t.feature.tolist(), plain(t.threshold), t.children_left.tolist(), t.children_right.tolist(),
                          model.classes_[t.value[:, 0].argmax(1)].tolist()])
    if kind == "SVC" and model.kernel == "rbf":
        return dict(bend=[plain(model.support_vectors_), plain(model.dual_coef_[0]), float(model.intercept_[0]), float(model._gamma)])
    return None

def _evaluate(payload):
    item = json.loads(payload)
    practice = item.get("mode") == "validation"
    train = np.asarray(item["train"], dtype=np.float64)
    validation = np.asarray(item["validation"], dtype=np.float64)
    names = item.get("features", ["x", "y"])
    if (not isinstance(names, list) or not all(isinstance(n, str) for n in names)
            or len(names) < (1 if practice else 2) or train.ndim != 2 or train.shape[1] != len(names) + 1
            or validation.shape not in ([(100,len(names)), (200,len(names))] if practice else [(100,len(names))])):
        return json.dumps(dict(type="error", stage="run", message="The selected features do not match the dataset columns."))
    env = dict(__name__="__main__", np=np, feature_names=list(names),
               X_train=train[:, :-1].copy(), y_train=train[:, -1].astype(np.int64),
               X_val=validation.copy())
    if not practice:
        test = np.asarray(item.get("test"), dtype=np.float64)
        if test.shape != (300, len(names)):
            return json.dumps(dict(type="error", stage="run", message="Expected 300 test locations with the selected features."))
        env["X_test"] = test.copy()
    log = _Log()
    try:
        with contextlib.redirect_stdout(log), contextlib.redirect_stderr(log), _settings():
            exec(compile(item["code"], "solution.py", "exec"), env)
            model = env.get("model")
            targets = [("val", "X_val", len(validation))]
            if not practice:
                targets.append(("test", "X_test", 300))
                if ("val_pred" in env) != ("test_pred" in env):
                    present = "val_pred" if "val_pred" in env else "test_pred"
                    raise _OutputError(present, "Provide both val_pred and test_pred, or omit both to use model.predict().")
            results = {}
            for key, matrix, count in targets:
                field = key + "_pred"
                if field in env:
                    raw = env[field]
                elif callable(getattr(model, "predict", None)):
                    raw = model.predict(env[matrix])
                else:
                    outputs = "val_pred" if practice else "val_pred and test_pred"
                    raise ValueError(f"Fit a classifier named model, or create {outputs}.")
                results[key] = _labels(raw, count, field)
            name = type(model).__name__[:64] if model is not None else "Custom predictions"
            # Built-in models can request the learned regions for one or two readings.
            grid = None
            if practice and item.get("map") and len(names) == 2:
                edge = 100
                axis = (np.arange(edge) + .5) / edge
                xy = np.column_stack((np.tile(axis, edge), np.repeat(axis[::-1], edge)))
                grid = _labels(model.predict(xy), edge * edge, "map")
            elif practice and item.get("map") and len(names) == 1:
                grid = _labels(model.predict(((np.arange(100) + .5) / 100).reshape(-1, 1)), 100, "map")
            how = _how(model) if practice and item.get("how") else None
            return json.dumps(dict(type="result", model=name, grid=grid, how=how, log=log.text.strip(), **results))
    except BaseException as error:
        line = _line(error, item["code"])
        return json.dumps(dict(type="error", stage="run", line=line,
                               message=_reason(error, line), log=log.text.strip()))

_evaluate
`;

  async function boot(base) {
    status('Loading Python 3.12…');
    importScripts(base + 'pyodide.js');
    const py = await self.loadPyodide({indexURL:base, stdin:()=>null});
    status('Loading NumPy and scikit-learn…');
    await py.loadPackage('scikit-learn');
    status('Preparing the Python workspace…');
    runner = py.runPython(python);
    send({type:'ready'});
  }

  self.onmessage = async ({data}) => {
    const {type, id} = data;
    if (type !== 'init' && type !== 'run') return;
    try {
      if (type === 'init') {
        if (!init) init = boot(data.base);
        await init;
        return;
      }
      if (!runner) throw new Error('Wait for Python to finish loading.');
      const {code, train, validation, test, features, mode} = data;
      const input = {code, train, validation, features, mode};
      for (const ask of ['map', 'how']) if (data[ask] === true && mode === 'validation') input[ask] = true;
      if (mode !== 'validation') input.test = test;
      const response = JSON.parse(runner(JSON.stringify(input)));
      send({...response, id});
    } catch (error) {
      if (type === 'init') init = null;
      send({type:'error', id, stage:type, message:String(error.message || error).slice(-1800)});
    }
  };
})();
