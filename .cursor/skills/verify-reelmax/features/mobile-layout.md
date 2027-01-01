# Mobile layout

Mobile layout keeps critical routes within a 375px-wide viewport without horizontal scroll and without the sticky CTA covering results.

## Sub-features

- `layout-overflow` — document width matches viewport on key routes.
- `layout-cta` — primary CTA bar does not cover the results grid.

## How to get to it (user POV)

- Visit `/`, `/auth`, and preview authenticated URLs on a phone-sized screen.

## Driving it with Playwright

Preconditions:

- `export CI=true` and `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000`.
- Server started via verification Launch steps.

- **Run spec.** `bunx playwright test e2e/mobile-layout.spec.ts --config=playwright.verify.config.ts`.
- **Proof.** All tests in the `375px layout` describe block pass; output saved to `playwright.txt`.

## Gotchas

- `networkidle` waits can be slow on first load; timeouts are 30s per test.
- `/auth` uses placeholder Supabase keys; layout is the goal, not a successful magic-link send.