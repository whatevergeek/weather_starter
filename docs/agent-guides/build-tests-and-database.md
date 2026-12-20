# Build, Tests, and Database

## Build and test commands

Run commands from the repository root:

```bash
npm run build       # Frontend TypeScript check + Vite build, then backend TypeScript compile
npm test            # Run backend Vitest tests once
npm run test:watch  # Run backend tests in watch mode
```

The frontend can be built separately with `npm run build -w frontend`. The backend TypeScript compiler can be run separately with `npx tsc -p backend/tsconfig.json`. Vitest is configured in `vitest.config.ts` to include `backend/src/**/*.test.ts`; there is no separate frontend test suite configured.

There is no configured lint command or ESLint configuration in the repository. Do not report lint as passing unless a lint setup is added and run.

## SQLite and Drizzle

- The database defaults to `backend/weather.db`; `DATABASE_PATH` overrides the path.
- `npm run db:generate` generates a migration from `backend/src/schema.ts`.
- `npm run db:migrate` applies pending migrations to the configured database.
- Database migrations are also applied when the backend opens the database.
- `npm run reset` deletes the local database and its SQLite WAL/SHM files. This is destructive to local saved data.
- Do not commit the local SQLite database.

When changing persisted fields, update `backend/src/schema.ts` and generate the matching migration. Keep the snapshot conversion logic in `backend/src/db.ts` aligned with the schema.
