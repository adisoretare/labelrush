"""Build the standalone, offline Label Rush Studio using only Python's standard library.

Run from the developer folder containing dist/. The generated HTML opens directly in a modern browser.
Usage: python onefile.py [dist-folder] [output.html]
"""
from pathlib import Path
import base64
import gzip
import hashlib
import json
import re
import sys
import zipfile

HERE = Path(__file__).resolve().parent
DEFAULT = HERE / 'dist'
D = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else DEFAULT
OUT = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else HERE / 'LabelRush-Survey.html'
if not D.is_dir() or OUT.suffix.lower() not in {'.htm', '.html'} or OUT.is_relative_to(D):
    raise ValueError('Check the dist directory and choose an output HTML path outside it.')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read(rel):
    return (D / rel).read_text(encoding='utf-8-sig')


def once(text, needle, replacement):
    require(text.count(needle) == 1, 'Expected one source location for ' + str(needle)[:100])
    return text.replace(needle, replacement, 1)


def b64(data):
    return base64.b64encode(data).decode('ascii')


def file_data(rel):
    p = D / rel
    mime = {'.woff': 'font/woff', '.woff2': 'font/woff2', '.svg': 'image/svg+xml',
            '.webp': 'image/webp', '.png': 'image/png'}[p.suffix]
    return 'data:' + mime + ';base64,' + b64(p.read_bytes())


def package_files():
    # Keep upstream bytes and integrity checks, including dependency hashes.
    lock = json.loads(read('runtime/pyodide-lock.json'))
    required = {'pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm',
                'pyodide-lock.json', 'python_stdlib.zip'}
    pending = ['scikit-learn']
    while pending:
        meta = lock['packages'][pending.pop()]
        name = meta['file_name']
        if name in required:
            continue
        required.add(name)
        pending.extend(meta.get('depends', []))
        data = (D / 'runtime' / name).read_bytes()
        require(hashlib.sha256(data).hexdigest() == meta['sha256'], 'Runtime integrity error in ' + name)
    for name in sorted(required):
        data = (D / 'runtime' / name).read_bytes()
        require(len(data) > 0, 'Empty runtime file: ' + name)
        if name.endswith(('.zip', '.whl')):
            with zipfile.ZipFile(D / 'runtime' / name) as archive:
                require(archive.testzip() is None, 'Invalid archive ' + name)
        if name.endswith('.wasm'):
            require(data[:4] == b'\0asm', 'Invalid WASM binary')
        yield name, data


# The worker keeps Pyodide and its dependencies in memory. All runtime reads
# go through exact filename lookups. There is intentionally no network fallback.
LOADER = r"""
(() => {
  const localBase = 'file:///runtime/'
  const importLocal = self.importScripts.bind(self)
  const fetchLocal = self.fetch.bind(self)
  const entries = LR_EMBEDDED_RUNTIME
  const getName = input => {
    const url = new URL(input instanceof Request ? input.url : input, localBase)
    const name = url.href.slice(localBase.length)
    if (!url.href.startsWith(localBase) || !Object.hasOwn(entries, name)) {
      throw new Error('This package is not included in the offline edition.')
    }
    return name
  }
  function unpack(name) {
    const encoded = entries[name]
    if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(encoded)
    const size = 262144
    const bytes = new Uint8Array(Math.floor(encoded.length * .75))
    let used = 0
    for (let i=0; i<encoded.length; i+=size) {
      const chunk = atob(encoded.slice(i, i + size))
      for (let j=0; j<chunk.length; j++) bytes[used++] = chunk.charCodeAt(j)
    }
    return bytes.subarray(0, used)
  }
  self.importScripts = (...sources) => {
    for (const source of sources) {
      const name = getName(source)
      if (!name.endsWith('.js')) throw new Error('Expected bundled JavaScript.')
      const src = URL.createObjectURL(new Blob([unpack(name)], {type:'text/javascript'}))
      try { importLocal(src) } finally { URL.revokeObjectURL(src) }
    }
  }
  self.fetch = async (input, options) => {
    const name = getName(input)
    const bytes = unpack(name)
    if (name.endsWith('.wasm')) {
      const decoded = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      return new Response(decoded, { headers:{'Content-Type':'application/wasm'} })
    }
    const type = name.endsWith('.json') ? 'application/json' : 'application/octet-stream'
    const src = URL.createObjectURL(new Blob([bytes], {type}))
    try { return await fetchLocal(src, options) } finally { URL.revokeObjectURL(src) }
  }
})();
"""

# Only initialize the trusted worker runtime at startup. The normal Run and
# duel buttons remain the only entry points to Python evaluation.
FACTORY = r"""
const offlineStudioWorker = (() => {
  let workerURL
  return () => {
    if (!window.Worker || !window.WebAssembly || !window.DecompressionStream ||
        !window.Blob || !URL.createObjectURL) {
      throw new Error('Open this file in a current desktop browser with WebAssembly and Web Workers enabled.')
    }
    if (!workerURL) {
      const packed = document.getElementById('offline-engine')
      if (!packed || packed.textContent.length < 10000000) {
        throw new Error('This file is incomplete. Download the standalone game again.')
      }
      workerURL = URL.createObjectURL(new Blob([packed.textContent], {type:'text/javascript'}))
      packed.remove()
    }
    return new Worker(workerURL)
  }
})()
"""


