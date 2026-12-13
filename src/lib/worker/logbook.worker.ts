/// <reference lib="webworker" />
// The database worker (ADR-0001): owns the only SQLite connection, persisted in OPFS
// through the `opfs-sahpool` VFS, and runs the Logbook on it. The page talks to it by messages.
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import { wrapSqliteWasm } from '#lib/db/sqlite-wasm-database.ts';
import { openLogbook, type Logbook } from '#lib/logbook/logbook.ts';
import type { LogbookRequest, LogbookResponse } from './protocol.ts';

const DB_FILE = '/workout-logger.sqlite3';

async function open(): Promise<Logbook> {
	const sqlite3 = await sqlite3InitModule();
	const pool = await sqlite3.installOpfsSAHPoolVfs({ name: 'opfs-sahpool' });
	return openLogbook(wrapSqliteWasm(new pool.OpfsSAHPoolDb(DB_FILE)));
}

const logbook = open();

self.onmessage = async ({ data: request }: MessageEvent<LogbookRequest>) => {
	let response: LogbookResponse;
	try {
		const method = (await logbook)[request.method] as (...args: unknown[]) => unknown;
		response = { id: request.id, ok: true, value: method(...request.args) };
	} catch (error) {
		response = {
			id: request.id,
			ok: false,
			message: error instanceof Error ? error.message : String(error)
		};
	}
	self.postMessage(response);
};
