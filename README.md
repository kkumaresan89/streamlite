# StreamLite

StreamLite is a tiny free-streaming app: browse a catalog, search, keep a watchlist, use adult and kids
profiles, and "watch" titles in a simulated player that remembers where you stopped. It is TypeScript end to
end and small enough to read in an hour.

It is a small, complete system (web app, three services, a test suite and a Docker setup) that is handy for
learning, experimenting with test automation, or trying out developer tooling.

## Quick start

You need:

| Tool | Version | Needed for |
|---|---|---|
| [Node.js](https://nodejs.org) | **22.18 or newer** (`.nvmrc` says 22) | everything; the services run TypeScript directly through Node's type stripping |
| [Docker](https://docs.docker.com/get-docker/) with Compose v2 | any recent version | Option A only |
| Git | any | cloning the repo |

Check your versions with `node -v` and `docker compose version`.

```bash
git clone <this repository's URL>
cd streamlite
```

### Option A: Docker Compose

```bash
cp .env.example .env        # optional, the defaults are fine
docker compose up --build --wait
```

Open <http://localhost:8080>. `--wait` returns once every healthcheck passes. Stop with `docker compose down`.

### Option B: Node only

```bash
npm install                 # only the web app and Playwright have dependencies
npm run dev                 # catalog, accounts, playback and the Vite dev server
```

Open <http://localhost:5173>. `npm run dev:services` starts only the three backend services.

Both options start with an empty accounts database and a freshly seeded catalog. Data lives in memory and is
gone when a service restarts.

**There is no default login.** Choose "Sign up" in the app and register with any email and password
(for example `me@example.com` and `password123`). You get an adult profile and can add a kids profile afterwards.

### Troubleshooting

| Problem | Fix |
|---|---|
| `node:sqlite` or "unknown file extension .ts" errors | Your Node is too old. Install Node 22.18+ (`nvm install 22 && nvm use 22`). |
| "port is already in use" (4001-4003, 5173 or 8080) | Stop whatever uses it, or stop the other StreamLite setup. Find it with `lsof -i :8080`. |
| `docker compose` is not a command | Install Docker Compose v2, or use Docker Desktop, Colima or OrbStack. |
| The web page loads but shows errors | The services are not running. Use `docker compose ps` (Option A) or check the `npm run dev` output (Option B). |
| First Docker build is slow | Normal. Later builds reuse the cache. |

## Architecture

```mermaid
flowchart LR
    browser([Browser])

    subgraph web["apps/web (React + Vite)"]
        spa[SPA]
        proxy["/api/* proxy<br/>Vite dev server or nginx"]
    end

    subgraph services["services/* (Node 22, node:http + node:sqlite)"]
        catalog["catalog :4001<br/>titles, home rows, search, episodes"]
        accounts["accounts :4002<br/>users, tokens, profiles, watchlist"]
        playback["playback :4003<br/>sessions, entitlement, progress"]
    end

    browser --> spa
    spa --> proxy
    proxy -- "/api/catalog" --> catalog
    proxy -- "/api/accounts" --> accounts
    proxy -- "/api/playback" --> playback
    playback -- "GET /profiles/:id" --> accounts
    playback -- "GET /titles/:id, /episodes/:id" --> catalog
```

| Part | Path | Tech | Port |
|---|---|---|---|
| Web app | `apps/web` | React 18, react-router 6, Vite 5 | 5173 (dev), 8080 (Docker, nginx) |
| Catalog | `services/catalog` | Node 22, `node:http`, `node:sqlite` | 4001 |
| Accounts | `services/accounts` | same | 4002 |
| Playback | `services/playback` | same, calls catalog and accounts over HTTP | 4003 |
| Shared helpers | `packages/shared` | router, JSON helpers, logger, ratings | - |
| E2E tests | `e2e` | Playwright Test | - |

The backend has **no runtime dependencies**. Each service is a handful of files: `server.ts` (entry point),
`app.ts` (wiring), `routes.ts`, a `db.ts` with the schema, and `test-hooks.ts`.

### Domain in one paragraph

The catalog has 30 titles: 26 movies and 4 series, rated G, PG, PG-13, R or TV-MA. Users register with email
and password and get a bearer token plus a default adult profile; they can add kids profiles, which are
limited to G and PG. Home is a set of rows (Trending, New, then one row per genre) filtered by the active
profile's rating. Playback checks that the profile may watch the title, then the player sends a heartbeat with
its position every 5 seconds. Unfinished titles appear in a Continue Watching row. Every title has a poster that
the catalog generates as an SVG image, so no image files are needed.

## API overview

All services speak JSON, accept and return `x-request-id`, and expose `GET /health`.
Authenticated endpoints expect `Authorization: Bearer <token>`.

| Service | Method and path | Notes |
|---|---|---|
| catalog | `GET /home?maxRating=PG` | rows for a profile's rating |
| catalog | `GET /search?q=harbor` | title search |
| catalog | `GET /titles`, `GET /titles/:id` | list (`?genre=`, `?type=`), detail with seasons |
| catalog | `GET /titles/:id/episodes?season=1`, `GET /episodes/:id` | episodes |
| catalog | `GET /titles/:id/poster.svg` | generated poster image (also given as `imageUrl` on each title) |
| accounts | `POST /register`, `POST /login`, `POST /logout`, `GET /me` | auth |
| accounts | `GET /profiles`, `POST /profiles`, `GET /profiles/:id` | profiles (`kind`: `adult` or `kids`) |
| accounts | `GET`, `POST /profiles/:id/watchlist`, `DELETE /profiles/:id/watchlist/:titleId` | watchlist |
| playback | `POST /sessions` | body `{ profileId, titleId, episodeId? }` |
| playback | `POST /sessions/:id/heartbeat`, `POST /sessions/:id/complete` | progress |
| playback | `GET /continue-watching?profileId=` | Continue Watching row |

Through the web front end the same endpoints are available under `/api/catalog`, `/api/accounts` and
`/api/playback`, for example `curl localhost:8080/api/catalog/search?q=Harbor`.

## Testability

### Test hooks

With `TEST_HOOKS=1` (the default in Compose and `npm run dev`) every service also exposes:

| Hook | Catalog | Accounts | Playback |
|---|---|---|---|
| `POST /__test/reset` | restores the seeded catalog | deletes all users, profiles and watchlists | deletes all sessions and progress |
| `POST /__test/seed` | `{ titles: [...], episodes: [...] }` | `{ users: [{ email, password, profiles, watchlist }] }`, returns tokens | `{ progress: [...] }` |

Example: create a user with a kids profile and get a token back in one call.

```bash
curl -s localhost:4002/__test/seed -H 'content-type: application/json' -d '{
  "users": [{ "email": "kid-tester@example.com", "password": "password123",
              "profiles": [{ "name": "Kids", "kind": "kids" }] }]
}'
```

### Player state

The player is simulated: no media is downloaded and the clock advances one second per second. It exposes its
state for tests:

- `[data-testid="player"]` has `data-state` set to `loading`, `playing`, `paused`, `ended` or `error`.
- `[data-testid="player-time"]` shows `mm:ss / mm:ss` and has the position in seconds in `data-position`.
- `[data-testid="player-seek"]` is a range input you can use to jump around.

Most interactive elements have a `data-testid`.

### Logs and request ids

Services log one JSON object per line to stdout. Every request log carries a `requestId`. The web app sends a
fresh `x-request-id` with each API call, and playback forwards it to accounts and catalog, so one click can
be followed across services:

```bash
docker compose logs -f playback catalog | grep '"requestId":"<id>"'
```

### Configuration

| Variable | Default | Effect |
|---|---|---|
| `CATALOG_LATENCY_MS` | `0-1200` in Compose and `npm run dev`, `0` otherwise | random delay added to catalog responses; `300` is fixed, `0-1200` a range |
| `CATALOG_TIMEOUT_MS` | `1000` | how long playback waits for catalog before retrying |
| `TEST_HOOKS` | `1` in Compose and `npm run dev` | enables `/__test/*` |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn`, `error` or `silent` |
| `PORT`, `DB_PATH` | per service | `DB_PATH` defaults to `:memory:`; point it at a file to keep data |

## Running the tests

### API tests

```bash
npm run test:api
```

These use the built-in `node:test` runner. They start real HTTP servers on random ports with in-memory
databases, so nothing else needs to be running. They live next to each service in `services/*/test`.

### End-to-end tests

```bash
npm install
npm run install-browsers --workspace @streamlite/e2e   # first time only
docker compose up --build --wait                        # or: npm run dev
npm run test:e2e                                        # BASE_URL defaults to http://localhost:8080
BASE_URL=http://localhost:5173 npm run test:e2e         # against npm run dev
npm run report --workspace @streamlite/e2e              # open the HTML report
```

The suite is a small starter you can extend:

```
e2e/
  playwright.config.ts     baseURL from BASE_URL, HTML reporter, no retries
  fixtures/auth.ts         signs up a fresh user through the UI and picks a profile
  pages/                   HomePage and TitlePage page objects
  tests/                   home, search and playback smoke tests
```

### CI

`.github/workflows/ci.yml` runs two jobs: the API tests, then the Compose stack with the Playwright suite. The
HTML report, traces and service logs are uploaded as an artifact.

## License

[MIT](LICENSE)
