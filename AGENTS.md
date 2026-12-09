# On My Way

Next.js 15 (App Router) + Supabase app where firefighters acknowledge alarms and report their ETA.
Package manager is **yarn** (`yarn dev`, `yarn build`, `yarn lint`). There is no test suite.
A dev container (`.devcontainer/`, Node 22 + Docker) is available; inside it run the Supabase CLI as `yarn supabase`.

## Layout

- `app/(secure)`: pages that need a logged-in user; `app/(auth-pages)`: login.
- `app/api/*`: endpoints called by external systems (SMS alarm, station events, unit starts),
  all protected by the shared secret `API_KEY`. See `app/api/README.md`.
- `services/server/*`: server actions and data access; `services/client/*`: browser-side Supabase calls.
- `components/stats/` + `services/server/stats/`: idle-dashboard statistics. One file per chart or
  calculation; `alarm-stats.tsx` and `stats/index.ts` only fetch and combine.
- `utils/supabase/`: Supabase clients. `createAdminClient` uses the service role key: server only.
- `components/providers/`: shared page data, read with hooks instead of props.
  `useCurrentUser()` works on every page in `app/(secure)` (set in its layout).
  `useAlarm()` (ongoing alarm + `isCanceled`) and `useUsers()` work where the page wraps
  its content in `<AlarmProvider>` / `<UsersProvider>`. Pages fetch on the server and pass
  the data to the provider; components never fetch these themselves.

## Conventions

- UI text (anything the user sees) is in **Swedish**. Everything else is in **English**: code
  comments, identifiers, log messages, error messages and API responses. Some older comments are
  still in Swedish; translate them when you touch that code.
- Users have no profile table. Their fields live in Supabase Auth `user_metadata`:
  `first_name`, `last_name`, `number` (string), `truck`, `smoke` (boolean).
  `services/server/users.ts` is the source of truth; keep `utils/types.ts` `User` in step with it.
- Users log in with phone number + password; created from the admin page with `DEFAULT_USER_PASSWORD`.
- `/admin` has no role check: any logged-in user can manage users.

## Database

- Schema changes go in `supabase/migrations/`. After a change made in the Supabase dashboard,
  run `supabase db pull` to capture it. Never edit an existing migration.
- `utils/database.types.ts` is generated: `supabase gen types typescript --linked`.
- Only one alarm can be active at a time (unique index `one_active_alarm` on `Alarms.status = 1`).

## Data safety

- `supabase/seed.sql` is a **dump of real production data** (members' phone numbers, alarms).
  It is gitignored. Never commit it, quote its contents, or copy it anywhere.
- `supabase/seed.example.sql` holds fictional demo data (three users, ~40 alarms with dates relative to
  `now()`). It is the only seed file `config.toml` loads; use it for anything shared.
- `.env.local` / `.env.prod` hold secrets. Never print or commit them. `.env.example` lists every
  variable and must be updated when a new one is added.
- Commands needing the database password (`supabase db pull/push/dump`) are run by the maintainer,
  not by an agent.
