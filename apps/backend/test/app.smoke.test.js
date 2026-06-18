const request = require('supertest');
const { createApp } = require('../src/app');

describe('backend app smoke test', () => {
  it('responds to GET /health', async () => {
    const app = createApp();

    const response = await request(app).get('/health');

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const app = createApp();

    const response = await request(app).get('/missing');

    expect(response.statusCode).toBe(404);
    expect(response.body).toEqual({ error: 'Not Found' });
  });

  it('serves local image assets', async () => {
    const app = createApp();

    const response = await request(app).get('/assets/3GPPVEPD293AZGGKDE4E663CQQ.png');

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('image/png');
  });

  it('uses the error handler for thrown route errors', async () => {
    const app = createApp({
      configureApp(instance) {
        instance.get('/boom', () => {
          throw new Error('boom');
        });
      },
    });

    const response = await request(app).get('/boom');

    expect(response.statusCode).toBe(500);
    expect(response.body).toEqual({ error: 'Internal Server Error' });
  });

  it('responds to CORS preflight requests for browser clients', async () => {
    const app = createApp();

    const response = await request(app)
      .options('/health')
      .set('Origin', 'http://localhost:4200')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type, Authorization, Idempotency-Key');

    expect(response.statusCode).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('*');
    expect(response.headers['access-control-allow-methods']).toContain('POST');
    expect(response.headers['access-control-allow-headers']).toContain('Authorization');
    expect(response.headers['access-control-allow-headers']).toContain('Idempotency-Key');
  });
});
