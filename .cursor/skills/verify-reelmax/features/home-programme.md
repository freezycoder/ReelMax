# Home mood programme

The home page lets a signed-out visitor pick a mood and load a fixture programme (sample films) without touching Supabase.

## Sub-features

- `home-load` — `/` renders mood UI and primary CTA.
- `home-programme` — CTA reveals a Programme section with fixture titles.
- `home-reduced-motion` — programme visible when prefers-reduced-motion is on.

## How to get to it (user POV)

- Open `/` in the mobile viewport.
- Tap the primary call-to-action (find films / programme).
- Optionally enable reduced motion in devtools, reload, and confirm the programme still appears.

## Driving it with Playwright

Preconditions:

- Server healthy at `http://127.0.0.1:3000`.
- `bun test src` already passed (ranking logic).

- **Load home.** `page.goto('/')`. `data-testid="primary-cta"` is visible.
- **Open programme.** Click `primary-cta`. Heading "Programme" visible within 15s.
- **Fixture title.** Heading "The Grand Budapest Hotel" visible.
- **No sticky overlap.** Same assertions as `e2e/mobile-layout.spec.ts` tests "finding films shows a shortlist…".
- **Proof.** Playwright pass output in `verify-artifacts/<run-id>/playwright.txt`.

## Gotchas

- Without TMDB keys, recommendations come from fixtures; do not expect live TMDB posters to change between runs.
- Programme film IDs live in `sessionStorage`; a cold `/film/:id` visit fails until the CTA run stores the programme.