import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { WeatherSnapshot } from '../weather.js';

const weather: WeatherSnapshot = {
  condition: 'Cloudy',
  observed_at: '2026-05-04T00:00:00Z',
  source: 'test',
  area: 'Bishan',
  valid_period_text: 'Now',
  temperature_c: 29,
  humidity_percent: 80,
  rainfall_mm: 0,
  wind_speed_knots: 4,
  wind_direction_degrees: 180,
  forecast_low_c: 25,
  forecast_high_c: 32,
  uv_index: 7,
  psi_twenty_four_hourly: 42,
  pm25_one_hourly: 9,
  air_quality_region: 'central',
  forecast_periods: [{ label: 'Now', forecast: 'Cloudy' }],
  daily_forecast: [
    { date: '2026-05-04', forecast: 'Cloudy', temperature_low_c: 25, temperature_high_c: 32 },
  ],
};

describe('locations API', () => {
  let tempDir: string;
  let app: Awaited<ReturnType<typeof import('../server.js').createApp>>;
  let weatherFailure = false;

  beforeAll(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'weather-starter-test-'));
    process.env.DATABASE_PATH = join(tempDir, 'weather.db');
    process.env.LOG_LEVEL = 'silent';

    const { createApp } = await import('../server.js');
    app = await createApp({
      serveFrontend: false,
      enableRequestLogging: false,
      weatherClient: {
        async getCurrentWeather() {
          if (weatherFailure) {
            const { WeatherProviderError } = await import('../weather.js');
            throw new WeatherProviderError('provider unavailable');
          }
          return weather;
        },
      },
    });
  });

  beforeEach(async () => {
    weatherFailure = false;
    weather.condition = 'Cloudy';
    const { resetStore } = await import('../db.js');
    await resetStore();
  });

  afterAll(async () => {
    const { closeDatabase } = await import('../db.js');
    closeDatabase();
    await rm(tempDir, { recursive: true, force: true });
  });

  it('refreshes weather when a location is created', async () => {
    const response = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);

    expect(response.body).toMatchObject({
      id: 1,
      latitude: 1.35,
      longitude: 103.85,
      weather: {
        condition: 'Cloudy',
        area: 'Bishan',
        temperature_c: 29,
        psi_twenty_four_hourly: 42,
        pm25_one_hourly: 9,
        air_quality_region: 'central',
        forecast_low_c: 25,
        forecast_high_c: 32,
        forecast_periods: [{ label: 'Now', forecast: 'Cloudy' }],
        daily_forecast: [
          {
            date: '2026-05-04',
            forecast: 'Cloudy',
            temperature_low_c: 25,
            temperature_high_c: 32,
          },
        ],
      },
    });

    const listResponse = await request(app).get('/api/locations').expect(200);
    expect(listResponse.body.locations).toHaveLength(1);
    expect(listResponse.body.locations[0].weather.condition).toBe('Cloudy');
    expect(listResponse.body.locations[0].weather).toMatchObject({
      psi_twenty_four_hourly: 42,
      pm25_one_hourly: 9,
      air_quality_region: 'central',
      forecast_periods: [{ label: 'Now', forecast: 'Cloudy' }],
      daily_forecast: [
        {
          date: '2026-05-04',
          forecast: 'Cloudy',
          temperature_low_c: 25,
          temperature_high_c: 32,
        },
      ],
    });
  });

  it('deletes an existing location and returns 404 for a missing location', async () => {
    await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);

    await request(app).delete('/api/locations/1').expect(204);
    await request(app).get('/api/locations').expect(200).expect({ locations: [] });
    await request(app).delete('/api/locations/1').expect(404);
  });

  it('gets a location by id and returns 404 when it does not exist', async () => {
    const created = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);

    await request(app).get(`/api/locations/${created.body.id}`).expect(200).expect(created.body);
    await request(app).get('/api/locations/999').expect(404).expect({ detail: 'Location not found' });
  });

  it('refreshes weather for an existing location', async () => {
    const created = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);

    weather.condition = 'Rainy';
    const refreshed = await request(app)
      .post(`/api/locations/${created.body.id}/refresh`)
      .expect(200);

    expect(refreshed.body.weather.condition).toBe('Rainy');
    await request(app).post('/api/locations/999/refresh').expect(404);
  });

  it('returns a provider error when refreshing weather fails', async () => {
    const created = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);
    weatherFailure = true;

    await request(app)
      .post(`/api/locations/${created.body.id}/refresh`)
      .expect(502)
      .expect({ detail: 'provider unavailable' });
  });

  it('rejects missing and invalid location coordinates', async () => {
    await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35 })
      .expect(422)
      .expect({ detail: 'latitude and longitude are required' });
    await request(app)
      .post('/api/locations')
      .send({ latitude: 1.51, longitude: 103.85 })
      .expect(422);
    expect((await request(app).get('/api/locations')).body.locations).toHaveLength(0);
  });

  it('creates a GPS location with the supplied coordinates and weather snapshot', async () => {
    const response = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.36, longitude: 103.86, reuseNearestArea: true })
      .expect(201);

    expect(response.body).toMatchObject({
      latitude: 1.36,
      longitude: 103.86,
      weather: { area: 'Bishan', condition: 'Cloudy' },
    });
  });

  it('reuses a saved location for the resolved forecast area', async () => {
    const saved = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);

    const response = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.36, longitude: 103.86, reuseNearestArea: true })
      .expect(200);

    expect(response.body.id).toBe(saved.body.id);
    expect((await request(app).get('/api/locations')).body.locations).toHaveLength(1);
  });

  it('rejects out-of-Singapore GPS coordinates without creating a location', async () => {
    await request(app)
      .post('/api/locations')
      .send({ latitude: 1.51, longitude: 103.86, reuseNearestArea: true })
      .expect(422);
    expect((await request(app).get('/api/locations')).body.locations).toHaveLength(0);
  });

  it('returns an API error when GPS forecast area resolution fails', async () => {
    weatherFailure = true;
    await request(app)
      .post('/api/locations')
      .send({ latitude: 1.36, longitude: 103.86, reuseNearestArea: true })
      .expect(502);
    expect((await request(app).get('/api/locations')).body.locations).toHaveLength(0);
  });
});
