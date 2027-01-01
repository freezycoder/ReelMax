# Film detail

Film detail shows metadata and actions for a film that appeared in the current programme.

## Sub-features

- `film-from-programme` — `/film/120467` after fixture programme is loaded.

## How to get to it (user POV)

- From home, load the programme, then open a film (e.g. The Grand Budapest Hotel).

## Driving it with Playwright

Preconditions:

- Same server and viewport as mobile layout verification.

- **Run spec.** `bunx playwright test e2e/verify-film-page.spec.ts --config=playwright.verify.config.ts`.
- **Proof.** Heading "The Grand Budapest Hotel" on `/film/120467` and no horizontal overflow.

## Gotchas

- Opening `/film/120467` without prior programme shows "Film not in this programme" — that is a failure for this feature, not a pass.