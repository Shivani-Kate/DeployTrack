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

describe('Services API', () => {
  test('creates a service and rejects duplicate service names', async () => {
    const { token } = await registerUserAndGetToken();

    const createRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'auth-service',
        description: 'Handles authentication and JWT issuance',
        repoUrl: 'https://github.com/acme/auth-service',
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.data.name).toBe('auth-service');

    const dupRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'auth-service',
        description: 'Duplicate',
      });

    expect(dupRes.statusCode).toBe(400);
    expect(dupRes.body.success).toBe(false);
  });

  test('updates an existing service', async () => {
    const { token } = await registerUserAndGetToken();

    const createRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'billing-api',
        description: 'Old description',
      });

    const serviceId = createRes.body.data._id;

    const updateRes = await request(app)
      .put(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        description: 'Updated billing service description',
        isActive: false,
      });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.description).toBe('Updated billing service description');
    expect(updateRes.body.data.isActive).toBe(false);
  });

  test('blocks deleting a service when deployments exist, allows when clean', async () => {
    const { token } = await registerUserAndGetToken();

    const svcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'payments-worker' });

    const serviceId = svcRes.body.data._id;

    const depRes = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        service: serviceId,
        environment: 'production',
        version: 'v1.0.0',
        status: 'success',
      });

    expect(depRes.statusCode).toBe(201);

    const deleteBlocked = await request(app)
      .delete(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleteBlocked.statusCode).toBe(400);
    expect(deleteBlocked.body.message).toMatch(/deployments/i);

    // Second user is a member and should receive 403 on delete
    const { token: memberToken } = await registerUserAndGetToken({
      email: 'member@example.com',
    });
    const cleanSvcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'clean-service' });

    const forbiddenDelete = await request(app)
      .delete(`/api/services/${cleanSvcRes.body.data._id}`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(forbiddenDelete.statusCode).toBe(403);

    // Admin can delete a clean service
    const allowedDelete = await request(app)
      .delete(`/api/services/${cleanSvcRes.body.data._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(allowedDelete.statusCode).toBe(200);
  });
});
