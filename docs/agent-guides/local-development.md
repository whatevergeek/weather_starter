# Local Development

## Start and inspect the app

```bash
npm install
npm run dev
npm start
npm run doctor
```

`npm run dev` starts the combined server through Portless, usually at `http://weather-starter.localhost:1355`. `npm start` runs the compiled production server, which listens on port 3000 by default. `npm run doctor` checks `/health` and `/api/locations` at `http://127.0.0.1:3000`; set `WEATHER_STARTER_URL` to use another base URL.

## Environment

- `.env.example` documents backend environment variables.
- `WEATHER_API_KEY` is optional for the weather provider.
- `DATABASE_PATH` overrides the SQLite file path.
- `PORT` changes the backend listener port; `PORTLESS_PORT` changes the development proxy port.

Keep frontend API calls relative to `/api` so the combined development server continues to work without a separate frontend/backend port configuration.
