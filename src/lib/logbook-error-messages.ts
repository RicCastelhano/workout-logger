import type { LogbookError } from '#lib/logbook/logbook.ts';

/** What to tell the lifter when a Logbook command breaks a domain rule. */
export const logbookErrorMessages: { [K in LogbookError['kind']]: string } = {
	ExerciseNameRequired: 'Give the Exercise a name.',
	InvalidMovementPattern: 'Choose a Movement Pattern.',
	ExerciseNotFound: "This Exercise doesn't exist."
};
