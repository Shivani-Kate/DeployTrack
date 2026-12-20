import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Service from './models/Service.js';
import Deployment from './models/Deployment.js';
import Incident from './models/Incident.js';

const daysAgo = (days, hoursOffset = 0) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000 - hoursOffset * 60 * 60 * 1000);

const seed = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB. Clearing existing data...');

    await Promise.all([
      Incident.deleteMany({}),
      Deployment.deleteMany({}),
      Service.deleteMany({}),
      User.deleteMany({}),
    ]);

    // 1. Users
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@demo.com',
      password: 'Admin1234',
      role: 'admin',
    });

    const member = await User.create({
      name: 'Maya Chen',
      email: 'member@demo.com',
      password: 'Member1234',
      role: 'member',
    });

    // 2. Services (4 services)
    const services = await Service.create([
      {
        name: 'auth-gateway',
        description: 'Central JWT authentication, session validation, and OAuth token broker.',
        repoUrl: 'https://github.com/deploytrack-demo/auth-gateway',
        owner: admin._id,
        isActive: true,
      },
      {
        name: 'billing-engine',
        description: 'Subscription invoicing, Stripe webhooks, and usage metering worker.',
        repoUrl: 'https://github.com/deploytrack-demo/billing-engine',
        owner: member._id,
        isActive: true,
      },
      {
        name: 'notification-hub',
        description: 'Transactional email, Slack alerts, and PagerDuty dispatch queue.',
        repoUrl: 'https://github.com/deploytrack-demo/notification-hub',
        owner: member._id,
        isActive: true,
      },
      {
        name: 'analytics-ingest',
        description: 'High-throughput telemetry collector and ClickHouse batch exporter.',
        repoUrl: 'https://github.com/deploytrack-demo/analytics-ingest',
        owner: admin._id,
        isActive: true,
      },
    ]);

    // 3. ~40 Deployments over the last 14 days
    const environments = ['development', 'staging', 'production'];
    const statuses = [
      'success',
      'success',
      'success',
      'success',
      'success',
      'success',
      'failed',
      'rolled_back',
    ];
    const actors = [admin._id, member._id];

    const deploymentDocs = [];
    for (let i = 0; i < 40; i++) {
      const svc = services[i % services.length];
      const dayOffset = Math.floor((i / 40) * 14);
      const hourOffset = (i * 3) % 20;
      const env = environments[i % environments.length];
      const status = i === 0 ? 'in_progress' : statuses[i % statuses.length];
      const minor = 10 + Math.floor(i / 4);
      const patch = i % 5;

      deploymentDocs.push({
        service: svc._id,
        environment: env,
        version: `v2.${minor}.${patch}`,
        status,
        deployedBy: actors[i % actors.length],
        notes:
          status === 'failed'
            ? 'Health check timed out during rollout'
            : status === 'rolled_back'
            ? 'Reverted after latency spike in canary'
            : `Automated CI release #${410 + i}`,
        deployedAt: daysAgo(dayOffset, hourOffset),
      });
    }

    await Deployment.insertMany(deploymentDocs);

    // 4. 8 Incidents (mix of open, investigating, and resolved)
    const incidentSeeds = [
      {
        title: 'Elevated 502 errors on /oauth/token',
        description: 'Upstream Redis connection pool exhausted under peak login traffic.',
        service: services[0]._id,
        severity: 'P1',
        status: 'investigating',
        reportedBy: admin._id,
        createdAt: daysAgo(0, 3),
        updates: [
          {
            message: 'Identified Redis maxclients saturation on primary auth cluster.',
            author: admin._id,
            createdAt: daysAgo(0, 2),
          },
          {
            message: 'Scaling pool size from 50 to 150 and restarting warm pods.',
            author: member._id,
            createdAt: daysAgo(0, 1),
          },
        ],
      },
      {
        title: 'Stripe webhook retry backlog growing',
        description: 'Invoice finalized webhook queue latency exceeded 45 seconds.',
        service: services[1]._id,
        severity: 'P2',
        status: 'open',
        reportedBy: member._id,
        createdAt: daysAgo(1, 5),
        updates: [
          {
            message: 'Paged on-call billing engineer; checking worker concurrency.',
            author: member._id,
            createdAt: daysAgo(1, 4),
          },
        ],
      },
      {
        title: 'Slack alert delivery delayed by 5 minutes',
        description: 'Outbound webhook rate limiter triggered during deploy burst.',
        service: services[2]._id,
        severity: 'P3',
        status: 'open',
        reportedBy: member._id,
        createdAt: daysAgo(2, 6),
        updates: [],
      },
      {
        title: 'Telemetry batch export memory warning',
        description: 'Pod memory utilization crossed 82% on analytics-ingest-2.',
        service: services[3]._id,
        severity: 'P4',
        status: 'investigating',
        reportedBy: admin._id,
        createdAt: daysAgo(3, 2),
        updates: [
          {
            message: 'Profiling heap snapshot to check buffer flush interval.',
            author: admin._id,
            createdAt: daysAgo(3, 1),
          },
        ],
      },
      {
        title: 'JWT verification latency spike after key rotation',
        description: 'JWKS cache miss caused repeated fetches to identity store.',
        service: services[0]._id,
        severity: 'P1',
        status: 'resolved',
        reportedBy: admin._id,
        createdAt: daysAgo(5, 8),
        resolvedAt: daysAgo(5, 6),
        updates: [
          {
            message: 'Pinned JWKS TTL to 15 minutes and warmed edge cache.',
            author: admin._id,
            createdAt: daysAgo(5, 7),
          },
          {
            message: 'P99 verification latency back under 8ms. Resolving incident.',
            author: admin._id,
            createdAt: daysAgo(5, 6),
          },
        ],
      },
      {
        title: 'Duplicate invoice PDF generation job',
        description: 'Missing idempotency lock during worker rebalance.',
        service: services[1]._id,
        severity: 'P2',
        status: 'resolved',
        reportedBy: member._id,
        createdAt: daysAgo(7, 10),
        resolvedAt: daysAgo(7, 6),
        updates: [
          {
            message: 'Added distributed lock key per invoice ID.',
            author: member._id,
            createdAt: daysAgo(7, 7),
          },
        ],
      },
      {
        title: 'SMTP provider TLS handshake intermittent failures',
        description: 'Secondary relay certificate chain expired on regional node.',
        service: services[2]._id,
        severity: 'P2',
        status: 'resolved',
        reportedBy: admin._id,
        createdAt: daysAgo(10, 12),
        resolvedAt: daysAgo(10, 9),
        updates: [
          {
            message: 'Failed over outbound mail traffic to primary EU relay.',
            author: admin._id,
            createdAt: daysAgo(10, 10),
          },
        ],
      },
      {
        title: 'ClickHouse partition lag on hourly rollup',
        description: 'Scheduled compaction delayed batch insert by 20 minutes.',
        service: services[3]._id,
        severity: 'P3',
        status: 'resolved',
        reportedBy: member._id,
        createdAt: daysAgo(12, 9),
        resolvedAt: daysAgo(12, 4),
        updates: [
          {
            message: 'Compaction completed and lag drained to zero.',
            author: member._id,
            createdAt: daysAgo(12, 4),
          },
        ],
      },
    ];

    await Incident.create(incidentSeeds);

    console.log('Seed complete:');
    console.log('  Admin:  admin@demo.com / Admin1234');
    console.log('  Member: member@demo.com / Member1234');
    console.log(`  Services: ${services.length}`);
    console.log(`  Deployments: ${deploymentDocs.length}`);
    console.log(`  Incidents: ${incidentSeeds.length}`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
};

seed();
