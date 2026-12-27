"""Launch the bundled game on loopback. Python and scikit-learn run in the browser."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser
import sys

class StudioServer(ThreadingHTTPServer):
    # Several tabs may load scripts and the Python runtime at the same time.
    request_queue_size = 128

class Static(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.wasm':'application/wasm', '.js':'text/javascript',
                      '.whl':'application/octet-stream'}
    def list_directory(self, path):
        self.send_error(404)
    def log_message(self, fmt, *args):
        if str(args[1]) not in ('200','304'):
            super().log_message(fmt,*args)

if __name__ == "__main__":
    folder = Path(__file__).resolve().parent / "dist"
    if not (folder / "runtime" / "pyodide.js").exists():
        raise SystemExit("Extract the entire project folder and try again.")
    handler = partial(Static, directory=str(folder))
    try:
        server = StudioServer(("127.0.0.1", 8765), handler)
    except OSError:
        server = StudioServer(("127.0.0.1", 0), handler)
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Label Rush is running at {url}\nKeep this window open. Press Ctrl+C to stop.")
        if '--no-browser' not in sys.argv:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
