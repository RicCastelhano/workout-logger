<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { errorMessage } from '#lib/error-message.ts';
	import { logbookErrorMessages } from '#lib/logbook-error-messages.ts';
	import {
		MOVEMENT_PATTERNS,
		type Exercise,
		type ExerciseFields,
		type Result
	} from '#lib/logbook/logbook.ts';
	import { getLogbook } from '#lib/worker/logbook-client.ts';

	// No `id` in the URL means a new Exercise.
	const idParam = page.url.searchParams.get('id');
	const exerciseId = idParam === null ? undefined : Number(idParam);

	let exercise: Exercise | undefined = $state();
	let loading = $state(exerciseId !== undefined);
	let fields: ExerciseFields = $state({
		name: '',
		movementPattern: MOVEMENT_PATTERNS[0],
		unilateral: false,
		bodyweight: false
	});
	let error = $state('');

	onMount(async () => {
		if (exerciseId === undefined) return;
		try {
			const result = await getLogbook().getExercise(exerciseId);
			if (result.ok) {
				exercise = result.value;
				const { name, movementPattern, unilateral, bodyweight } = exercise;
				fields = { name, movementPattern, unilateral, bodyweight };
			} else {
				error = logbookErrorMessages[result.error.kind];
			}
		} catch (e) {
			error = `Couldn't load the Exercise: ${errorMessage(e)}`;
		} finally {
			loading = false;
		}
	});

	/** Runs a Logbook command and goes back to the Exercise list if it worked. */
	async function run(command: () => Promise<Result<Exercise>>, failure: string) {
		try {
			const result = await command();
			if (!result.ok) {
				error = logbookErrorMessages[result.error.kind];
				return;
			}
			await goto(resolve('/'));
		} catch (e) {
			error = `${failure}: ${errorMessage(e)}`;
		}
	}

	function save(event: SubmitEvent) {
		event.preventDefault();
		void run(
			() =>
				exercise
					? getLogbook().updateExercise({ id: exercise.id, ...fields })
					: getLogbook().createExercise(fields),
			"Couldn't save the Exercise"
		);
	}

	function retire() {
		if (!exercise) return;
		const { id } = exercise;
		if (!confirm(`Retire ${exercise.name}? It stays in your history.`)) return;
		void run(() => getLogbook().retireExercise(id), "Couldn't retire the Exercise");
	}

	function unretire() {
		if (!exercise) return;
		const { id } = exercise;
		void run(() => getLogbook().unretireExercise(id), "Couldn't un-retire the Exercise");
	}
</script>

<svelte:head>
	<title>{exerciseId === undefined ? 'New Exercise' : 'Edit Exercise'} · Workout Logger</title>
</svelte:head>

<main>
	<a class="back" href={resolve('/')}>‹ Exercises</a>
	<h1>{exerciseId === undefined ? 'New Exercise' : 'Edit Exercise'}</h1>

	{#if loading}
		<p>Loading…</p>
	{:else if exerciseId === undefined || exercise}
		<form onsubmit={save}>
			<label class="field">
				Name
				<input bind:value={fields.name} autocomplete="off" />
			</label>
			<label class="field">
				Movement Pattern
				<select bind:value={fields.movementPattern}>
					{#each MOVEMENT_PATTERNS as pattern (pattern)}
						<option value={pattern}>{pattern}</option>
					{/each}
				</select>
			</label>
			<label class="check">
				<input type="checkbox" bind:checked={fields.bodyweight} />
				Bodyweight Exercise
			</label>
			<label class="check">
				<input type="checkbox" bind:checked={fields.unilateral} />
				Unilateral Exercise
			</label>
			<button type="submit">{exercise ? 'Save' : 'Add Exercise'}</button>
			{#if error}<p role="alert">{error}</p>{/if}
		</form>

		{#if exercise && !exercise.retired}
			<section class="retire">
				<h2>Retire</h2>
				<p>
					Hides it from new Session Templates. It stays in your history. Exercises can't be deleted.
				</p>
				<button type="button" class="danger" onclick={retire}>Retire Exercise</button>
			</section>
		{:else if exercise}
			<section class="retire">
				<h2>Retired</h2>
				<p>This is a Retired Exercise. Un-retire it to use it in new Session Templates again.</p>
				<button type="button" onclick={unretire}>Un-retire Exercise</button>
			</section>
		{/if}
	{:else}
		<p role="alert">{error}</p>
	{/if}
</main>

<style>
	main {
		font-family: system-ui, sans-serif;
		max-width: 32rem;
		margin: 0 auto;
		padding: max(1rem, env(safe-area-inset-top)) 1rem 1rem;
	}
	.back {
		display: inline-block;
		padding: 0.6rem 0;
	}
	form {
		display: grid;
		gap: 0.75rem;
	}
	.field {
		display: grid;
		gap: 0.25rem;
	}
	.check {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.25rem 0;
	}
	.check input {
		width: 1.25rem;
		height: 1.25rem;
	}
	input:not([type='checkbox']),
	select,
	button {
		font: inherit;
		padding: 0.6rem;
	}
	.retire {
		margin-top: 2rem;
		padding-top: 1rem;
		border-top: 1px solid #ddd;
	}
	.retire h2 {
		font-size: 1rem;
		margin: 0;
	}
	.retire p {
		color: #666;
		font-size: 0.9rem;
	}
	.danger {
		color: #b00020;
		border-color: #b00020;
	}
</style>
