# All data lives on the device in SQLite (WASM + OPFS), with manual JSON backup

The app is a single-user PWA that has to work for live logging in a gym with no signal, so all data is stored on the phone. We use the official SQLite WebAssembly build, persisted in the browser's Origin Private File System, instead of a backend. We chose SQLite over IndexedDB so the data can be queried relationally (Volume and Tonnage totals across Sessions, Weeks and Cycles). Backup is a manual JSON export. Importing replaces all data and never merges.

SQLite reaches OPFS through the `opfs-sahpool` VFS (SyncAccessHandle Pool), running in a Web Worker. It needs no cross-origin isolation headers, so the app is a plain static site, and we host it on GitHub Pages. A proof-of-concept (#3) confirmed this with `@sqlite.org/sqlite-wasm` 3.55.0 on iOS 26.6.1, served from GitHub Pages. Rows survived a reload, locking the phone, and closing and reopening the app, both in a Safari tab and as a home-screen app.

## Considered Options

- **Server-side SQLite or another backend**: rejected. It needs hosting and authentication, and it breaks offline logging.
- **IndexedDB (e.g. Dexie)**: rejected. Aggregate queries would have to be written by hand.
- **The `opfs` VFS**: rejected. It needs `SharedArrayBuffer`, so the page must be cross-origin isolated with COOP/COEP headers. GitHub Pages can't send those headers. The proof-of-concept showed `opfs` failing there and working only on a local server with the headers set. A service worker can fake the headers (e.g. coi-serviceworker), but it adds a reload on first visit and another moving part, for no gain over `opfs-sahpool`.

## Consequences

- There is no cross-device sync. Losing the phone or clearing browser storage loses everything since the last export.
- Moving to a backend later would mean a migration and adding authentication, which is not a simple swap.
- All database access runs in a Web Worker, and the UI talks to it by messages.
- `opfs-sahpool` allows only one open connection to the database at a time, so a second tab of the app can't open it (per the SQLite documentation, not tested). That's acceptable for a single-user app on one phone.
- On iOS, the app should be used from the home screen. In a Safari tab, WebKit can delete a site's script-written storage (OPFS included) after about seven days without use. Home-screen apps are exempt. The home-screen app and Safari also keep separate storage, so data logged in one isn't visible in the other. Both points are known WebKit behaviour and weren't tested.
