import type { Database } from './database.ts';

/**
 * Versioned schema migrations, shared by the app and the tests.
 * Append new migrations; never edit or reorder ones that have shipped.
 * Migration N (1-based) brings the schema to version N, stored in `PRAGMA user_version`.
 */
const migrations: readonly string[] = [
	// 1: Exercises
	`CREATE TABLE exercise (
		id INTEGER PRIMARY KEY,
		name TEXT NOT NULL CHECK (trim(name) <> ''),
		movement_pattern TEXT NOT NULL
			CHECK (movement_pattern IN ('Push', 'Pull', 'Hinge', 'Squat', 'Lunge', 'Carry'))
	)`,
	// 2: Unilateral, Bodyweight and Retired Exercises
	`ALTER TABLE exercise ADD COLUMN unilateral INTEGER NOT NULL DEFAULT 0 CHECK (unilateral IN (0, 1));
	ALTER TABLE exercise ADD COLUMN bodyweight INTEGER NOT NULL DEFAULT 0 CHECK (bodyweight IN (0, 1));
	ALTER TABLE exercise ADD COLUMN retired INTEGER NOT NULL DEFAULT 0 CHECK (retired IN (0, 1));`
];

/** The schema version the code expects, e.g. recorded in JSON backups. */
export const SCHEMA_VERSION = migrations.length;

/** Brings the database up to `SCHEMA_VERSION`, applying each pending migration in its own transaction. */
export function migrate(db: Database): void {
	const [{ user_version: current }] = db.all<{ user_version: number }>('PRAGMA user_version');
	if (current > SCHEMA_VERSION) {
		throw new Error(
			`Database schema version ${current} is newer than this app supports (${SCHEMA_VERSION}).`
		);
	}
	for (let version = current + 1; version <= SCHEMA_VERSION; version++) {
		db.transaction(() => {
			db.exec(migrations[version - 1]);
			db.exec(`PRAGMA user_version = ${version}`);
		});
	}
}
