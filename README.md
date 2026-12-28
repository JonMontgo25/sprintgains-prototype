# SprintGains v0.02

The smallest fully working version of SprintGains: create an account, plan a
two-week training sprint, log how each activity went, and finish the sprint
with a retro. Requirements: `Sprintgains/v.02/Requirements.md` in the project files.

The original clickable prototype (v0.01) is kept in `prototype-v0.01/`.

## How it's built

| Part | Choice |
| --- | --- |
| Front end | Next.js 16 (App Router), plain CSS in `app/globals.css` |
| Back end | Next.js server actions in the same app (`app/actions.ts`) |
| Database | Neon Postgres, schema `sprintgains` (`db/schema_v2.sql`) |
| Sign-in | Neon Auth (`@neon/auth`), wrapped in `lib/auth.ts` |
| Hosting | Cloudflare Workers via `@opennextjs/cloudflare` |

The app talks to Neon over HTTPS with the Neon serverless driver, so no
Hyperdrive or TCP connection setup is needed on Workers.

Product rules enforced in both the app and the database: sprints start on a
Monday and last 14 days, at most two activities per day, one open sprint per
user, notes up to 500 characters. Activities, days and weeks can be copied within a
sprint; copies never replace what's already planned. The plan is locked once a sprint starts;
results can be logged for today and earlier days until the retro is finished.

## Code map

- `app/(auth)/` sign up and sign in pages
- `app/(app)/page.tsx` Dashboard
- `app/(app)/plan/` plan a sprint
- `app/(app)/sprints/[id]/` sprint calendar, `days/[date]` day details, `retro` retro
- `app/(app)/activities/[id]/log` log a result, `edit` edit a planned activity
- `app/(app)/history` past sprints
- `app/(app)/feedback` feedback form, saved to the `feedback` table with the user's account
- `app/manifest.ts` name, icon and full-screen settings for installing on phones; `app/install` public page with the install steps
- `lib/data.ts` queries and product rules, `lib/dates.ts` date math, `lib/copy.ts` rules for copying activities, days and weeks

## Admin dashboard

`/admin` opens only for users whose Neon Auth role is `admin`; everyone else
gets "not found". To add or remove an admin: Neon Console → Auth → Users →
Make admin. Every admin page and action calls `requireAdmin()` itself.
Pages are in `app/(app)/admin/`, their queries in `lib/admin.ts`.

## Database changes

`db/schema_v2.sql` is the base; files in `db/migrations/` are applied after it
in name order, each before the code that needs it is deployed.

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev
```

With a Neon database, set `DATABASE_URL`, `NEON_AUTH_BASE_URL` and
`NEON_AUTH_COOKIE_SECRET`. Without Neon, you can use a local Postgres:
load `db/schema_v2.sql` and then each file in `db/migrations/`, then set `DATABASE_DRIVER=pg` and
`SPRINTGAINS_DEV_AUTH=1` (a fake sign-in that only works in `next dev`).

## Deploy (Cloudflare Workers Builds)

Connected once in the Cloudflare dashboard (Workers & Pages → Create →
Import a repository). Every push to `main` builds and deploys.

- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx opennextjs-cloudflare deploy`
- Secrets (Worker → Settings → Variables and Secrets): `DATABASE_URL`, `NEON_AUTH_COOKIE_SECRET`
- `NEON_AUTH_BASE_URL` is set in `wrangler.jsonc`

Live at https://sprintgains.app (custom domains in `wrangler.jsonc`; the zone must be active in the Cloudflare account). Every address the app is served on must be in Neon Auth's trusted domains: sprintgains.app, www.sprintgains.app and the workers.dev URL are.
