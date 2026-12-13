"""PROTOTYPE (issue #3) local server.

    python3 prototypes/opfs-poc/serve.py          # plain static, like GitHub Pages
    python3 prototypes/opfs-poc/serve.py --coi    # adds COOP/COEP headers (cross-origin isolated)

Serves this folder on http://127.0.0.1:8000 (override with PORT=...). Use it for desktop checks only:
the iPhone needs HTTPS (OPFS requires a secure context), so test the phone on the deployed copy.
"""
import http.server
import os
import sys

COI = "--coi" in sys.argv
PORT = int(os.environ.get("PORT", "8000"))
os.chdir(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".wasm": "application/wasm",
        ".mjs": "text/javascript",
        ".js": "text/javascript",
        ".webmanifest": "application/manifest+json",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        if COI:
            self.send_header("Cross-Origin-Opener-Policy", "same-origin")
            self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        super().end_headers()


print(f"Serving on http://127.0.0.1:{PORT}  (COOP/COEP: {'on' if COI else 'off'})")
http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
