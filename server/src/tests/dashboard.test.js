import request from 'supertest';
import app from '../app.js';
import Service from '../models/Service.js';
import Deployment from '../models/Deployment.js';
import Incident from '../models/Incident.js';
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

describe('Dashboard Stats API', () => {
  test('returns expected response shape and accurate successRate with seeded data', async () => {
    const { token, user } = await registerUserAndGetToken();

    const svc = await Service.create({
      name: 'core-api',
      owner: user._id,
    });

    const now = new Date();
    // 3 successful, 1 failed => 75% successRate
    await Deployment.create([
      { service: svc._id, environment: 'production', version: 'v1.0.0', status: 'success', deployedBy: user._id, deployedAt: now },
      { service: svc._id, environment: 'production', version: 'v1.0.1', status: 'success', deployedBy: user._id, deployedAt: now },
      { service: svc._id, environment: 'staging', version: 'v1.0.2', status: 'success', deployedBy: user._id, deployedAt: now },
      { service: svc._id, environment: 'production', version: 'v1.0.3', status: 'failed', deployedBy: user._id, deployedAt: now },
    ]);

    await Incident.create([
      { title: 'DB latency', service: svc._id, severity: 'P1', status: 'open', reportedBy: user._id },
      { title: 'Cache miss spike', service: svc._id, severity: 'P3', status: 'investigating', reportedBy: user._id },
      {
        title: 'Resolved alert',
        service: svc._id,
        severity: 'P2',
        status: 'resolved',
        reportedBy: user._id,
        createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
        resolvedAt: now,
      },
    ]);

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);

    const data = res.body.data;
    expect(data.totalServices).toBe(1);
    expect(data.successRate).toBe(75);
    expect(data.deploymentsLast7Days).toHaveLength(7);
    expect(data.openIncidentsBySeverity).toEqual({
      P1: 1,
      P2: 0,
      P3: 1,
      P4: 0,
    });
    expect(data.mttrHours).toBe(2);
    expect(Array.isArray(data.recentDeployments)).toBe(true);
    expect(Array.isArray(data.recentIncidents)).toBe(true);
    expect(data.recentDeployments.length).toBe(4);
    expect(data.recentIncidents.length).toBe(3);
  });
});
