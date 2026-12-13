import type { Logbook } from '#lib/logbook/logbook.ts';
import type { LogbookClient, LogbookResponse } from './protocol.ts';

/**
 * Starts the database worker and returns an async proxy to the Logbook running inside it.
 * Not exported: pages go through `getLogbook()`, so the app never opens a second connection.
 */
function connectLogbook(): LogbookClient {
	const worker = new Worker(new URL('./logbook.worker.ts', import.meta.url), { type: 'module' });
	const pending = new Map<
		number,
		{ resolve: (value: unknown) => void; reject: (e: Error) => void }
	>();
	let nextId = 1;

	worker.onmessage = ({ data: response }: MessageEvent<LogbookResponse>) => {
		const pendingCall = pending.get(response.id);
		pending.delete(response.id);
		if (response.status === 'returned') pendingCall?.resolve(response.value);
		else pendingCall?.reject(new Error(response.message));
	};
	worker.onerror = (event) => {
		const error = new Error(`Database worker failed: ${event.message}`);
		for (const pendingCall of pending.values()) pendingCall.reject(error);
		pending.clear();
	};

	const callMethod =
		(method: keyof Logbook) =>
		(...args: unknown[]) =>
			new Promise((resolve, reject) => {
				const id = nextId++;
				pending.set(id, { resolve, reject });
				worker.postMessage({ id, method, args });
			});

	// Typed as a record of every Logbook method, so a method missing here fails the typecheck.
	const client: Record<keyof Logbook, unknown> = {
		createExercise: callMethod('createExercise'),
		updateExercise: callMethod('updateExercise'),
		retireExercise: callMethod('retireExercise'),
		unretireExercise: callMethod('unretireExercise'),
		getExercise: callMethod('getExercise'),
		listExercises: callMethod('listExercises')
	};
	return client as LogbookClient;
}

let shared: LogbookClient | undefined;

/**
 * The app's one Logbook connection, started on first use and shared by every page.
 * The OPFS pool allows a single connection, so pages must not start their own worker.
 */
export function getLogbook(): LogbookClient {
	shared ??= connectLogbook();
	return shared;
}
