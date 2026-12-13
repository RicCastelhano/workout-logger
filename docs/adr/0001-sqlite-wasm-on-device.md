# All data lives on the device in SQLite (WASM + OPFS), with manual JSON backup

The app is a single-user PWA that has to work for live logging in a gym with no signal, so all data is stored on the phone. We use the official SQLite WebAssembly build, persisted in the browser's Origin Private File System, instead of a backend. We chose SQLite over IndexedDB so the data can be queried relationally (Volume and Tonnage totals across Sessions, Weeks and Cycles). Backup is a manual JSON export. Importing replaces all data and never merges.

## OPFS VFS: `opfs-sahpool`, on a plain static host

SQLite talks to OPFS through the **`opfs-sahpool`** VFS (SyncAccessHandle Pool), running in a Web Worker. It needs no cross-origin isolation headers, so the app can be served from any plain static host, including GitHub Pages.

A proof-of-concept (#3, branch `prototype/opfs-poc`) confirmed this on iPhone OS 26.6.1, served from GitHub Pages. Rows survived a reload, locking the phone, and closing and reopening the app, both in a Safari tab and as a home-screen app.

## Considered Options

- **Server-side SQLite or another backend**: rejected. It needs hosting and authentication, and it breaks offline logging.
- **IndexedDB (e.g. Dexie)**: rejected. Aggregate queries would have to be written by hand.
- **The `opfs` VFS**: rejected. It needs `SharedArrayBuffer`, so every response must carry COOP/COEP headers. Many static hosts, including GitHub Pages, can't send those headers. It worked in the proof-of-concept only on a local server with the headers set.

## Consequences

- There is no cross-device sync. Losing the phone or clearing browser storage loses everything since the last export.
- Moving to a backend later would mean a migration and adding authentication, which is not a simple swap.
- All database access runs in a Web Worker, and the UI talks to it by messages.
- `opfs-sahpool` allows only one open connection to the database at a time, so a second tab of the app can't open it. That's acceptable for a single-user app on one phone.
- On iOS, the home-screen app and Safari keep separate storage. Data logged in one is not visible in the other, so the app should be used from the home screen.
