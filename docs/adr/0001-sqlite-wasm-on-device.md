# All data lives on the device in SQLite (WASM + OPFS), with manual JSON backup

The app is a single-user PWA that has to work for live logging in a gym with no signal, so all data is stored on the phone. We use the official SQLite WebAssembly build, persisted in the browser's Origin Private File System, instead of a backend. We chose SQLite over IndexedDB so the data can be queried relationally (Volume and Tonnage totals across Sessions, Weeks and Cycles). Backup is a manual JSON export. Importing replaces all data and never merges.

## Considered Options

- **Server-side SQLite or another backend**: rejected. It needs hosting and authentication, and it breaks offline logging.
- **IndexedDB (e.g. Dexie)**: rejected. Aggregate queries would have to be written by hand.

## Consequences

- There is no cross-device sync. Losing the phone or clearing browser storage loses everything since the last export.
- Moving to a backend later would mean a migration and adding authentication, which is not a simple swap.
