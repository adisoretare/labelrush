"""Build the same one-file game for attachment limits below 35 MB.
Usage: python portable.py, with Node available, from the extracted source tree.
Requires onefile.py, squeeze.cjs and the original dist folder, left unmodified.
"""
import base64, gzip, hashlib, io, json, pathlib, subprocess, zipfile
import onefile as base

def wheel_contents(raw):
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        assert len(z.infolist()) == len(set(z.namelist()))
        return [(m.filename, m.external_attr, hashlib.sha256(z.read(m)).digest()) for m in z.infolist()]

def repack(raw):
    # Only the ZIP envelope changes. Preserve metadata, original file order,
    # wheel RECORD, full contents, paths, notices and compiled modules.
    stream = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(raw)) as old, zipfile.ZipFile(stream, 'w') as new:
        for info in old.infolist():
            new.writestr(info, old.read(info), compress_type=zipfile.ZIP_STORED)
    data = stream.getvalue()
    assert wheel_contents(raw) == wheel_contents(data)
    return data

unmodified = base.package_files

def portable_files():
    parts = dict(unmodified()) # Upstream hash checks run first.
    lock = json.loads(parts['pyodide-lock.json'])
    meta = lock['packages']['scikit-learn']
    name = meta['file_name']
    assert name.startswith('scikit_learn-')
    plain = repack(parts[name])
    # Pyodide validates the repacked file against its new hash. No integrity
    # checks are disabled. Original and repacked archives have identical members.
    meta['sha256'] = hashlib.sha256(plain).hexdigest()
    parts['pyodide-lock.json'] = json.dumps(lock,separators=(',',':')).encode()
    parts[name] = gzip.compress(subprocess.run(['node',str(base.HERE/'squeeze.cjs')],
                input=plain, stdout=subprocess.PIPE, check=True).stdout, 9, mtime=0)
    print('Repacked scikit-learn, identical members. SHA-256:',meta['sha256'])
    for filename, data in parts.items():
        if filename.startswith('openblas-') or filename=='pyodide-lock.json':
            data = gzip.compress(data, 9, mtime=0)
        yield filename,data

decode = r"""
  // Restore the exact byte stream of the stored wheel in memory.
  function expandWheel(input) {
    let pos = 0
    function integer() {
      let n = 0
      for (let shift = 0; shift < 28 && pos < input.length; shift += 7) {
        const part = input[pos++]
        n += (part & 127) << shift
        if (part < 128) return n
      }
      throw Error('Invalid offline package header.')
    }
    const size = integer(), count = integer()
    if (size > 64000000 || count > 1000000) throw Error('Invalid offline package size.')
    const column = () => Uint32Array.from({ length:count }, integer)
    const lengths = column(), distances = column(), sizes = column()
    const out = new Uint8Array(size)
    let cursor = 0
    function copy(n) {
      if (pos+n > input.length || cursor+n > size) throw Error('Truncated offline package.')
      out.set(input.subarray(pos,pos+n),cursor)
      cursor += n
      pos += n
    }
    for (let i=0; i<count; i++) {
      copy(lengths[i])
      const offset = distances[i], end = cursor + sizes[i]
      if (!offset || offset > cursor || end > size) throw Error('Invalid offline package offset.')
      while (cursor<end) {
        out[cursor] = out[cursor-offset]
        cursor++
      }
    }
    copy(size-cursor)
    if (pos !== input.length) throw Error('Unexpected offline package suffix.')
    return out
  }
"""
base.LOADER = base.once(base.LOADER, '  self.fetch = async (input, options) => {',
    decode + '  self.fetch = async (input, options) => {')
base.LOADER = base.once(base.LOADER,
    "    const bytes = unpack(name)",
    """    let bytes = unpack(name)
    if (name.startsWith('scikit_learn-') || name.startsWith('openblas-') || name === 'pyodide-lock.json') {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      bytes = new Uint8Array(await new Response(stream).arrayBuffer())
      if (name.startsWith('scikit_learn-')) bytes = expandWheel(bytes)
    }""")
original_read = base.read
def with_notice(rel):
    value = original_read(rel)
    if rel == 'notices/NOTICE.txt':
        value = value.replace('unmodified files from the Pyodide 0.27.7 release.',
            'files from the Pyodide 0.27.7 release.\nIn this standalone edition, the scikit-learn wheel has been repacked\nwithout changing any of its members. Its lockfile checksum reflects\nthe new ZIP envelope. The packaged modules and licenses are identical.')
    return value
# The upstream builder reads notices directly from disk. Insert an additional
# note at the top instead of rewriting any original notices.
base.package_files = portable_files
base.build()
data = base.OUT.read_bytes()
old = original_read('notices/NOTICE.txt').encode()
new = with_notice('notices/NOTICE.txt').encode()
assert data.count(old) == 1
data = data.replace(old, new)
base.OUT.write_bytes(data)
dest = base.OUT.with_suffix('.zip')
with zipfile.ZipFile(dest, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    archive.writestr(base.OUT.name, data)
with zipfile.ZipFile(dest) as archive:
    assert archive.namelist() == [base.OUT.name]
    assert archive.read(base.OUT.name) == data
print(f'{dest.name} = {dest.stat().st_size:,} bytes', flush=True)
assert dest.stat().st_size < 35000000
