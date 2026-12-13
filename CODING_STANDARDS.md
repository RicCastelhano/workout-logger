# Coding standards

Judgement calls the reviewer enforces on every diff. Anything a tool can check lives in ESLint, Prettier, `svelte-check` or CI, not here. The architecture and conventions in `CLAUDE.md` apply as well.

## Pages

- A page renders what the Logbook returns. Finding, filtering or deciding something about domain data is a Logbook query, even a lookup by id. A page that searches a list itself is missing a query.
- A page maps each `LogbookError` kind to a message through `logbookErrorMessages`. It never builds its own domain error.

## Logbook

- A group of fields that travels together through commands, queries and pages gets one named type (e.g. `ExerciseFields`), shared by all of them.
- A command or query that takes an id returns a typed `Result` with a not-found error when the id matches nothing.

## Tests

- Tests go through the Logbook's public interface on a real in-memory database (`openTestLogbook()`). Set up state only through Logbook commands. Assert only on query results or typed errors. Leave the database unmocked, and leave SQL and internal helpers to be covered through the interface.
- Name each test as a behaviour in domain language from `GLOSSARY.md` (e.g. "moves a Retired Exercise out of its Movement Pattern into the Retired Exercises").
- A failed setup step throws (`if (!created.ok) throw new Error('setup failed')`), so a broken setup fails loudly.
- Each assertion checks one state. A test that changes a value twice asserts after the change it is named for.
