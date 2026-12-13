<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { errorMessage } from '#lib/error-message.ts';
	import type { Exercise, ExerciseList } from '#lib/logbook/logbook.ts';
	import { getLogbook } from '#lib/worker/logbook-client.ts';

	let list: ExerciseList | undefined = $state();
	let error = $state('');

	const isEmpty = $derived(
		list !== undefined &&
			list.retired.length === 0 &&
			list.active.every((group) => group.exercises.length === 0)
	);

	onMount(async () => {
		try {
			list = await getLogbook().listExercises();
		} catch (e) {
			error = `Couldn't load Exercises: ${errorMessage(e)}`;
		}
	});
</script>

<svelte:head>
	<title>Exercises · Workout Logger</title>
</svelte:head>

{#snippet exerciseItem(exercise: Exercise)}
	<li>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the path is resolved; the rule can't see past the query string -->
		<a href={`${resolve('/exercise')}?id=${exercise.id}`}>
			<span>{exercise.name}</span>
			{#if exercise.bodyweight}<span class="pill" title="Bodyweight Exercise">BW</span>{/if}
			{#if exercise.unilateral}<span class="pill" title="Unilateral Exercise">1-side</span>{/if}
		</a>
	</li>
{/snippet}

<main>
	<header>
		<h1>Exercises</h1>
		<a class="add" href={resolve('/exercise')}>+ Add</a>
	</header>

	{#if error}<p role="alert">{error}</p>{/if}

	{#if isEmpty}
		<p>No Exercises yet.</p>
	{:else if list}
		{#each list.active as group (group.movementPattern)}
			{#if group.exercises.length > 0}
				<section>
					<h2>{group.movementPattern}</h2>
					<ul>
						{#each group.exercises as exercise (exercise.id)}
							{@render exerciseItem(exercise)}
						{/each}
					</ul>
				</section>
			{/if}
		{/each}

		{#if list.retired.length > 0}
			<details>
				<summary>
					Show {list.retired.length} Retired {list.retired.length === 1 ? 'Exercise' : 'Exercises'}
				</summary>
				<ul>
					{#each list.retired as exercise (exercise.id)}
						{@render exerciseItem(exercise)}
					{/each}
				</ul>
			</details>
		{/if}
	{/if}
</main>

<style>
	main {
		font-family: system-ui, sans-serif;
		max-width: 32rem;
		margin: 0 auto;
		padding: max(1rem, env(safe-area-inset-top)) 1rem 1rem;
	}
	header {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
	}
	.add {
		font-size: 1.1rem;
		padding: 0.6rem 0;
	}
	h2 {
		font-size: 0.85rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: #666;
		margin: 1.25rem 0 0.25rem;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li a {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 0;
		border-bottom: 1px solid #ddd;
		color: inherit;
		text-decoration: none;
	}
	.pill {
		font-size: 0.75rem;
		padding: 0.1rem 0.4rem;
		border: 1px solid #999;
		border-radius: 999px;
		color: #555;
	}
	details {
		margin-top: 1.5rem;
	}
	summary {
		color: #666;
		text-align: center;
		padding: 0.6rem;
	}
</style>
