import request from 'supertest';
import { describe, it } from 'vitest';
import { createApp } from './server.js';

describe('server API', () => {
  it('reports healthy status', async () => {
    const app = await createApp({ serveFrontend: false, enableRequestLogging: false });

    await request(app).get('/health').expect(200).expect({ status: 'healthy' });
  });

  it('accepts valid frontend interaction logs', async () => {
    const app = await createApp({ serveFrontend: false, enableRequestLogging: false });

    await request(app)
      .post('/api/logs')
      .send({ event: 'weather.refresh', metadata: { locationId: 1 }, page: '/weather' })
      .expect(204);
  });

  it('rejects missing or malformed frontend interaction events', async () => {
    const app = await createApp({ serveFrontend: false, enableRequestLogging: false });

    await request(app).post('/api/logs').send({ metadata: { locationId: 1 } }).expect(422);
    await request(app).post('/api/logs').send({ event: 'Invalid Event' }).expect(422);
  });
});
