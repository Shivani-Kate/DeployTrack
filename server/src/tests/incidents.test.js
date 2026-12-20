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

describe('Incidents API', () => {
  test('creates an incident, adds timeline update, and sets resolvedAt when resolved', async () => {
    const { token } = await registerUserAndGetToken();

    const svcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'checkout-service' });

    const serviceId = svcRes.body.data._id;

    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Elevated 502 errors on checkout',
        description: 'Upstream timeout spikes after v3.0.2',
        service: serviceId,
        severity: 'P1',
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.data.status).toBe('open');
    expect(createRes.body.data.resolvedAt).toBeNull();

    const incidentId = createRes.body.data._id;

    const updateRes = await request(app)
      .post(`/api/incidents/${incidentId}/updates`)
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'Rolling back checkout-service to v3.0.1' });

    expect(updateRes.statusCode).toBe(201);
    expect(updateRes.body.data.updates).toHaveLength(1);
    expect(updateRes.body.data.updates[0].message).toContain('Rolling back');

    const resolveRes = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'resolved' });

    expect(resolveRes.statusCode).toBe(200);
    expect(resolveRes.body.data.status).toBe('resolved');
    expect(resolveRes.body.data.resolvedAt).toBeTruthy();

    // Reopening clears resolvedAt
    const reopenRes = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'investigating' });

    expect(reopenRes.statusCode).toBe(200);
    expect(reopenRes.body.data.resolvedAt).toBeNull();
  });
});
