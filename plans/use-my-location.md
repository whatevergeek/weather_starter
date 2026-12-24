# Plan: Use My Location

> Source PRD: “Use my location” feature spec from the current conversation.

## Architectural decisions

- **Routes**: Keep `POST /api/locations` as the coordinate creation route. The browser sends the GPS coordinates through it with an explicit request option for nearest-area reuse; manual coordinate creation keeps its current behavior. Return the existing `Location` shape whether an existing location is reused or a new one is created.
- **Schema**: Keep the existing persisted location shape: latitude, longitude, and weather snapshot. Do not add GPS history or permission fields.
- **Key models**: Use the existing `Location` model. Identify a forecast area using the area name resolved by the existing Singapore weather provider flow.
- **Third-party boundary**: Browser geolocation supplies coordinates only. The server remains responsible for validating Singapore bounds, resolving the forecast area through the weather client, and creating or reusing a saved location.
- **Privacy**: GPS coordinates are sent to the location API for the requested save. Do not duplicate precise GPS coordinates in interaction logs, or add location history or permission persistence.

---

## Phase 1: Add and Select a Location from GPS

**User stories**: 1–6

### What to build

Deliver the successful end-to-end path from the add-location form to the saved dashboard selection. The user can request their position on localhost, and the app sends the actual coordinates to the existing location route. The server resolves the nearest Singapore forecast area, returns a saved location for that area if one exists, or creates a new location with the GPS coordinates. The UI selects the returned location. Manual coordinate entry continues to use its existing behavior.

### Acceptance criteria

- [ ] The add-location form exposes “Use my location” as a second action.
- [ ] On localhost over HTTP, a successful browser geolocation result reaches the location API.
- [ ] A newly created location preserves the GPS coordinates and is selected in the dashboard.
- [ ] Interaction logs for this action do not contain the precise GPS coordinates.
- [ ] If a saved location represents the resolved nearest forecast area, the API returns it and the UI selects it without creating another location.
- [ ] Manual coordinate entry continues to create locations as it does today.
- [ ] UI behavior tests cover the successful geolocation interaction, and locations route tests cover new-location creation and nearest-area reuse using the existing weather-client injection seam.

---

## Phase 2: Handle Location Failures and Retries

**User stories**: 7–12

### What to build

Complete the user-facing failure and retry behavior across the browser, API, and dashboard. The form explains when the browser denies or cannot provide a position, when coordinates are outside Singapore, or when area resolution or saving fails. It shows progress while work is underway, prevents duplicate submissions, and remains usable for retry and manual entry.

### Acceptance criteria

- [ ] Coordinates outside Singapore show a clear message and do not add a location.
- [ ] Denied or unavailable geolocation shows a clear message and leaves the saved list unchanged.
- [ ] Area-resolution or API failures show an error, leave the saved list unchanged, and allow retry.
- [ ] The action shows progress and prevents repeat submissions while a request is in progress.
- [ ] A successful retry adds or selects the location as defined in Phase 1.
- [ ] Manual coordinate entry remains available after a GPS failure.
- [ ] UI behavior tests cover failure, retry, and loading behavior; route tests cover out-of-Singapore rejection and API behavior when area resolution fails.
