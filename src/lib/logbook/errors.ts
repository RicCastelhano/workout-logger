/**
 * Typed errors for broken domain rules. Commands return them in a `Result`
 * instead of throwing, so they stay plain data that can cross the worker boundary.
 */
export type LogbookError =
	| { kind: 'ExerciseNameRequired' }
	| { kind: 'InvalidMovementPattern'; movementPattern: string }
	| { kind: 'ExerciseNotFound'; exerciseId: number };

export type Result<T> = { ok: true; value: T } | { ok: false; error: LogbookError };

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });
export const fail = <T = never>(error: LogbookError): Result<T> => ({ ok: false, error });
