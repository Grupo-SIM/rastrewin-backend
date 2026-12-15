# Agent Guidelines

> Single source of truth for every coding agent (Codex, Claude Code, others). Backend (API) of Rastrewin: NestJS + Prisma on PostgreSQL, single package, Bun as package manager. The frontend, the track and the VSL live in the `rastrewin` repository (`../rastrewin`).

## Read first

- [`docs/engineering-rules.md`](docs/engineering-rules.md): stack, boot, environment and deploy invariants.
- Product rules (raffles, simulated counters, plans, customer deletion, SimIntPay and track relay) are in `../rastrewin/docs/business-rules.md` and `../rastrewin/docs/development/simintpay.md`; they cite `backend/…` paths, which now are `src/…`, `prisma/…` here.

## Local boundary (local sessions)

Never perform an action whose effect leaves the machine unless the user explicitly asks for that specific action: `git push`, PRs, tags; `prisma db push`, seeds or any command against a remote/shared database; triggering CI/CD or deploys; publishing images. Local edits, builds and commits are fine.

## Commits

- Commit after each completed task with the local Git user as author and `-c commit.gpgsign=false`, plus `-m "Co-authored-by: <Agent> <agent-email>"` (Claude → `Claude <noreply@anthropic.com>`, Codex → `Codex <noreply@openai.com>`). Never set the agent as author or override `user.name`/`user.email`.
- Conventional Commits scoped `feat(backend)`, `fix(backend)`, `docs`, `chore`. Atomic commits.
- Validation is hook-driven (Lefthook: `scripts/validate-staged.ts` runs `check-types` and `build`, then Biome and `bun fmt`). Do not run them by hand before committing and never bypass with `--no-verify` or `LEFTHOOK=0`; fix failures at the root cause.
- Never amend or rewrite a commit already pushed.

## Structure

`src/` (Nest modules: `admin`, `auth`, `payments`, `raffles`, …), `prisma/schema.prisma` (no migrations: `db push` on boot), `scripts/`. File names follow the existing ones; avoid unrelated renames. `bun.lock` is the only lockfile; never use npm.

## Tests

There is no test suite and none should be added without asking. Never name a folder `__tests__` or any `__…__` form.
