import { describe, expect, it } from 'vitest';
import { openLogbook, type Logbook } from './logbook.ts';
import { openTestDatabase, openTestLogbook } from './test-logbook.ts';

/** Every active Exercise, in the order the Exercise list shows them. */
const activeExercises = (logbook: Logbook) =>
	logbook.listExercises().active.flatMap((group) => group.exercises);

describe('Exercises', () => {
	it('lists an Exercise after it is created', () => {
		const logbook = openTestLogbook();

		const created = logbook.createExercise({ name: 'Bench Press', movementPattern: 'Push' });

		expect(created.ok).toBe(true);
		expect(activeExercises(logbook)).toMatchObject([
			{ name: 'Bench Press', movementPattern: 'Push' }
		]);
	});

	it.each(['', '   '])('rejects an Exercise without a name (%j)', (name) => {
		const logbook = openTestLogbook();

		const created = logbook.createExercise({ name, movementPattern: 'Push' });

		expect(created).toEqual({ ok: false, error: { kind: 'ExerciseNameRequired' } });
		expect(activeExercises(logbook)).toEqual([]);
	});

	it.each(['Twist', 'push', ''])('rejects an invalid Movement Pattern (%j)', (movementPattern) => {
		const logbook = openTestLogbook();

		const created = logbook.createExercise({ name: 'Russian Twist', movementPattern });

		expect(created).toEqual({
			ok: false,
			error: { kind: 'InvalidMovementPattern', movementPattern }
		});
		expect(activeExercises(logbook)).toEqual([]);
	});

	it('groups the Exercise list by Movement Pattern, in Session order', () => {
		const logbook = openTestLogbook();
		logbook.createExercise({ name: 'Farmer Carry', movementPattern: 'Carry' });
		logbook.createExercise({ name: 'Goblet Squat', movementPattern: 'Squat' });
		logbook.createExercise({ name: 'Bench Press', movementPattern: 'Push' });
		logbook.createExercise({ name: 'Push-Up', movementPattern: 'Push' });

		const groups = logbook.listExercises().active.map((group) => ({
			movementPattern: group.movementPattern,
			names: group.exercises.map((exercise) => exercise.name)
		}));

		expect(groups).toEqual([
			{ movementPattern: 'Push', names: ['Bench Press', 'Push-Up'] },
			{ movementPattern: 'Pull', names: [] },
			{ movementPattern: 'Hinge', names: [] },
			{ movementPattern: 'Squat', names: ['Goblet Squat'] },
			{ movementPattern: 'Lunge', names: [] },
			{ movementPattern: 'Carry', names: ['Farmer Carry'] }
		]);
	});

	it('lists the Exercises of a Movement Pattern alphabetically, ignoring case', () => {
		const logbook = openTestLogbook();
		logbook.createExercise({ name: 'squat', movementPattern: 'Squat' });
		logbook.createExercise({ name: 'Front Squat', movementPattern: 'Squat' });
		logbook.createExercise({ name: 'Box Squat', movementPattern: 'Squat' });

		expect(activeExercises(logbook).map((exercise) => exercise.name)).toEqual([
			'Box Squat',
			'Front Squat',
			'squat'
		]);
	});

	it('trims spaces around the name', () => {
		const logbook = openTestLogbook();

		logbook.createExercise({ name: '  Deadlift ', movementPattern: 'Hinge' });

		expect(activeExercises(logbook)).toMatchObject([{ name: 'Deadlift' }]);
	});

	it('creates an Exercise as neither Unilateral nor Bodyweight unless flagged', () => {
		const logbook = openTestLogbook();

		logbook.createExercise({ name: 'Bench Press', movementPattern: 'Push' });
		logbook.createExercise({
			name: 'Single-Arm Push-Up',
			movementPattern: 'Push',
			unilateral: true,
			bodyweight: true
		});

		expect(activeExercises(logbook)).toMatchObject([
			{ name: 'Bench Press', unilateral: false, bodyweight: false, retired: false },
			{ name: 'Single-Arm Push-Up', unilateral: true, bodyweight: true, retired: false }
		]);
	});

	it('keeps Exercises when the Logbook is opened again on the same database', () => {
		const database = openTestDatabase();
		openLogbook(database).createExercise({ name: 'Pull-up', movementPattern: 'Pull' });

		const reopened = openLogbook(database);

		expect(activeExercises(reopened)).toMatchObject([{ name: 'Pull-up', movementPattern: 'Pull' }]);
	});

	describe('getting one Exercise', () => {
		it('gets an Exercise by its id, even when it is retired', () => {
			const logbook = openTestLogbook();
			const created = logbook.createExercise({
				name: 'Suitcase Carry',
				movementPattern: 'Carry',
				unilateral: true
			});
			if (!created.ok) throw new Error('setup failed');
			logbook.retireExercise(created.value.id);

			expect(logbook.getExercise(created.value.id)).toEqual({
				ok: true,
				value: {
					id: created.value.id,
					name: 'Suitcase Carry',
					movementPattern: 'Carry',
					unilateral: true,
					bodyweight: false,
					retired: true
				}
			});
		});

		it('rejects an Exercise that does not exist', () => {
			const logbook = openTestLogbook();

			expect(logbook.getExercise(7)).toEqual({
				ok: false,
				error: { kind: 'ExerciseNotFound', exerciseId: 7 }
			});
		});
	});

	describe('updating an Exercise', () => {
		const createBenchPress = (logbook: Logbook) => {
			const created = logbook.createExercise({ name: 'Bench Press', movementPattern: 'Push' });
			if (!created.ok) throw new Error('setup failed');
			return created.value;
		};

		it('renames an Exercise', () => {
			const logbook = openTestLogbook();
			const exercise = createBenchPress(logbook);

			const updated = logbook.updateExercise({ ...exercise, name: ' Flat Bench Press ' });

			expect(updated).toMatchObject({ ok: true, value: { name: 'Flat Bench Press' } });
			expect(activeExercises(logbook)).toMatchObject([
				{ id: exercise.id, name: 'Flat Bench Press', movementPattern: 'Push' }
			]);
		});

		it('changes the Movement Pattern of an Exercise and flags it Unilateral and Bodyweight', () => {
			const logbook = openTestLogbook();
			const exercise = createBenchPress(logbook);

			logbook.updateExercise({
				...exercise,
				name: 'Single-Arm Pull-Up',
				movementPattern: 'Pull',
				unilateral: true,
				bodyweight: true
			});

			expect(activeExercises(logbook)).toMatchObject([
				{ name: 'Single-Arm Pull-Up', movementPattern: 'Pull', unilateral: true, bodyweight: true }
			]);
		});

		it('clears the Unilateral and Bodyweight flags of an Exercise', () => {
			const logbook = openTestLogbook();
			const created = logbook.createExercise({
				name: 'Single-Arm Push-Up',
				movementPattern: 'Push',
				unilateral: true,
				bodyweight: true
			});
			if (!created.ok) throw new Error('setup failed');

			logbook.updateExercise({ ...created.value, unilateral: false, bodyweight: false });

			expect(activeExercises(logbook)).toMatchObject([{ unilateral: false, bodyweight: false }]);
		});

		it.each(['', '  '])('rejects a rename without a name (%j)', (name) => {
			const logbook = openTestLogbook();
			const exercise = createBenchPress(logbook);

			const updated = logbook.updateExercise({ ...exercise, name });

			expect(updated).toEqual({ ok: false, error: { kind: 'ExerciseNameRequired' } });
			expect(activeExercises(logbook)).toMatchObject([{ name: 'Bench Press' }]);
		});

		it('rejects an invalid Movement Pattern', () => {
			const logbook = openTestLogbook();
			const exercise = createBenchPress(logbook);

			const updated = logbook.updateExercise({ ...exercise, movementPattern: 'Twist' });

			expect(updated).toEqual({
				ok: false,
				error: { kind: 'InvalidMovementPattern', movementPattern: 'Twist' }
			});
			expect(activeExercises(logbook)).toMatchObject([{ movementPattern: 'Push' }]);
		});

		it('rejects an Exercise that does not exist', () => {
			const logbook = openTestLogbook();
			const exercise = createBenchPress(logbook);

			const updated = logbook.updateExercise({ ...exercise, id: exercise.id + 1 });

			expect(updated).toEqual({
				ok: false,
				error: { kind: 'ExerciseNotFound', exerciseId: exercise.id + 1 }
			});
		});
	});

	describe('retiring an Exercise', () => {
		it('moves a Retired Exercise out of its Movement Pattern into the Retired Exercises', () => {
			const logbook = openTestLogbook();
			logbook.createExercise({ name: 'Bench Press', movementPattern: 'Push' });
			const pushUp = logbook.createExercise({ name: 'Push-Up', movementPattern: 'Push' });
			if (!pushUp.ok) throw new Error('setup failed');

			const retired = logbook.retireExercise(pushUp.value.id);

			expect(retired).toMatchObject({ ok: true, value: { name: 'Push-Up', retired: true } });
			expect(activeExercises(logbook)).toMatchObject([{ name: 'Bench Press' }]);
			expect(logbook.listExercises().retired).toMatchObject([
				{ name: 'Push-Up', movementPattern: 'Push', retired: true }
			]);
		});

		it('lists Retired Exercises alphabetically, ignoring case', () => {
			const logbook = openTestLogbook();
			for (const name of ['trap Bar Carry', 'Farmer Carry', 'Suitcase Carry']) {
				const created = logbook.createExercise({ name, movementPattern: 'Carry' });
				if (!created.ok) throw new Error('setup failed');
				logbook.retireExercise(created.value.id);
			}

			expect(logbook.listExercises().retired.map((exercise) => exercise.name)).toEqual([
				'Farmer Carry',
				'Suitcase Carry',
				'trap Bar Carry'
			]);
		});

		it('keeps a Retired Exercise retired when it is renamed', () => {
			const logbook = openTestLogbook();
			const created = logbook.createExercise({ name: 'Push-Up', movementPattern: 'Push' });
			if (!created.ok) throw new Error('setup failed');
			logbook.retireExercise(created.value.id);

			logbook.updateExercise({ ...created.value, name: 'Push-Up (old)' });

			expect(activeExercises(logbook)).toEqual([]);
			expect(logbook.listExercises().retired).toMatchObject([{ name: 'Push-Up (old)' }]);
		});

		it('rejects retiring an Exercise that does not exist', () => {
			const logbook = openTestLogbook();

			expect(logbook.retireExercise(42)).toEqual({
				ok: false,
				error: { kind: 'ExerciseNotFound', exerciseId: 42 }
			});
		});
	});

	describe('un-retiring an Exercise', () => {
		it('puts an un-retired Exercise back into its Movement Pattern', () => {
			const logbook = openTestLogbook();
			const created = logbook.createExercise({ name: 'Push-Up', movementPattern: 'Push' });
			if (!created.ok) throw new Error('setup failed');
			logbook.retireExercise(created.value.id);

			const unretired = logbook.unretireExercise(created.value.id);

			expect(unretired).toMatchObject({ ok: true, value: { name: 'Push-Up', retired: false } });
			expect(activeExercises(logbook)).toMatchObject([
				{ name: 'Push-Up', movementPattern: 'Push' }
			]);
			expect(logbook.listExercises().retired).toEqual([]);
		});

		it('rejects un-retiring an Exercise that does not exist', () => {
			const logbook = openTestLogbook();

			expect(logbook.unretireExercise(42)).toEqual({
				ok: false,
				error: { kind: 'ExerciseNotFound', exerciseId: 42 }
			});
		});
	});
});
