import Service from '../models/Service.js';
import Deployment from '../models/Deployment.js';
import Incident from '../models/Incident.js';
import asyncHandler from '../middleware/asyncHandler.js';

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const now = new Date();

  // Start of UTC day 6 days ago (7-day window inclusive of today)
  const sevenDaysStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6)
  );
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalServices,
    dailyDeploymentsAgg,
    successRateAgg,
    openSeverityAgg,
    mttrAgg,
    recentDeployments,
    recentIncidents,
  ] = await Promise.all([
    Service.countDocuments(),

    // 1. Group deployments over the last 7 days by UTC calendar date
    Deployment.aggregate([
      { $match: { deployedAt: { $gte: sevenDaysStart } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$deployedAt' } },
          success: { $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] } },
          failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
          rolled_back: { $sum: { $cond: [{ $eq: ['$status', 'rolled_back'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),

    // 2. Compute 30-day deployment success rate
    Deployment.aggregate([
      { $match: { deployedAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          succeeded: { $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] } },
        },
      },
    ]),

    // 3. Count open/investigating incidents grouped by severity
    Incident.aggregate([
      { $match: { status: { $in: ['open', 'investigating'] } } },
      {
        $group: {
          _id: '$severity',
          count: { $sum: 1 },
        },
      },
    ]),

    // 4. Mean Time To Resolve (MTTR) in ms for incidents resolved in last 30 days
    Incident.aggregate([
      {
        $match: {
          status: 'resolved',
          resolvedAt: { $gte: thirtyDaysAgo, $ne: null },
        },
      },
      {
        $project: {
          resolutionMs: { $subtract: ['$resolvedAt', '$createdAt'] },
        },
      },
      {
        $group: {
          _id: null,
          avgMs: { $avg: '$resolutionMs' },
        },
      },
    ]),

    Deployment.find()
      .populate('service', 'name')
      .populate('deployedBy', 'name')
      .sort({ deployedAt: -1, createdAt: -1 })
      .limit(5),

    Incident.find()
      .populate('service', 'name')
      .populate('reportedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  // Fill in missing zero-deployment days across the 7-day window
  const dailyMap = new Map(dailyDeploymentsAgg.map((d) => [d._id, d]));
  const deploymentsLast7Days = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(sevenDaysStart.getTime() + i * 24 * 60 * 60 * 1000);
    const dateKey = day.toISOString().slice(0, 10);
    const found = dailyMap.get(dateKey);
    deploymentsLast7Days.push({
      date: dateKey,
      success: found ? found.success : 0,
      failed: found ? found.failed : 0,
      rolled_back: found ? found.rolled_back : 0,
    });
  }

  const rateStats = successRateAgg[0];
  const successRate =
    rateStats && rateStats.total > 0
      ? Math.round((rateStats.succeeded / rateStats.total) * 1000) / 10
      : 0;

  const openIncidentsBySeverity = { P1: 0, P2: 0, P3: 0, P4: 0 };
  for (const row of openSeverityAgg) {
    if (Object.hasOwn(openIncidentsBySeverity, row._id)) {
      openIncidentsBySeverity[row._id] = row.count;
    }
  }

  const mttrStats = mttrAgg[0];
  const mttrHours =
    mttrStats && mttrStats.avgMs !== null && mttrStats.avgMs !== undefined
      ? Math.round((mttrStats.avgMs / (1000 * 60 * 60)) * 10) / 10
      : null;

  res.status(200).json({
    success: true,
    data: {
      totalServices,
      deploymentsLast7Days,
      successRate,
      openIncidentsBySeverity,
      mttrHours,
      recentDeployments,
      recentIncidents,
    },
  });
});
