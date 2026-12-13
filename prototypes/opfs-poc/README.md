# PROTOTYPE: SQLite WASM in OPFS on iOS Safari (issue #3)

Throwaway. This lives only on the `prototype/opfs-poc` branch, never on `main`.

**Question:** can the official SQLite WebAssembly build (`@sqlite.org/sqlite-wasm`, see `vendor/sqlite-wasm/VERSION`) save data in the Origin Private File System on iOS Safari, served from a static host? It must survive a reload, the phone locking, and launching from the home screen.

It compares the two OPFS VFSes, picked with `?vfs=`:
- `opfs-sahpool` (default): works without special headers.
- `opfs`: needs `SharedArrayBuffer`, so the page must be cross-origin isolated (COOP/COEP headers).

## Run

```
python3 prototypes/opfs-poc/serve.py          # plain static, like GitHub Pages
python3 prototypes/opfs-poc/serve.py --coi    # with COOP/COEP headers
```

Open http://127.0.0.1:8000. The page shows the verdict and the full state (worker capabilities, storage persistence, rows) after every action. The phone needs HTTPS, so test it on the deployed copy.

## Results

### Desktop Chrome (headless, automated: add 2 rows → reload → restart the browser)

| Headers | `opfs-sahpool` | `opfs` |
|---|---|---|
| none | ✅ rows survive reload and restart | ❌ VFS not installed (no SharedArrayBuffer) |
| COOP/COEP | ✅ | ✅ |

### iOS Safari (by hand)

_To fill in: iOS version, normal tab, home-screen app, lock/unlock, `opfs` VFS (if a host with headers was tried)._
