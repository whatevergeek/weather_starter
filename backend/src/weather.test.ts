import { afterEach, describe, expect, it, vi } from 'vitest';
import { SingaporeWeatherClient } from './weather.js';

const timestamp = '2026-12-13T12:00:00+08:00';

function readingPayload(value: number) {
  return {
    code: 0,
    data: {
      stations: [
        {
          id: 'S1',
          name: 'Nearby Station',
          location: { latitude: 1.35, longitude: 103.85 },
        },
      ],
      readings: [{ timestamp, data: [{ stationId: 'S1', value }] }],
    },
    errorMsg: '',
  };
}

describe('SingaporeWeatherClient weather metrics', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fetches the realtime metric endpoints and maps their readings into the snapshot', async () => {
    const responses: Record<string, unknown> = {
      'two-hr-forecast': {
        code: 0,
        data: {
          area_metadata: [
            {
              name: 'Bishan',
              label_location: { latitude: 1.35, longitude: 103.85 },
            },
          ],
          items: [
            {
              update_timestamp: timestamp,
              valid_period: { text: '12 pm to 2 pm' },
              forecasts: [{ area: 'Bishan', forecast: 'Partly Cloudy' }],
            },
          ],
        },
      },
      'air-temperature': readingPayload(31.2),
      'relative-humidity': readingPayload(74),
      rainfall: readingPayload(0.4),
      'wind-speed': readingPayload(6.5),
      'wind-direction': readingPayload(180),
      uv: {
        code: 0,
        data: {
          records: [
            {
              updatedTimestamp: timestamp,
              index: [{ hour: timestamp, value: 6 }],
            },
          ],
        },
      },
      psi: {
        code: 0,
        data: {
          regionMetadata: [
            { name: 'central', labelLocation: { latitude: 1.35735, longitude: 103.82 } },
          ],
          items: [
            {
              timestamp,
              updatedTimestamp: timestamp,
              readings: { psi_twenty_four_hourly: { central: 40 } },
            },
          ],
        },
      },
      pm25: {
        code: 0,
        data: {
          regionMetadata: [
            { name: 'central', labelLocation: { latitude: 1.35735, longitude: 103.82 } },
          ],
          items: [
            {
              timestamp,
              updatedTimestamp: timestamp,
              readings: { pm25_one_hourly: { central: 4 } },
            },
          ],
        },
      },
      'twenty-four-hr-forecast': {
        code: 0,
        data: {
          records: [
            {
              updatedTimestamp: timestamp,
              general: { temperature: { low: 25, high: 34 } },
              periods: [
                {
                  timePeriod: { text: '12 pm to 6 pm' },
                  regions: { central: { text: 'Thundery Showers' } },
                },
              ],
            },
          ],
        },
      },
      'four-day-outlook': {
        code: 0,
        data: {
          records: [
            {
              timestamp,
              updatedTimestamp: timestamp,
              forecasts: [
                {
                  day: 'Monday',
                  timestamp: '2026-12-14T00:00:00+08:00',
                  forecast: {
                    text: 'Thundery Showers',
                    summary: 'Afternoon thundery showers',
                  },
                  temperature: { low: 25, high: 34 },
                },
              ],
            },
          ],
        },
      },
    };
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      const endpoint = url.split('/').pop() ?? '';
      const body = responses[endpoint];
      if (!body) throw new Error(`Unexpected endpoint: ${endpoint}`);
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const client = new SingaporeWeatherClient({
      baseUrl: 'https://api-open.data.gov.sg',
    });
    const snapshot = await client.getCurrentWeather(1.35, 103.85);

    expect(snapshot).toMatchObject({
      condition: 'Partly Cloudy',
      area: 'Bishan',
      valid_period_text: '12 pm to 2 pm',
      temperature_c: 31.2,
      humidity_percent: 74,
      rainfall_mm: 0.4,
      wind_speed_knots: 6.5,
      wind_direction_degrees: 180,
      uv_index: 6,
      psi_twenty_four_hourly: 40,
      pm25_one_hourly: 4,
      air_quality_region: 'central',
      forecast_low_c: 25,
      forecast_high_c: 34,
      forecast_periods: [
        { label: '12 pm to 6 pm', forecast: 'Thundery Showers' },
      ],
      daily_forecast: [
        {
          date: '2026-12-14T00:00:00+08:00',
          forecast: 'Afternoon thundery showers',
          temperature_low_c: 25,
          temperature_high_c: 34,
        },
      ],
    });
    expect(
      fetchMock.mock.calls.map(([url]) => String(url).split('/').pop()).sort(),
    ).toEqual(
      [
        'air-temperature',
        'relative-humidity',
        'rainfall',
        'wind-speed',
        'wind-direction',
        'uv',
        'psi',
        'pm25',
        'two-hr-forecast',
        'twenty-four-hr-forecast',
        'four-day-outlook',
      ].sort(),
    );
  });
});
