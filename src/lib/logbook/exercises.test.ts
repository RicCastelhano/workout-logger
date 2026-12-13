import { describe, expect, it } from 'vitest';
import { openLogbook } from './logbook.ts';
import { openTestDatabase, openTestLogbook } from './test-logbook.ts';

describe('Exercises', () => {
	it('lists an Exercise after it is created', () => {
		const logbook = openTestLogbook();

		const created = logbook.createExercise({ name: 'Bench Press', movementPattern: 'Push' });

		expect(created.ok).toBe(true);
		expect(logbook.listExercises()).toMatchObject([
			{ name: 'Bench Press', movementPattern: 'Push' }
		]);
	});

	it.each(['', '   '])('rejects an Exercise without a name (%j)', (name) => {
		const logbook = openTestLogbook();

		const created = logbook.createExercise({ name, movementPattern: 'Push' });

		expect(created).toEqual({ ok: false, error: { kind: 'ExerciseNameRequired' } });
		expect(logbook.listExercises()).toEqual([]);
	});

	it.each(['Twist', 'push', ''])('rejects an invalid Movement Pattern (%j)', (movementPattern) => {
		const logbook = openTestLogbook();

		const created = logbook.createExercise({ name: 'Russian Twist', movementPattern });

		expect(created).toEqual({
			ok: false,
			error: { kind: 'InvalidMovementPattern', movementPattern }
		});
		expect(logbook.listExercises()).toEqual([]);
	});

	it('lists Exercises alphabetically, ignoring case', () => {
		const logbook = openTestLogbook();
		logbook.createExercise({ name: 'squat', movementPattern: 'Squat' });
		logbook.createExercise({ name: 'Farmer Carry', movementPattern: 'Carry' });
		logbook.createExercise({ name: 'Bench Press', movementPattern: 'Push' });

		expect(logbook.listExercises().map((exercise) => exercise.name)).toEqual([
			'Bench Press',
			'Farmer Carry',
			'squat'
		]);
	});

	it('trims spaces around the name', () => {
		const logbook = openTestLogbook();

		logbook.createExercise({ name: '  Deadlift ', movementPattern: 'Hinge' });

		expect(logbook.listExercises()).toMatchObject([{ name: 'Deadlift' }]);
	});

	it('keeps Exercises when the Logbook is opened again on the same database', () => {
		const database = openTestDatabase();
		openLogbook(database).createExercise({ name: 'Pull-up', movementPattern: 'Pull' });

		const reopened = openLogbook(database);

		expect(reopened.listExercises()).toMatchObject([{ name: 'Pull-up', movementPattern: 'Pull' }]);
	});
});
