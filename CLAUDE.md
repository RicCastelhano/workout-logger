# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

This repository is a **Workout Logger**: a personal PWA for logging strength sessions live at the gym. It doubles as a learning project for the agentic software development flow. It has just been set up. It holds only a `README.md`, with no source code, tech stack, build tooling, or tests yet.

When code is added, update this file with:
- Build, lint, and test commands, including how to run a single test
- The high-level architecture, such as how data flows and where state and persistence live

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues (`RicCastelhano/workout-logger`) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the default label names: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
