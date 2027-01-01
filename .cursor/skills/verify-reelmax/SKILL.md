---
name: verify-reelmax
description: Drive the real ReelMax app (TanStack Start + Nitro) and capture proof after changes. Use for UI, ranking, Letterboxd import, or layout work — not for lint/typecheck alone.
---

# Verify ReelMax

Prove changes against the **running app**, not only green compiles. A passing `bun run build` alone is **not** proof.

## Safety rules (non-negotiable)

- Use **sample / preview data only**: routes with `?preview=1` and fixture shortlists on `/`.
- **Never** run Supabase migrations against the live project from this repo.
- **Never** sign in with real accounts or write user data to production Supabase.
- Verification builds set `VITE_ALLOW_UI_PREVIEW=1` at **build time** so `?preview=1` works on the Nitro node-server bundle. Do not set that flag on production deploys.

## Launch

From the repo root, after `bun install`:

1. Prefer the bundled script (runs unit tests, build, server, Playwright, screenshot):

```bash
bash .cursor/skills/verify-reelmax/scripts/verify.sh
```

2. Manual equivalent:
   - `export` the CI placeholder Supabase vars (see `.github/workflows/ci.yml`) plus `VITE_ALLOW_UI_PREVIEW=1`.
   - `bun run build` then `bun run start` with `PORT=3000` in a dedicated tmux session named `reelmax-verify-<run-id>`.
   - Wait until `curl -fsS http://127.0.0.1:3000/` succeeds.

**Ready** means the home page loads over HTTP on the chosen port, not merely that the Node process exists.

## Doctor

Before driving Playwright, or if anything looks hung:

```bash
PORT=3000 bash .cursor/skills/verify-reelmax/scripts/doctor.sh
```

Or read `verify-artifacts/<run-id>/doctor.txt` after `verify.sh`. Refuse to drive an instance you did not start in this run unless the user explicitly says otherwise.

## Drive

### 1. Unit tests (ranking + Letterboxd CSV)

```bash
bun test src
```

Covers `src/lib/letterboxd.test.ts`, `src/lib/ranking.test.ts`, and related parsers — no network.

### 2. Production server + Playwright at 375×812

Use `playwright.verify.config.ts` (no dev `webServer`; app must already be on port 3000).

```bash
export CI=true
export PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000
bunx playwright test e2e/mobile-layout.spec.ts e2e/verify-film-page.spec.ts \
  --config=playwright.verify.config.ts
```

**Routes exercised:**

| Path | Purpose |
|------|---------|
| `/` | Mood home + programme CTA |
| `/auth` | Sign-in layout |
| `/watchlist?preview=1` | Authenticated preview watchlist |
| `/import?preview=1` | Letterboxd import UI (preview) |
| `/for-you?preview=1` | For You preview |
| `/film/120467` | Film detail after programme is in session storage |

`e2e/mobile-layout.spec.ts` checks horizontal overflow on the listed paths and home shortlist / sticky CTA behavior. `e2e/verify-film-page.spec.ts` loads the programme via the primary CTA, then opens The Grand Budapest Hotel film page.

Stable handles: `data-testid="primary-cta"`, `data-testid="page-main"`, `data-testid="results"`, headings by accessible name.

## Evidence

Each run must leave artifacts under `verify-artifacts/<run-id>/` (gitignored):

| File | Proof |
|------|--------|
| `bun-test.txt` | Full `bun test src` output |
| `build.txt` | `bun run build` log |
| `playwright.txt` | Playwright summary (pass/fail counts) |
| `for-you-375.png` | 375px viewport screenshot of `/for-you?preview=1` |
| `doctor.txt` | URL, port, readiness |

Copy Playwright failure traces from `test-results/` into the same folder when a run fails.

**Standards:** exercise the user path (click CTA, use `?preview=1`), capture stdout and screenshots, and inspect visible state — not only exit codes.

## Cleanup

- Kill only the tmux session **you** started (`reelmax-verify-<run-id>`). Do not `pkill node` or kill by process name.
- `verify.sh` removes the server on exit via `trap`; artifacts under `verify-artifacts/` must **survive** cleanup.
- Do not delete proof files when tearing down the server.

## Helpers

| Script | Use |
|--------|-----|
| `.cursor/skills/verify-reelmax/scripts/verify.sh` | Full pipeline: unit tests → build → start → Playwright → screenshot |
| `.cursor/skills/verify-reelmax/scripts/doctor.sh` | Quick HTTP + port check |

Install browsers once per machine: `bunx playwright install --with-deps chromium`.

## Feature map

See `features/README.md` for per-feature recipes. After app changes, run `/maintain-verification-skill` (pstack) or update the map manually.