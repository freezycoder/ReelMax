# ReelMax verification map

Read this index before driving the app. Each feature file is a recipe: user path, harness commands, and what proves success.

## Baseline preconditions

- Repo dependencies installed (`bun install`).
- Chromium for Playwright (`bunx playwright install --with-deps chromium`).
- Supabase env vars are **CI placeholders** only (see `.github/workflows/ci.yml`), never production secrets.
- Build includes `VITE_ALLOW_UI_PREVIEW=1` when verifying `?preview=1` on the Nitro server bundle.
- Server at `http://127.0.0.1:3000` started by this verification run (`verify.sh` or equivalent tmux session).

## Driving conventions

- Viewport **375×812** for mobile layout specs unless noted otherwise.
- Prefer `data-testid` and ARIA roles from `e2e/mobile-layout.spec.ts`.
- Use `?preview=1` for authenticated surfaces; never complete a real OAuth or email sign-in flow.
- Restore no live database state — preview mode uses in-memory fixtures only.

## Proof and skip reporting

- Save logs and screenshots under `verify-artifacts/<run-id>/`.
- A green build or typecheck alone does not count as verified UI behavior.
- If a route cannot run (missing browser, server timeout), report the command and error; do not claim pass.

## Features

- [Home mood programme](./home-programme.md) — mood picker, primary CTA, fixture shortlist.
- [Preview authenticated pages](./preview-pages.md) — watchlist, import, and For You with `?preview=1`.
- [Mobile layout](./mobile-layout.md) — no horizontal overflow and sticky CTA overlap checks.
- [Film detail](./film-detail.md) — film page after programme is stored.