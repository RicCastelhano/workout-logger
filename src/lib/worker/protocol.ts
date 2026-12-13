import type { Logbook } from '#lib/logbook/logbook.ts';

/** A Logbook method call sent from the page to the database worker. */
export type LogbookRequest = {
	[M in keyof Logbook]: { id: number; method: M; args: Parameters<Logbook[M]> };
}[keyof Logbook];

/**
 * The worker's reply. Broken domain rules are already plain data inside `value`
 * (a `Result`); `ok: false` here means something unexpected went wrong.
 */
export type LogbookResponse =
	{ id: number; ok: true; value: unknown } | { id: number; ok: false; message: string };

/** The Logbook as seen from the page: the same interface, but every call is async. */
export type LogbookClient = {
	[M in keyof Logbook]: (...args: Parameters<Logbook[M]>) => Promise<ReturnType<Logbook[M]>>;
};
