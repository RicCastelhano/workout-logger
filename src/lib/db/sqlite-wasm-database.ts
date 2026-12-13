import type { Database as SqliteWasmDb } from '@sqlite.org/sqlite-wasm';
import type { Database, SqlValue } from './database.ts';

/** Adapts an open `@sqlite.org/sqlite-wasm` connection to the Logbook's `Database`. */
export function wrapSqliteWasm(db: SqliteWasmDb): Database {
	return {
		exec(sql, params) {
			db.exec({ sql, bind: params });
		},
		all<Row extends Record<string, SqlValue>>(sql: string, params?: SqlValue[]) {
			return db.selectObjects(sql, params) as Row[];
		},
		transaction(fn) {
			return db.transaction(fn);
		}
	};
}
