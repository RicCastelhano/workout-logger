import type { Database } from '#lib/db/database.ts';
import { migrate } from '#lib/db/migrations.ts';
import { fail, ok, type Result } from './errors.ts';

export type { LogbookError, Result } from './errors.ts';

/** The six Movement Patterns, in the order a Session works through its Slots. */
export const MOVEMENT_PATTERNS = ['Push', 'Pull', 'Hinge', 'Squat', 'Lunge', 'Carry'] as const;
export type MovementPattern = (typeof MOVEMENT_PATTERNS)[number];

const isMovementPattern = (value: string): value is MovementPattern =>
	(MOVEMENT_PATTERNS as readonly string[]).includes(value);

export interface Exercise {
	id: number;
	name: string;
	movementPattern: MovementPattern;
}

/**
 * Every domain rule lives behind this one interface of commands and queries.
 * Methods are plain function properties (no `this`), so they can be called by name from the worker.
 */
export interface Logbook {
	/** Creates an Exercise. The name is trimmed and required; the Movement Pattern must be one of the six. */
	createExercise: (input: { name: string; movementPattern: string }) => Result<Exercise>;
	/** All Exercises, alphabetically by name. */
	listExercises: () => Exercise[];
}

/** Migrates the database to the current schema and returns the Logbook on top of it. */
export function openLogbook(db: Database): Logbook {
	migrate(db);
	return {
		createExercise(input) {
			const name = input.name.trim();
			const { movementPattern } = input;
			if (name === '') return fail({ kind: 'ExerciseNameRequired' });
			if (!isMovementPattern(movementPattern)) {
				return fail({ kind: 'InvalidMovementPattern', movementPattern });
			}
			const [row] = db.all<{ id: number }>(
				'INSERT INTO exercise (name, movement_pattern) VALUES (?, ?) RETURNING id',
				[name, movementPattern]
			);
			return ok({ id: row.id, name, movementPattern });
		},
		listExercises() {
			return db
				.all<{ id: number; name: string; movement_pattern: MovementPattern }>(
					'SELECT id, name, movement_pattern FROM exercise ORDER BY name COLLATE NOCASE, id'
				)
				.map((row) => ({ id: row.id, name: row.name, movementPattern: row.movement_pattern }));
		}
	};
}