def prepare_studio(source):
    source, n = re.subn(r"  if \(location\.protocol === 'file:'\) \{.*?\n  \}\n", '', source, flags=re.S)
    require(n == 1, 'Review file protocol check in studio.js.')
    source = once(source, "new Worker('./python-worker.js')", 'offlineStudioWorker()')
    source = once(source, "new URL('./runtime/', location.href).href", "'file:///runtime/'")
    source = once(source, '<a class="btn" href="./classic.html">Classic</a>',
                  '<a class="btn" href="#" id="notices-download" download="LabelRush-Notices.txt">Licenses</a>')
    source = source.replace('First load is about 42 MB.', 'Loading the included offline runtime.')
    source = source.replace('The initial download is about 42 MB.',
                            'This file includes the complete offline runtime.')
    source = source.replace('Use Files & CSV for offline work.',
                            'Use Files & CSV to back up your work before moving this file. Classic is in the game ZIP.')
    source += r"""
document.addEventListener('click', event => {
  const link = event.target.closest('#notices-download')
  if (!link) return
  const body = document.getElementById('offline-notices').textContent
  const href = URL.createObjectURL(new Blob([body], {type:'text/plain;charset=utf-8'}))
  link.href = href
  setTimeout(() => URL.revokeObjectURL(href), 30000)
})
"""
    return source


def stylesheet(match):
    css = read(match[1])
    css = re.sub(r"""url\(['"]?((?:\./)?assets/[-\w.]+)['"]?\)""",
                 lambda m: 'url(' + file_data(m[1]) + ')', css)
    require(not re.search(r'url\((?![\'"]?data:)', css), 'Review external reference in ' + match[1])
    require('</style' not in css.lower(), 'Unexpected inline stylesheet terminator.')
    return '<style>\n' + css + '\n</style>'


def inline(source):
    return '<script>\n' + re.sub(r'</script', r'<\\/script', source, flags=re.I) + '\n</script>'


def build():
    index = read('index.html')
    scripts = re.findall(r'<script defer src="([^"]+)"></script>', index)
    require(scripts and scripts[-1] == 'studio.js', 'Check Studio script order.')
    index = re.sub(r'<script defer src="([^"]+)"></script>\s*', '', index)
    index = re.sub(r'<link rel="preload"[^>]+>\s*', '', index)
    index = re.sub(r'<link rel="stylesheet" href="([^"]+)"\s*/?>', stylesheet, index)
    index = re.sub(r'((?:href|src)=")(assets/[\w.-]+)"', lambda m: m[1]+file_data(m[2])+'"', index)
    require(not re.search(r'<(?:script|link|img)\b[^>]*\b(?:src|href)="(?!data:)', index),
            'Unpacked HTML reference.')
    policy = ("default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:; "
              "style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src blob:; "
              "worker-src blob:; media-src blob:; base-uri 'none'; form-action 'none'")
    index = once(index, '<meta charset="utf-8" />', '<meta charset="utf-8" />\n'
                 '<meta http-equiv="Content-Security-Policy" content="' + policy + '">')
    text = ['Label Rush offline Studio · third-party notices']
    for path in sorted([*(D/'notices').glob('*.txt'), *(D/'assets').glob('LICENSE*.txt'),
                        *(D/'vendor').glob('LICENSE*.txt')]):
        text.extend([path.name, path.read_text(encoding='utf-8-sig')])
    notices = '\n\n'.join(text)
    require('</script' not in notices.lower(), 'Unexpected inline notice terminator.')
    script_body = '<script type="text/plain" id="offline-notices">' + notices + '</script>\n'
    script_body += inline(FACTORY)
    for rel in scripts:
        source = read(rel)
        if rel == 'studio.js':
            source = prepare_studio(source)
        require(not re.search(r'''(?:['"/])assets/|classic\.html''', source), 'Unpacked asset in ' + rel)
        script_body += inline(source)
    parts = index.split('</body>')
    require(len(parts) == 2, 'Missing document body.')
    worker = read('python-worker.js')
    require('</script' not in worker.lower() and "type !== 'init' && type !== 'run'" in worker,
            'Review worker input handling before packaging.')
    head, tail = LOADER.split('LR_EMBEDDED_RUNTIME')
    temp = OUT.with_suffix('.html.part')
    with temp.open('w', encoding='utf-8', newline='\n') as out:
        out.write(parts[0] + '\n<script type="text/plain" id="offline-engine">' + head + '{')
        for i, (name, data) in enumerate(package_files()):
            if i:
                out.write(',\n')
            if name.endswith('.wasm'):
                data = gzip.compress(data, compresslevel=6, mtime=0)
            out.write(json.dumps(name) + ':"' + b64(data) + '"')
        out.write('}' + tail + '\n' + worker + '\n</script>\n')
        out.write(script_body + '\n</body>' + parts[1])
    temp.replace(OUT)
    print(f'{OUT} · {OUT.stat().st_size:,} bytes · {len(scripts)} scripts')


if __name__ == '__main__':
    build()


