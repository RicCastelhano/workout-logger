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
	unilateral: boolean;
	bodyweight: boolean;
	retired: boolean;
}

/** What the lifter sets on an Exercise when creating or editing it. The Movement Pattern is checked by the Logbook. */
export interface ExerciseFields {
	name: string;
	movementPattern: string;
	unilateral: boolean;
	bodyweight: boolean;
}

/** The Exercise list: active Exercises in one group per Movement Pattern, and Retired Exercises apart. */
export interface ExerciseList {
	/** All six Movement Patterns, in Session order, each with its Exercises alphabetically (possibly none). */
	active: { movementPattern: MovementPattern; exercises: Exercise[] }[];
	/** Retired Exercises, alphabetically. */
	retired: Exercise[];
}

type ExerciseRow = {
	id: number;
	name: string;
	movement_pattern: MovementPattern;
	unilateral: number;
	bodyweight: number;
	retired: number;
};

const EXERCISE_COLUMNS = 'id, name, movement_pattern, unilateral, bodyweight, retired';

const toExercise = (row: ExerciseRow): Exercise => ({
	id: row.id,
	name: row.name,
	movementPattern: row.movement_pattern,
	unilateral: row.unilateral === 1,
	bodyweight: row.bodyweight === 1,
	retired: row.retired === 1
});

/** Checks the fields every Exercise needs: a non-blank name (trimmed) and one of the six Movement Patterns. */
function validateExercise(input: {
	name: string;
	movementPattern: string;
}): Result<{ name: string; movementPattern: MovementPattern }> {
	const name = input.name.trim();
	const { movementPattern } = input;
	if (name === '') return fail({ kind: 'ExerciseNameRequired' });
	if (!isMovementPattern(movementPattern)) {
		return fail({ kind: 'InvalidMovementPattern', movementPattern });
	}
	return ok({ name, movementPattern });
}

/** The Exercise a statement returned, or `ExerciseNotFound` if it matched no row. */
const foundExercise = (row: ExerciseRow | undefined, exerciseId: number): Result<Exercise> =>
	row ? ok(toExercise(row)) : fail({ kind: 'ExerciseNotFound', exerciseId });

/**
 * Every domain rule lives behind this one interface of commands and queries.
 * Methods are plain function properties (no `this`), so they can be called by name from the worker.
 */
export interface Logbook {
	/**
	 * Creates an Exercise. The name is trimmed and required; the Movement Pattern must be one of the six.
	 * It is a Unilateral or Bodyweight Exercise only if flagged.
	 */
	createExercise: (
		input: Omit<ExerciseFields, 'unilateral' | 'bodyweight'> & Partial<ExerciseFields>
	) => Result<Exercise>;
	/** Replaces an Exercise's name, Movement Pattern and flags, under the same rules as creating one. */
	updateExercise: (input: { id: number } & ExerciseFields) => Result<Exercise>;
	/** Retires an Exercise: it stays in history but leaves the active list. Exercises are never deleted. */
	retireExercise: (exerciseId: number) => Result<Exercise>;
	/** Un-retires a Retired Exercise: it goes back into the active list under its Movement Pattern. */
	unretireExercise: (exerciseId: number) => Result<Exercise>;
	/** One Exercise, active or retired. */
	getExercise: (exerciseId: number) => Result<Exercise>;
	/** Every Exercise: active ones grouped by Movement Pattern, Retired Exercises separately. */
	listExercises: () => ExerciseList;
}

/** Migrates the database to the current schema and returns the Logbook on top of it. */
export function openLogbook(db: Database): Logbook {
	migrate(db);
	return {
		createExercise(input) {
			const valid = validateExercise(input);
			if (!valid.ok) return valid;
			const { name, movementPattern } = valid.value;
			const [row] = db.all<ExerciseRow>(
				`INSERT INTO exercise (name, movement_pattern, unilateral, bodyweight)
				VALUES (?, ?, ?, ?) RETURNING ${EXERCISE_COLUMNS}`,
				[
					name,
					movementPattern,
					Number(input.unilateral ?? false),
					Number(input.bodyweight ?? false)
				]
			);
			return ok(toExercise(row));
		},
		updateExercise(input) {
			const valid = validateExercise(input);
			if (!valid.ok) return valid;
			const { name, movementPattern } = valid.value;
			const [row] = db.all<ExerciseRow>(
				`UPDATE exercise SET name = ?, movement_pattern = ?, unilateral = ?, bodyweight = ?
				WHERE id = ? RETURNING ${EXERCISE_COLUMNS}`,
				[name, movementPattern, Number(input.unilateral), Number(input.bodyweight), input.id]
			);
			return foundExercise(row, input.id);
		},
		retireExercise(exerciseId) {
			const [row] = db.all<ExerciseRow>(
				`UPDATE exercise SET retired = 1 WHERE id = ? RETURNING ${EXERCISE_COLUMNS}`,
				[exerciseId]
			);
			return foundExercise(row, exerciseId);
		},
		unretireExercise(exerciseId) {
			const [row] = db.all<ExerciseRow>(
				`UPDATE exercise SET retired = 0 WHERE id = ? RETURNING ${EXERCISE_COLUMNS}`,
				[exerciseId]
			);
			return foundExercise(row, exerciseId);
		},
		getExercise(exerciseId) {
			const [row] = db.all<ExerciseRow>(`SELECT ${EXERCISE_COLUMNS} FROM exercise WHERE id = ?`, [
				exerciseId
			]);
			return foundExercise(row, exerciseId);
		},
		listExercises() {
			const exercises = db
				.all<ExerciseRow>(
					`SELECT ${EXERCISE_COLUMNS} FROM exercise ORDER BY name COLLATE NOCASE, id`
				)
				.map(toExercise);
			const active = exercises.filter((exercise) => !exercise.retired);
			return {
				active: MOVEMENT_PATTERNS.map((movementPattern) => ({
					movementPattern,
					exercises: active.filter((exercise) => exercise.movementPattern === movementPattern)
				})),
				retired: exercises.filter((exercise) => exercise.retired)
			};
		}
	};
}
