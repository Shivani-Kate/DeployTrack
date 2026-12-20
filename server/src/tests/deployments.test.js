import request from 'supertest';
import app from '../app.js';
import {
  connectTestDB,
  clearTestDB,
  closeTestDB,
  registerUserAndGetToken,
} from './testHelper.js';

beforeAll(async () => {
  await connectTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await closeTestDB();
});

describe('Deployments API', () => {
  test('creates a deployment and rejects invalid environment with 400', async () => {
    const { token } = await registerUserAndGetToken();

    const svcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'api-gateway' });

    const serviceId = svcRes.body.data._id;

    const validRes = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        service: serviceId,
        environment: 'staging',
        version: 'v2.1.0',
        status: 'in_progress',
      });

    expect(validRes.statusCode).toBe(201);
    expect(validRes.body.data.version).toBe('v2.1.0');
    expect(validRes.body.data.service.name).toBe('api-gateway');

    const invalidRes = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        service: serviceId,
        environment: 'qa-unknown',
        version: 'v2.1.1',
      });

    expect(invalidRes.statusCode).toBe(400);
    expect(invalidRes.body.success).toBe(false);
  });

  test('filters deployments by environment and updates status', async () => {
    const { token } = await registerUserAndGetToken();

    const svcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'search-engine' });

    const serviceId = svcRes.body.data._id;

    const prodDep = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        service: serviceId,
        environment: 'production',
        version: 'v1.0.0',
        status: 'in_progress',
      });

    await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        service: serviceId,
        environment: 'development',
        version: 'v1.0.1-dev',
        status: 'success',
      });

    const filterRes = await request(app)
      .get('/api/deployments?environment=production')
      .set('Authorization', `Bearer ${token}`);

    expect(filterRes.statusCode).toBe(200);
    expect(filterRes.body.data.items).toHaveLength(1);
    expect(filterRes.body.data.items[0].environment).toBe('production');

    const patchRes = await request(app)
      .patch(`/api/deployments/${prodDep.body.data._id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'success', notes: 'Canary verified' });

    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.data.status).toBe('success');
    expect(patchRes.body.data.notes).toBe('Canary verified');
  });
});
