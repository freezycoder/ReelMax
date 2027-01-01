# Preview authenticated pages

Authenticated routes normally require Supabase sign-in. With `?preview=1` (and a verification build), the app uses the preview user and fixture data only.

## Sub-features

- `preview-watchlist` — `/watchlist?preview=1`
- `preview-import` — `/import?preview=1`
- `preview-foryou` — `/for-you?preview=1`

## How to get to it (user POV)

- Append `?preview=1` to watchlist, import, or For You URLs while running a verification build.
- Do not use the auth form with a real email.

## Driving it with Playwright

Preconditions:

- `VITE_ALLOW_UI_PREVIEW=1` was set when running `bun run build`.
- Server is the Nitro `bun run start` output, not `vite dev`.

- **Overflow sweep.** Run `e2e/mobile-layout.spec.ts` paths for `/watchlist?preview=1`, `/import?preview=1`, `/for-you?preview=1`.
- **For You screenshot.** `playwright screenshot http://127.0.0.1:3000/for-you?preview=1 … --viewport-size=375,812` → `for-you-375.png`.
- **Proof.** No horizontal overflow (`scrollWidth <= clientWidth + 1`) and screenshot file exists.

## Gotchas

- `?preview=1` is **ignored** on production deploy builds without `VITE_ALLOW_UI_PREVIEW=1`; pages redirect to `/auth`.
- Preview never writes to Supabase; watchlist mutations only touch in-memory preview state.