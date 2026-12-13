/// <reference lib="webworker" />
// The database worker (ADR-0001): owns the only SQLite connection, persisted in OPFS
// through the `opfs-sahpool` VFS, and runs the Logbook on it. The page talks to it by messages.
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import { errorMessage } from '#lib/error-message.ts';
import { wrapSqliteWasm } from '#lib/db/sqlite-wasm-database.ts';
import { openLogbook, type Logbook } from '#lib/logbook/logbook.ts';
import type { LogbookRequest, LogbookResponse } from './protocol.ts';

const DB_FILE = '/workout-logger.sqlite3';

async function openLogbookInOpfs(): Promise<Logbook> {
	const sqlite3 = await sqlite3InitModule();
	const pool = await sqlite3.installOpfsSAHPoolVfs({ name: 'opfs-sahpool' });
	return openLogbook(wrapSqliteWasm(new pool.OpfsSAHPoolDb(DB_FILE)));
}

const logbook = openLogbookInOpfs();

self.onmessage = async ({ data: request }: MessageEvent<LogbookRequest>) => {
	let response: LogbookResponse;
	try {
		const method = (await logbook)[request.method] as (...args: unknown[]) => unknown;
		response = { id: request.id, status: 'returned', value: method(...request.args) };
	} catch (error) {
		response = { id: request.id, status: 'threw', message: errorMessage(error) };
	}
	self.postMessage(response);
};
