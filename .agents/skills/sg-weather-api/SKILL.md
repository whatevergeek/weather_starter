---
name: sg-weather-api
description: Implement or update Singapore weather data.gov.sg integrations in Weather Starter, including provider requests, response mapping, and refresh behavior.
---

# Singapore Weather API

Use this skill when changing how Weather Starter retrieves or maps Singapore weather observations, forecasts, UV, or air quality from data.gov.sg.

## Exercise API reference

The exercise reference lists `https://api-open.data.gov.sg` as the base URL and these endpoints:

- `GET /v2/real-time/api/two-hr-forecast`: area-based forecasts with named area metadata and conditions.
- `GET /v2/real-time/api/air-temperature`
- `GET /v2/real-time/api/relative-humidity`
- `GET /v2/real-time/api/rainfall`
- `GET /v2/real-time/api/wind-speed`
- `GET /v2/real-time/api/wind-direction`: realtime station readings.
- `GET /v1/environment/24-hour-weather-forecast`
- `GET /v1/environment/4-day-weather-forecast`: extended forecasts.

Treat this as the exercise-provided reference. Before changing or adding a provider call, inspect `backend/src/weather.ts` and verify the endpoint and response shape against current provider documentation. The app currently calls a v2 `twenty-four-hr-forecast` endpoint and uses `https://api.data.gov.sg` for the legacy 4-day endpoint; do not change these based on the exercise list alone.

## Project-specific guidance

- Read [the architecture and API guide](../../../docs/agent-guides/architecture-and-api.md) for the app data flow and route contract.
- The provider client and provider response types live in `backend/src/weather.ts`. Keep provider payload parsing there and return the existing `WeatherSnapshot` shape unless the requested feature requires a persisted contract change.
- The client currently uses `https://api-open.data.gov.sg` for v2 endpoints and `https://api.data.gov.sg` for the legacy 4-day forecast endpoint. Preserve that distinction unless current provider documentation or a user request supports changing it.
- `getCurrentWeather` fetches independent data sources concurrently and tolerates individual endpoint failures. Preserve useful partial data when adding another source; avoid making one optional metric fail the whole snapshot.
- Point readings are selected from the nearest station that has a reading. Region-based readings use the nearest region. Preserve these matching semantics when extending the snapshot.
- Keep timeout, HTTP/provider error, and rate-limit behavior consistent with the existing client. Do not log or expose API keys.
- Provider API responses can change. For new or changed endpoint behavior, verify the current data.gov.sg documentation and model the response defensively, since optional and absent fields are represented in the existing interfaces.

## Implementation and verification

- Add or update deterministic tests in `backend/src/weather.test.ts` using mocked `fetch` responses. Assert both mapped snapshot values and the requested endpoint paths.
- For route-level refresh or error behavior, use the injected `WeatherClient` in `backend/src/routes/locations.test.ts`; do not depend on live provider calls in tests.
- If the snapshot's persisted shape changes, update `backend/src/schema.ts`, the snapshot conversion in `backend/src/db.ts`, and generate the matching Drizzle migration. Read [the build, tests, and database guide](../../../docs/agent-guides/build-tests-and-database.md) before migration work.
- Run the relevant backend test(s), then `npm run build` when implementation changes warrant it. Report exactly which checks ran.
