# Phase 00 — Verification

| Field | Value |
|---|---|
| Phase | 00 Repository & development environment |
| Date | 2026-12-18 |
| Branch | `claude/happy-feynman-8xmcx5` |
| Environment | Linux container, Node 26.15.1, pnpm 10.34.10, Docker CLI present but **no Docker daemon** |

## Acceptance criteria

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | `pnpm install --frozen-lockfile && pnpm verify` exits 0 on a clean clone | **Pass** | Fresh `git clone` → install → verify: exit 0. 34 tests passed, 0 type errors, Prettier clean, ESLint clean, depcruise "no dependency violations (24 modules, 28 dependencies)", `check:safety passed`. |
| 2 | Adding `Math.random()` to an engine file makes lint fail | **Pass** | Appended `export const x = Math.random();` to `apps/engine/src/main.ts` → `eslint` exit 1 (`no-restricted-properties`). Reverted. |
| 3 | Adding `connection.sendTransaction(` under `apps/` makes `check:safety` fail | **Pass** | Appended to `apps/engine/src/main.ts` → exit 1 (`[send-transaction]`). Reverted. |
| 4 | CI runs on push and passes | **Pass** | Commit `c65ecfe`: jobs `verify` and `secrets` both succeeded on GitHub Actions (PR #1). The first run (`65ad905`) failed only in `secrets`, from the gitleaks-action range bug (deviation 12). `actionlint` reports no findings. |
| 5 | No application logic yet | **Pass** | Packages export only `VERSION`; engine `main.ts` exports only `VERSION`. |

## Tests added (all written before their implementation)

| Task | Test file | What it proves |
|---|---|---|
| 00.1 | `packages/*/src/__tests__/smoke.test.ts`, `apps/engine/src/__tests__/smoke.test.ts` | Workspace packages resolve and export `VERSION` (failed first: no `index.ts`). |
| 00.2 | `packages/core/src/__tests__/strict.test-d.ts` | `noUncheckedIndexedAccess` is on. Checked by toggling the flag off: 2 type tests fail. |
| 00.4 | `scripts/__tests__/eslint-rules.test.ts` | 14 cases: Date.now, new Date, Math.random, parseFloat, Number.parseFloat, it/describe.skip, banned imports (@solana/web3.js, bip39, ed25519-hd-key, tweetnacl), dangerouslySetInnerHTML; SystemClock allowlist; clean code passes. |
| 00.5 | `scripts/__tests__/check-safety.test.ts` | One violation per banned fixture (11 files), file:line reporting, clean fixture, allowlist. |
| 00.6 | `scripts/__tests__/depcruise-rules.test.ts` | domain → pg forbidden, deep cross-module import forbidden, public index import allowed, dashboard → engine forbidden. |
| 00.7 | `scripts/__tests__/check-config-immutability.test.ts` | Modify/delete/rename of `config/strategies/**` fails; additions pass; other paths ignored. |

## Deviations from the phase document (minor, tooling-level)

1. **Node 26 instead of the expected 24.** The docs said "active LTS, expected 24.x". As of 2026-12 the active LTS is 26 (Lithium). `.nvmrc` = 26.15.1; [docs/04](../../docs/04-technical-spec.md) updated.
2. **No corepack.** Node 25+ no longer bundles corepack. pnpm is installed with `npm i -g pnpm@10.34.10` locally; CI uses `pnpm/action-setup` reading `packageManager`. [docs/24](../../docs/24-development-environment.md), [docs/25](../../docs/25-infrastructure-deployment.md), [DEVELOPMENT.md](../../DEVELOPMENT.md) updated.
3. **TypeScript 6.0.3, not 7.x.** typescript-eslint 8.76 supports TypeScript < 6.1.
4. **`vitest.config.ts` instead of `vitest.workspace.ts`.** Vitest 5 configures everything from the root config. Integration tests (`*.int.test.ts`) use `vitest.integration.config.ts` (none exist yet; `passWithNoTests`).
5. **`pnpm typecheck` = `tsc -p tsconfig.json`** (one root program with `noEmit`) instead of `tsc -b` with project references. Nothing is emitted yet; references can be added when a build step needs them (Phase 24). Per-package `tsconfig.json` files extend the base for editors.
6. **Scripts run with Node's built-in TypeScript type stripping** (`node scripts/check-safety.ts`), so no `tsx` dependency.
7. **Prettier skips `docs/`, `build/` and all Markdown.** The specs use wide hand-formatted tables that Prettier would reflow.
8. **ESLint rule tests write probe files to `.lint-probes/`** (gitignored, deleted after the run). Type-aware linting only resolves files that exist on disk.
9. **Postgres image 18.7** (docs require 16+). The volume mounts `/var/lib/postgresql`, as Postgres 18 images expect.
10. **Safety scanner allowlist**: `scripts/check-safety.ts` and its test, and `scripts/__tests__/eslint-rules.test.ts`, because they spell out the banned patterns by design. Fixtures under `scripts/__tests__/fixtures/` are excluded. `.gitignore` un-ignores the `id.json` fixture, which contains only `{}`.
11. **Docker daemon unavailable here.** `docker compose config` validates; `pnpm dev:db` could not be started. It is first exercised by integration tests in CI (Phase 02).
12. **gitleaks runs as the pinned CLI, not gitleaks-action.** The action scans `<first PR commit>^..HEAD`, which git rejects when the branch starts at a root commit (first CI run failed this way, with no leaks found). The CLI scans the whole history: 17 commits, no leaks, locally and in CI.
13. **Git hooks (optional task 00.10) added**: pre-commit runs lint-staged (Prettier + ESLint on staged files); pre-push runs typecheck + tests. gitleaks runs in CI only.

## Pinned versions

Recorded in [docs/24 §2](../../docs/24-development-environment.md).
