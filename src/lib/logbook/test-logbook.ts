import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database } from '#lib/db/database.ts';
import { wrapSqliteWasm } from '#lib/db/sqlite-wasm-database.ts';
import { openLogbook, type Logbook } from './logbook.ts';

const sqlite3 = await sqlite3InitModule();

/** A fresh, empty in-memory SQLite database. */
export function openTestDatabase(): Database {
	return wrapSqliteWasm(new sqlite3.oo1.DB(':memory:'));
}

/** A Logbook on a fresh in-memory SQLite database, migrated like the app's. */
export function openTestLogbook(): Logbook {
	return openLogbook(openTestDatabase());
}
