<script lang="ts">
	import { onMount } from 'svelte';
	import { MOVEMENT_PATTERNS, type Exercise, type LogbookError } from '#lib/logbook/logbook.ts';
	import { connectLogbook } from '#lib/worker/logbook-client.ts';
	import type { LogbookClient } from '#lib/worker/protocol.ts';

	let logbook: LogbookClient | undefined;
	let exercises: Exercise[] = $state([]);
	let name = $state('');
	let movementPattern = $state<string>(MOVEMENT_PATTERNS[0]);
	let error = $state('');

	const messages: { [K in LogbookError['kind']]: string } = {
		ExerciseNameRequired: 'Give the Exercise a name.',
		InvalidMovementPattern: 'Choose a Movement Pattern.'
	};

	const describe = (e: unknown) => (e instanceof Error ? e.message : String(e));

	onMount(() => {
		logbook = connectLogbook();
		void refresh();
	});

	async function refresh() {
		try {
			exercises = (await logbook?.listExercises()) ?? [];
		} catch (e) {
			error = `Couldn't load Exercises: ${describe(e)}`;
		}
	}

	async function create(event: SubmitEvent) {
		event.preventDefault();
		if (!logbook) return;
		try {
			const result = await logbook.createExercise({ name, movementPattern });
			if (!result.ok) {
				error = messages[result.error.kind];
				return;
			}
			error = '';
			name = '';
			await refresh();
		} catch (e) {
			error = `Couldn't save the Exercise: ${describe(e)}`;
		}
	}
</script>

<svelte:head>
	<title>Exercises · Workout Logger</title>
</svelte:head>

<main>
	<h1>Exercises</h1>

	<form onsubmit={create}>
		<label>
			Name
			<input bind:value={name} autocomplete="off" />
		</label>
		<label>
			Movement Pattern
			<select bind:value={movementPattern}>
				{#each MOVEMENT_PATTERNS as pattern (pattern)}
					<option value={pattern}>{pattern}</option>
				{/each}
			</select>
		</label>
		<button type="submit">Add Exercise</button>
		{#if error}<p role="alert">{error}</p>{/if}
	</form>

	{#if exercises.length === 0}
		<p>No Exercises yet.</p>
	{:else}
		<ul>
			{#each exercises as exercise (exercise.id)}
				<li>{exercise.name} <small>{exercise.movementPattern}</small></li>
			{/each}
		</ul>
	{/if}
</main>

<style>
	main {
		font-family: system-ui, sans-serif;
		max-width: 32rem;
		margin: 0 auto;
		padding: max(1rem, env(safe-area-inset-top)) 1rem 1rem;
	}
	form {
		display: grid;
		gap: 0.75rem;
	}
	label {
		display: grid;
		gap: 0.25rem;
	}
	input,
	select,
	button {
		font: inherit;
		padding: 0.6rem;
	}
	small {
		color: #666;
	}
</style>
