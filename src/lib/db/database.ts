/** A value SQLite can store and return. */
export type SqlValue = string | number | null;

/**
 * The small, synchronous database interface the Logbook depends on.
 * In the app it's the SQLite WASM connection in OPFS (inside a Web Worker);
 * in tests it's an in-memory SQLite connection.
 */
export interface Database {
	/** Runs one or more statements that return no rows. */
	exec(sql: string, params?: SqlValue[]): void;
	/** Runs a query and returns every row as an object keyed by column name. */
	all<Row extends Record<string, SqlValue>>(sql: string, params?: SqlValue[]): Row[];
	/** Runs `fn` in a transaction: commits if it returns, rolls back if it throws. */
	transaction<T>(fn: () => T): T;
}
