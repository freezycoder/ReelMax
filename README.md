# ReelMax

ReelMax is a mood-based film recommender. You pick how you feel, how strongly that mood should steer the list, which genres you want, and how much time you have. The app returns a short ranked list with TMDB, IMDb, and Rotten Tomatoes scores.

**Live app:** _coming soon_

**Screenshots**

![ReelMax home page on desktop](docs/screenshots/home-desktop.png)

![ReelMax home page at 375px](docs/screenshots/home-mobile.png)

## Features

- **Mood picker** — eight moods (Cozy, Thrilled, Heartbroken, Curious, Silly, Spooked, Inspired, Romantic), each with genre weights and clash penalties.
- **Intensity slider** — from “Barely” (ratings lead) to “All in” (mood purity first).
- **Time window and genre filters** — runtime buckets, optional genre picks, films / series / both, and anti-filters such as “No horror”.
- **Letterboxd import** — upload a Letterboxd CSV export so watched films and ratings feed later picks.
- **Watchlist** — save titles while signed in.
- **Ratings** — star ratings on recommended films.
- **Taste profile** — ratings and imported history build a genre affinity that nudges ranking, including a history-only “For you” mode.

Email and password sign-in go through Supabase Auth. Google sign-in uses Supabase’s own OAuth flow.

## Stack

- [TanStack Start](https://tanstack.com/start) (file routes, SSR, server functions)
- React 19, TypeScript, Tailwind CSS 4, Vite 8
- Bun
- Supabase (Auth + Postgres)
- TMDB for catalogue data, OMDb for IMDb / Rotten Tomatoes scores
- Nitro `node-server` so the production build is a normal Node process

## Architecture

```
Browser
  ├─ mood / genre / time UI  (src/routes/index.tsx)
  ├─ auth, watchlist, import, for-you
  └─ Supabase JS client  →  Auth + RLS tables
           │
           ▼
TanStack Start server functions
  ├─ recommend.server.ts  →  TMDB discover + OMDb scores
  ├─ ranking.ts           →  mood, quality, time, taste blend
  └─ letterboxd / taste helpers

Postgres (existing Supabase project)
  profiles · watchlist · preferences · ratings
```

Ranking lives in `src/lib/ranking.ts` and is covered by unit tests. Movie lookup needs `TMDB_API_KEY` and `OMDB_API_KEY` on the server.

The production build targets Node (`nitro({ preset: "node-server" })`) unless `VERCEL` or `NITRO_PRESET` is set. The Node output is a standalone `.output/` directory you can run with `node .output/server/index.mjs` on any Node host, container, or PaaS. `vercel.json` marks the app as TanStack Start so a Vercel host does not look for a static `dist` folder. The previous Lovable build defaulted to Cloudflare Workers, which is the wrong default once the app is no longer published through Lovable.

## Run locally

You need [Bun](https://bun.sh) and a `.env` file.

```sh
git clone https://github.com/freezycoder/ReelMax.git
cd ReelMax
cp .env.example .env
# fill in the values below
bun install
bun run dev
```

The Vite dev server prints the local URL (typically `http://localhost:3000`).

Production:

```sh
bun run build
bun run start
```

Other scripts: `bun run lint`, `bun run typecheck`, `bun test`, `bun run test:e2e`.

Without `TMDB_API_KEY`, ReelMax serves a fixture shortlist so the results layout can be reviewed. Signed-in pages can be previewed in development with `?preview=1`. Once `TMDB_API_KEY` is set, recommendations use live catalogue data.

## Environment variables

Copy `.env.example` to `.env`. Never commit `.env`.

| Variable                        | Where it is used                                          |
| ------------------------------- | --------------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Browser Supabase client (inlined at build time)           |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser Supabase client                                   |
| `VITE_SUPABASE_PROJECT_ID`      | Project id, kept for parity with the original env         |
| `SUPABASE_URL`                  | Server Supabase client / auth middleware                  |
| `SUPABASE_PUBLISHABLE_KEY`      | Server Supabase client / auth middleware                  |
| `TMDB_API_KEY`                  | Server movie search, recommendations, Letterboxd matching |
| `OMDB_API_KEY`                  | Server IMDb and Rotten Tomatoes scores                    |

`VITE_*` values must be present **when you build**, because Vite bakes them into the client bundle. A host that can only set runtime secrets can provide `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` instead; the server injects those public values for the browser. The URL must be an `https://<ref>.supabase.co` origin; a pasted `/rest/v1/` or `/auth/v1` path is stripped. Any other URL, or a key that is not a publishable key or JWT, is ignored and the app uses the public project defaults.

The six migrations in `supabase/migrations` describe the existing schema. Do not apply them to the live database unless you intend to change it.

## Google sign-in

The Lovable Google button called `@lovable.dev/cloud-auth-js`, which starts OAuth at `/~oauth/initiate` and then talks to `oauth.lovable.app`. That broker only exists on Lovable hosting. Off Lovable the same call 404s.

ReelMax now uses `supabase.auth.signInWithOAuth({ provider: "google" })`. Email/password is unchanged.

To make Google work on a new host, Alvaro needs dashboard access to the Supabase project (`hbmxmxebblnlayfwgmkd`) and a Google OAuth client:

1. In Google Cloud, create (or reuse) a Web OAuth client.
2. Authorized JavaScript origins: the app origin, for example `http://localhost:3000` and the production URL.
3. Authorized redirect URI: `https://hbmxmxebblnlayfwgmkd.supabase.co/auth/v1/callback`
4. In Supabase → Authentication → Providers → Google, enable the provider and paste the client id and secret. If the project still uses Lovable-managed Google credentials, those credentials will not follow the app off Lovable.
5. In Supabase → Authentication → URL configuration, set Site URL to `https://reelmax.apps.grok.bot` and add redirect URLs:
   - `http://localhost:3000/**` (and the Vite port you actually use)
   - `https://reelmax.apps.grok.bot/**`

Until those dashboard steps are done, the Google button stays in the UI and email/password continues to work.

## Migrated from Lovable

This repository is the source of the Lovable app “Mood Maestro Movies” (commit `ab3990d`), moved here so ReelMax can build and run without Lovable hosting.

What changed in the move:

- Dropped `.lovable/`, `@lovable.dev/vite-tanstack-config`, `@lovable.dev/mcp-js`, `@lovable.dev/cloud-auth-js`, the Lovable editor error reporter, and the preview-only auth broker.
- Replaced the Lovable Vite wrapper with a plain TanStack Start + Tailwind + Nitro config.
- Served the logo from the imported PNG / `public/moodreel-logo.png` instead of `/__l5e/…`.
- Pointed sitemap and social tags at the current host instead of `reel-max.lovable.app`.

App behaviour, ranking, and the data model are otherwise the same.
