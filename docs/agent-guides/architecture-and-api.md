# Architecture and API

## Application structure

- `backend/src/server.ts` creates the Express app, registers `/health` and `/api/logs`, mounts the location router, and serves the frontend. Development uses Vite middleware; production serves `frontend/dist`.
- `backend/src/routes/locations.ts` implements location list/create/read/delete and weather refresh endpoints. It validates Singapore coordinate bounds and delegates persistence and weather retrieval.
- `backend/src/weather.ts` calls data.gov.sg and maps its responses into the app's weather snapshot shape. `backend/src/logger.ts` configures structured logging.
- `backend/src/schema.ts` defines the Drizzle SQLite schema and snapshot types. `backend/src/db.ts` opens SQLite, applies migrations at startup, and implements location persistence.
- `backend/drizzle/` contains generated SQL migrations and metadata.
- `frontend/src/main.tsx` mounts the React app. `App.tsx` provides the store and layout; `state/store.tsx` manages location state and mutations; `api.ts` wraps API requests.
- `frontend/src/components/` contains dashboard UI, weather displays, forms, map, and layout. `types.ts` contains frontend domain types; `index.css` contains global styles.
- `scripts/` contains development, production start, health-check, and database-reset entry points.

## Data flow

The app stores one latest weather snapshot per location in SQLite. Creating a location saves its coordinates and attempts an immediate weather refresh. Listing locations reads the stored snapshot; explicit refreshes fetch and persist a new snapshot. The frontend uses relative `/api` URLs because Express and Vite share a process during development.

## API routes

- `GET /health`: service health check.
- `POST /api/logs`: accepts frontend interaction events.
- `GET /api/locations`: list saved locations.
- `POST /api/locations`: create a location and attempt its initial refresh.
- `GET /api/locations/:locationId`: fetch one location.
- `DELETE /api/locations/:locationId`: delete one location.
- `POST /api/locations/:locationId/refresh`: refresh its weather snapshot.

Inject a `WeatherClient` into the locations router in tests to avoid depending on live data.gov.sg responses.
