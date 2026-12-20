# AGENTS.md

## Project overview

Weather Starter is a TypeScript monorepo managed with npm workspaces. It serves a React weather dashboard and an Express JSON API from one Node process. The API stores saved Singapore locations and their latest weather snapshots in SQLite, using Drizzle ORM. Weather data comes from Singapore's data.gov.sg API.

## Common commands

Run these from the repository root:

```bash
npm install                 # Install root and workspace dependencies
npm run dev                 # Start the app through Portless (weather-starter.localhost)
npm run build               # Build the frontend and compile backend TypeScript
npm start                   # Start the compiled production server
npm test                    # Run backend Vitest tests once
npm run test:watch          # Run backend tests in watch mode
npm run doctor              # Check /health and /api/locations on 127.0.0.1:3000
npm run reset               # Delete the local SQLite database and WAL files
npm run db:generate         # Generate a Drizzle migration from schema changes
npm run db:migrate          # Apply pending Drizzle migrations
```

`npm run doctor` expects a server at `http://127.0.0.1:3000` by default. Set `WEATHER_STARTER_URL` to check another URL. The dev server normally uses Portless at `http://weather-starter.localhost:1355`.

The root package does not currently define a lint script, and there is no ESLint configuration in the repository. Do not assume linting is configured; add and document a lint setup if one is introduced.

## Architecture

- `scripts/` contains the root development, production start, health-check, and database-reset entry points.
- `backend/src/server.ts` constructs the Express app, registers health and frontend logging endpoints, mounts the locations API, and serves either Vite middleware in development or built static assets in production.
- `backend/src/routes/locations.ts` implements location list/create/read/delete and weather-refresh endpoints. It validates Singapore coordinate bounds and delegates persistence and weather retrieval to separate modules.
- `backend/src/weather.ts` is the data.gov.sg client and weather snapshot mapping layer. `backend/src/logger.ts` configures structured logging.
- `backend/src/schema.ts` defines the Drizzle SQLite schema and weather snapshot types. `backend/src/db.ts` opens the SQLite database, applies migrations on startup, and implements location persistence.
- `backend/drizzle/` holds generated SQL migrations and migration metadata. Schema changes should be reflected in the schema and generated migration files.
- `frontend/src/main.tsx` mounts the React application. `App.tsx` provides the store and main layout; `state/store.tsx` owns location loading and mutations, while `api.ts` wraps relative `/api` requests.
- `frontend/src/components/` contains the dashboard UI, weather displays, map, forms, and layout. `types.ts` contains frontend API/domain types and `index.css` contains global styling.
- `frontend/` is built with Vite and TypeScript. The root build runs the frontend build and backend TypeScript compilation.
- `vitest.config.ts` limits tests to `backend/src/**/*.test.ts`; current tests are colocated with the backend modules they cover.

## Development notes

- Keep frontend API calls relative to `/api`; Express and Vite are integrated into the same process in development.
- The database defaults to `backend/weather.db`. `DATABASE_PATH` can override its location; avoid committing the local database.
- `WEATHER_API_KEY` is optional for the weather provider. Refer to `.env.example` for supported local environment configuration.
- Weather is stored as a latest snapshot per location. Creating a location attempts an initial refresh, and explicit refreshes update that snapshot.
- Inject a `WeatherClient` when testing location routes so tests do not depend on the live external API.
- Run `npm test` and `npm run build` after relevant changes. There is no separate frontend test suite configured at present.
