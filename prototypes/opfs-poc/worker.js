// PROTOTYPE (issue #3). Throwaway. Answers one question:
// can the official SQLite WASM build persist data in OPFS on iOS Safari, from a static host?
//
// Runs in a module Worker because both OPFS VFSes need a worker
// (synchronous access handles are worker-only).

import sqlite3InitModule from './vendor/sqlite-wasm/index.mjs';

const DB_FILE = '/PROTOTYPE-wipe-me.sqlite3';
let sqlite3, db, poolUtil, vfsName;

function env() {
  return {
    crossOriginIsolated: self.crossOriginIsolated === true,
    sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
    opfsGetDirectory: !!(self.navigator?.storage?.getDirectory),
    createSyncAccessHandle:
      typeof FileSystemFileHandle !== 'undefined' &&
      'createSyncAccessHandle' in FileSystemFileHandle.prototype,
    sqliteVersion: sqlite3?.version?.libVersion ?? null,
    vfs: vfsName ?? null,
  };
}

function rows() {
  return db
    ? db.selectObjects('SELECT id, note, created_at FROM rows ORDER BY id')
    : [];
}

async function open(vfs) {
  sqlite3 ??= await sqlite3InitModule();
  if (vfs === 'opfs-sahpool') {
    // Works without COOP/COEP headers.
    poolUtil = await sqlite3.installOpfsSAHPoolVfs({ name: 'opfs-sahpool' });
    db = new poolUtil.OpfsSAHPoolDb(DB_FILE);
  } else if (vfs === 'opfs') {
    // Needs SharedArrayBuffer, so the page must be cross-origin isolated (COOP/COEP).
    if (!sqlite3.oo1.OpfsDb) {
      throw new Error(
        'sqlite3.oo1.OpfsDb is missing. The "opfs" VFS did not install, usually because ' +
          'the page is not cross-origin isolated (no COOP/COEP headers).'
      );
    }
    db = new sqlite3.oo1.OpfsDb(DB_FILE, 'c');
  } else {
    throw new Error('Unknown VFS ' + vfs);
  }
  vfsName = vfs;
  db.exec(`CREATE TABLE IF NOT EXISTS rows (
    id INTEGER PRIMARY KEY,
    note TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`);
}

const handlers = {
  async open({ vfs }) {
    await open(vfs);
  },
  async add({ note }) {
    db.exec({
      sql: 'INSERT INTO rows (note, created_at) VALUES (?, ?)',
      bind: [note, new Date().toISOString()],
    });
  },
  async wipe() {
    db.exec('DELETE FROM rows');
  },
  async state() {},
};

self.onmessage = async ({ data }) => {
  const { id, cmd, args } = data;
  try {
    await handlers[cmd](args ?? {});
    self.postMessage({ id, ok: true, env: env(), rows: rows() });
  } catch (e) {
    self.postMessage({
      id,
      ok: false,
      error: String(e?.message ?? e),
      env: env(),
      rows: safeRows(),
    });
  }
};

function safeRows() {
  try {
    return rows();
  } catch {
    return [];
  }
}
